// Sample data for the tables added from the diagram's access-control and booking parts:
//   roles, permissions, rolePermissions (role_permissions), userRoles (user_roles),
//   guests, reservations (the diagram's "bookings"), bookingRooms, discountUsage.
// Safe to call on every load: nothing is touched once the tables exist.

import { addDays, toISO } from "../utils/dates";
import { commitReservation, computeQuote } from "./flowRules";

const FLOW_KEYS = [
  "roles", "permissions", "rolePermissions", "userRoles",
  "guests", "reservations", "bookingRooms", "discountUsage",
];

const PERMISSIONS = [
  ["HOTEL_SETUP", "Manage hotels, room types, rooms, rates and discounts"],
  ["USER_MANAGE", "Create staff accounts and change roles"],
  ["ACCESS_MANAGE", "Edit roles and permissions"],
  ["GUEST_MANAGE", "Create and edit guest records"],
  ["BOOKING_VIEW", "See reservations"],
  ["BOOKING_MANAGE", "Create, cancel and change reservations"],
  ["FRONT_DESK", "Check guests in and out"],
  ["PAYMENT_TAKE", "Take payments"],
  ["BOOKING_OWN", "Book and see own reservations"],
];

const ROLES = {
  ADMIN: ["HOTEL_SETUP", "USER_MANAGE", "ACCESS_MANAGE", "GUEST_MANAGE", "BOOKING_VIEW", "BOOKING_MANAGE", "FRONT_DESK", "PAYMENT_TAKE"],
  STAFF: ["GUEST_MANAGE", "BOOKING_VIEW", "BOOKING_MANAGE", "FRONT_DESK", "PAYMENT_TAKE"],
  USER: ["BOOKING_OWN"],
};

const seedAccess = (db) => {
  PERMISSIONS.forEach(([name, description]) =>
    db.permissions.push({ id: db.nextPermissionId++, name, description, is_system: true })
  );
  Object.entries(ROLES).forEach(([name, perms]) => {
    const role = {
      id: db.nextRoleId++,
      name,
      description: { ADMIN: "Full access", STAFF: "Front desk team", USER: "Guest who books online" }[name],
      is_system: true,
    };
    db.roles.push(role);
    perms.forEach((p) =>
      db.rolePermissions.push({
        role_id: role.id,
        permission_id: db.permissions.find((x) => x.name === p).id,
      })
    );
  });
  // user_roles follows the single role each account already has
  db.users.forEach((u) => {
    const role = db.roles.find((r) => r.name === u.role);
    if (role) db.userRoles.push({ user_id: u.id, role_id: role.id });
  });
};

const seedBookings = (db) => {
  const today = toISO(new Date());
  const hotel = db.hotels[0];
  if (!hotel) return;
  const demoUser = db.users.find((u) => u.role === "USER");

  const guest = (full_name, email, phone, id_type, id_number, country, user_id = null) => {
    const g = { id: db.nextGuestId++, user_id, full_name, email, phone, id_type, id_number, country };
    db.guests.push(g);
    return g;
  };
  const g1 = guest(demoUser?.name ?? "Sophie Martin", demoUser?.email ?? "sophie@example.com", "+33 6 12 34 56 78", "PASSPORT", "19FA12345", "France", demoUser?.id ?? null);
  const g2 = guest("Kenji Tanaka", "kenji@example.com", "+81 90 1234 5678", "PASSPORT", "TK8812345", "Japan");
  const g3 = guest("Chenda Rith", "chenda@example.com", "012 555 123", "NATIONAL_ID", "030456789", "Cambodia");

  const roomId = (no) => db.hotelRooms.find((r) => r.roomNo === no && r.hotel_id === hotel.id);
  const make = (g, no, inOff, outOff, status, extra = {}) => {
    const room = roomId(no);
    if (!room) return;
    const input = {
      hotel_id: hotel.id,
      guest_id: g.id,
      checkIn: addDays(today, inOff),
      checkOut: addDays(today, outOff),
      adults: 1,
      children: 0,
      lines: [{ room_type_id: room.room_type_id, room_id: room.id }],
      discountCode: extra.code,
    };
    const quote = computeQuote(db, input, { requireRooms: true, seed: true });
    const booking = commitReservation(db, input, quote, {
      status,
      source: extra.source ?? "ONLINE",
      bumpUsed: false,
    });
    Object.assign(booking, extra.patch ?? {});
    return booking;
  };

  // Staying now (their rooms are OCCUPIED in the setup sample data)
  make(g1, "103", -1, 2, "CHECKED_IN", {
    patch: { checkedInAt: new Date(Date.now() - 20 * 36e5).toISOString() },
  });
  make(g2, "202", -2, 1, "CHECKED_IN", {
    source: "WALK_IN",
    patch: { checkedInAt: new Date(Date.now() - 44 * 36e5).toISOString() },
  });
  // Coming up, with the WELCOME10 discount
  make(g3, "102", 5, 8, "CONFIRMED", { code: "WELCOME10" });
  // Cancelled
  const cancelled = make(g1, "104", 10, 12, "CANCELLED", {
    patch: { cancelReason: "Change of plans", cancelledAt: new Date().toISOString() },
  });
  if (cancelled) db.bookingRooms.filter((l) => l.booking_id === cancelled.id).forEach((l) => (l.active = false));
};

export const ensureFlow = (db) => {
  if (FLOW_KEYS.every((k) => Array.isArray(db[k]))) return db;
  FLOW_KEYS.forEach((k) => {
    db[k] ??= [];
  });
  db.nextRoleId ??= 1;
  db.nextPermissionId ??= 1;
  db.nextGuestId ??= 1;
  db.nextReservationId ??= 1;
  db.nextBookingRoomId ??= 1;
  db.nextUsageId ??= 1;
  seedAccess(db);
  seedBookings(db);
  return db;
};
