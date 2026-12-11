// Roles, permissions, guests and reservations: the rest of the database diagram.
//
//   users / roles / permissions / user_roles / role_permissions   -> access control
//   guests                                                        -> guest records
//   bookings / booking_rooms / discount_usage                     -> reservations
//
// Same style as hotelSetupService.js: with USE_MOCK = true the data lives in the browser
// (mockDb.js); each function lists the REST call it will make once a server exists.
// The rules in flowRules.js must be repeated on the server.

import api from "./api";
import { USE_MOCK } from "../config";
import { assertRole, currentDbUser, loadDb, logAction, saveDb, wait } from "./mockDb";
import { commitReservation, computeQuote, freeRooms } from "./flowRules";
import { ID_TYPES } from "../data/setupEnums";
import { toISO } from "../utils/dates";

const fail = (message) => {
  throw new Error(message);
};
const text = (v) => String(v ?? "").trim();

// Runs `work` on the mock database. `roles` = who may do it.
const withDb = async (roles, work, { write = false } = {}) => {
  await wait();
  const db = loadDb();
  const me = assertRole(db, roles);
  const result = work(db, me);
  if (write) saveDb(db);
  return result;
};
const ADMIN = ["ADMIN"];
const TEAM = ["ADMIN", "STAFF"];

const BASE_ROLES = ["ADMIN", "STAFF", "USER"]; // the three roles the app itself understands
const highestBaseRole = (names) => BASE_ROLES.find((r) => names.includes(r)) ?? "USER";

// ============================================================ permissions

// GET /api/permissions
export const getPermissions = async () =>
  USE_MOCK ? withDb(ADMIN, (db) => db.permissions) : (await api.get("/permissions")).data;

const checkPermission = (db, data, id) => {
  const name = text(data.name).toUpperCase().replaceAll(" ", "_");
  if (!name) fail("Enter the permission name.");
  if (!/^[A-Z0-9_]+$/.test(name)) fail("Use letters, numbers and underscores only, for example EXPORT_REPORTS.");
  if (db.permissions.some((p) => p.id !== id && p.name === name)) fail(`The permission ${name} already exists.`);
  return { name, description: text(data.description) };
};

// POST /api/permissions
export const createPermission = async (data) => {
  if (!USE_MOCK) return (await api.post("/permissions", data)).data;
  return withDb(ADMIN, (db) => {
    const p = { id: db.nextPermissionId++, ...checkPermission(db, data, null), is_system: false };
    db.permissions.push(p);
    logAction(db, `Created permission ${p.name}`);
    return p;
  }, { write: true });
};

// PUT /api/permissions/{id}   (a system permission keeps its name)
export const updatePermission = async (id, data) => {
  if (!USE_MOCK) return (await api.put(`/permissions/${id}`, data)).data;
  return withDb(ADMIN, (db) => {
    const cur = db.permissions.find((p) => p.id === id);
    if (!cur) fail("This permission no longer exists.");
    const next = checkPermission(db, data, id);
    if (cur.is_system && next.name !== cur.name) fail("The name of a system permission cannot be changed.");
    Object.assign(cur, next);
    logAction(db, `Updated permission ${cur.name}`);
    return cur;
  }, { write: true });
};

// DELETE /api/permissions/{id}
export const deletePermission = async (id) => {
  if (!USE_MOCK) return void (await api.delete(`/permissions/${id}`));
  return withDb(ADMIN, (db) => {
    const p = db.permissions.find((x) => x.id === id);
    if (!p) fail("This permission no longer exists.");
    if (p.is_system) fail(`${p.name} is a system permission and cannot be deleted.`);
    const used = db.rolePermissions.filter((l) => l.permission_id === id);
    if (used.length) {
      const names = used.map((l) => db.roles.find((r) => r.id === l.role_id)?.name).filter(Boolean);
      fail(`Cannot delete ${p.name}: roles use it (${names.join(", ")}). Remove it from them first.`);
    }
    db.permissions = db.permissions.filter((x) => x.id !== id);
    logAction(db, `Deleted permission ${p.name}`);
  }, { write: true });
};

// ============================================================ roles

// GET /api/roles
export const getRoles = async () =>
  USE_MOCK ? withDb(ADMIN, (db) => db.roles) : (await api.get("/roles")).data;

// GET /api/role-permissions  -> [{ role_id, permission_id }]
export const getRolePermissions = async () =>
  USE_MOCK ? withDb(ADMIN, (db) => db.rolePermissions) : (await api.get("/role-permissions")).data;

// GET /api/user-roles  -> [{ user_id, role_id }]
export const getUserRoles = async () =>
  USE_MOCK ? withDb(ADMIN, (db) => db.userRoles) : (await api.get("/user-roles")).data;

const checkRole = (db, data, id) => {
  const name = text(data.name).toUpperCase().replaceAll(" ", "_");
  if (!name) fail("Enter the role name.");
  if (!/^[A-Z0-9_]+$/.test(name)) fail("Use letters, numbers and underscores only, for example NIGHT_AUDITOR.");
  if (db.roles.some((r) => r.id !== id && r.name === name)) fail(`The role ${name} already exists.`);
  return { name, description: text(data.description) };
};

// POST /api/roles
export const createRole = async (data) => {
  if (!USE_MOCK) return (await api.post("/roles", data)).data;
  return withDb(ADMIN, (db) => {
    const r = { id: db.nextRoleId++, ...checkRole(db, data, null), is_system: false };
    db.roles.push(r);
    logAction(db, `Created role ${r.name}`);
    return r;
  }, { write: true });
};

// PUT /api/roles/{id}
export const updateRole = async (id, data) => {
  if (!USE_MOCK) return (await api.put(`/roles/${id}`, data)).data;
  return withDb(ADMIN, (db) => {
    const cur = db.roles.find((r) => r.id === id);
    if (!cur) fail("This role no longer exists.");
    const next = checkRole(db, data, id);
    if (cur.is_system && next.name !== cur.name) fail("The name of a system role cannot be changed.");
    Object.assign(cur, next);
    logAction(db, `Updated role ${cur.name}`);
    return cur;
  }, { write: true });
};

// DELETE /api/roles/{id}
export const deleteRole = async (id) => {
  if (!USE_MOCK) return void (await api.delete(`/roles/${id}`));
  return withDb(ADMIN, (db) => {
    const r = db.roles.find((x) => x.id === id);
    if (!r) fail("This role no longer exists.");
    if (r.is_system) fail(`${r.name} is a system role and cannot be deleted.`);
    const holders = db.userRoles.filter((l) => l.role_id === id);
    if (holders.length) fail(`Cannot delete ${r.name}: ${holders.length} user(s) have it. Change their roles first.`);
    db.roles = db.roles.filter((x) => x.id !== id);
    db.rolePermissions = db.rolePermissions.filter((l) => l.role_id !== id);
    logAction(db, `Deleted role ${r.name}`);
  }, { write: true });
};

// PUT /api/roles/{id}/permissions   body: { permissionIds: [1, 2] }   (replaces the whole list)
export const setRolePermissions = async (roleId, permissionIds) => {
  if (!USE_MOCK) return (await api.put(`/roles/${roleId}/permissions`, { permissionIds })).data;
  return withDb(ADMIN, (db) => {
    const role = db.roles.find((r) => r.id === roleId);
    if (!role) fail("This role no longer exists.");
    const ids = [...new Set(permissionIds.map(Number))];
    if (ids.some((pid) => !db.permissions.some((p) => p.id === pid))) fail("One of the permissions no longer exists.");
    if (role.name === "ADMIN") {
      const must = db.permissions.filter((p) => ["ACCESS_MANAGE", "USER_MANAGE"].includes(p.name)).map((p) => p.id);
      if (must.some((pid) => !ids.includes(pid)))
        fail("ADMIN must keep USER_MANAGE and ACCESS_MANAGE, otherwise nobody could fix the roles later.");
    }
    db.rolePermissions = [
      ...db.rolePermissions.filter((l) => l.role_id !== roleId),
      ...ids.map((permission_id) => ({ role_id: roleId, permission_id })),
    ];
    logAction(db, `Set ${ids.length} permission(s) for role ${role.name}`);
  }, { write: true });
};

// PUT /api/users/{id}/roles   body: { roleIds: [1, 2] }   (replaces the whole list)
// The login role (ADMIN / STAFF / USER) is kept in step: it becomes the highest of those the user holds.
export const setUserRoles = async (userId, roleIds) => {
  if (!USE_MOCK) return (await api.put(`/users/${userId}/roles`, { roleIds })).data;
  return withDb(ADMIN, (db, me) => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) fail("This user no longer exists.");
    const ids = [...new Set(roleIds.map(Number))];
    if (ids.length === 0) fail("A user needs at least one role.");
    const roles = ids.map((rid) => db.roles.find((r) => r.id === rid));
    if (roles.some((r) => !r)) fail("One of the roles no longer exists.");
    const newBase = highestBaseRole(roles.map((r) => r.name));
    if (user.id === me.id && newBase !== user.role) fail("You cannot change your own access level.");
    if (user.role === "ADMIN" && newBase !== "ADMIN" && user.active) {
      const others = db.users.filter((u) => u.id !== user.id && u.role === "ADMIN" && u.active);
      if (others.length === 0) fail("At least one active administrator is required.");
    }
    db.userRoles = [
      ...db.userRoles.filter((l) => l.user_id !== userId),
      ...ids.map((role_id) => ({ user_id: userId, role_id })),
    ];
    user.role = newBase;
    logAction(db, `Set roles of ${user.name}: ${roles.map((r) => r.name).join(", ")}`);
  }, { write: true });
};

// ============================================================ guests

// GET /api/guests
export const getGuests = async () =>
  USE_MOCK ? withDb(TEAM, (db) => db.guests) : (await api.get("/guests")).data;

const checkGuest = (db, data, id) => {
  const full_name = text(data.full_name);
  if (!full_name) fail("Enter the guest's full name.");
  const email = text(data.email);
  if (email && !/^\S+@\S+\.\S+$/.test(email)) fail("Enter a valid email, or leave it empty.");
  if (!text(data.phone) && !email) fail("Enter a phone number or an email so the guest can be reached.");
  const id_type = text(data.id_type);
  if (id_type && !ID_TYPES.some((t) => t.value === id_type)) fail("Choose a valid ID type.");
  const id_number = text(data.id_number);
  if (id_number && !id_type) fail("Choose the ID type for this ID number.");
  if (id_number && db.guests.some((g) => g.id !== id && g.id_type === id_type && g.id_number.toLowerCase() === id_number.toLowerCase()))
    fail("Another guest already has this ID number.");
  const user_id = data.user_id === "" || data.user_id == null ? null : Number(data.user_id);
  if (user_id !== null) {
    if (!db.users.some((u) => u.id === user_id)) fail("The linked user no longer exists.");
    if (db.guests.some((g) => g.id !== id && g.user_id === user_id)) fail("This user is already linked to another guest.");
  }
  return { user_id, full_name, email, phone: text(data.phone), id_type, id_number, country: text(data.country) };
};

// POST /api/guests
export const createGuest = async (data) => {
  if (!USE_MOCK) return (await api.post("/guests", data)).data;
  return withDb(TEAM, (db) => {
    const g = { id: db.nextGuestId++, ...checkGuest(db, data, null) };
    db.guests.push(g);
    logAction(db, `Created guest ${g.full_name}`);
    return g;
  }, { write: true });
};

// PUT /api/guests/{id}
export const updateGuest = async (id, data) => {
  if (!USE_MOCK) return (await api.put(`/guests/${id}`, data)).data;
  return withDb(TEAM, (db) => {
    const cur = db.guests.find((g) => g.id === id);
    if (!cur) fail("This guest no longer exists.");
    Object.assign(cur, checkGuest(db, data, id));
    logAction(db, `Updated guest ${cur.full_name}`);
    return cur;
  }, { write: true });
};

// DELETE /api/guests/{id}
export const deleteGuest = async (id) => {
  if (!USE_MOCK) return void (await api.delete(`/guests/${id}`));
  return withDb(ADMIN, (db) => {
    const g = db.guests.find((x) => x.id === id);
    if (!g) fail("This guest no longer exists.");
    const stays = db.reservations.filter((b) => b.guest_id === id);
    if (stays.length) fail(`Cannot delete ${g.full_name}: ${stays.length} reservation(s) belong to this guest.`);
    db.guests = db.guests.filter((x) => x.id !== id);
    logAction(db, `Deleted guest ${g.full_name}`);
  }, { write: true });
};

// ============================================================ reservations (table "bookings")

// GET /api/reservations   -> each booking with guest name, hotel name and its rooms
export const getReservations = async () => {
  if (!USE_MOCK) return (await api.get("/reservations")).data;
  return withDb(TEAM, (db) =>
    [...db.reservations]
      .sort((a, b) => b.id - a.id)
      .map((b) => ({
        ...b,
        guestName: db.guests.find((g) => g.id === b.guest_id)?.full_name ?? "—",
        hotelName: db.hotels.find((h) => h.id === b.hotel_id)?.name ?? "—",
        rooms: db.bookingRooms
          .filter((l) => l.booking_id === b.id)
          .map((l) => ({
            ...l,
            roomNo: db.hotelRooms.find((r) => r.id === l.room_id)?.roomNo ?? "—",
            typeName: db.roomTypes.find((t) => t.id === l.room_type_id)?.name ?? "—",
          })),
      }))
  );
};

// GET /api/hotel-rooms/free?hotel_id=1&checkIn=..&checkOut=..
// -> rooms that can be booked for those dates (maintenance and already-booked rooms left out)
export const getFreeRooms = async ({ hotel_id, checkIn, checkOut }) => {
  if (!USE_MOCK) return (await api.get("/hotel-rooms/free", { params: { hotel_id, checkIn, checkOut } })).data;
  return withDb(TEAM, (db) => {
    if (!hotel_id || !checkIn || !checkOut || checkOut <= checkIn) return [];
    return freeRooms(db, { hotel_id, checkIn, checkOut });
  });
};

// POST /api/reservations/quote   -> { nights, lines, subtotal, discountAmount, total, ... } (saves nothing)
export const quoteReservation = async (input) => {
  if (!USE_MOCK) return (await api.post("/reservations/quote", input)).data;
  return withDb(TEAM, (db) => computeQuote(db, input));
};

const checkNewGuest = (g) => {
  if (!text(g?.full_name)) fail("Enter the new guest's full name.");
  if (!text(g.phone) && !text(g.email)) fail("Enter the new guest's phone or email.");
  if (text(g.email) && !/^\S+@\S+\.\S+$/.test(text(g.email))) fail("Enter a valid email for the new guest.");
};

// POST /api/reservations   body: input + either guest_id or newGuest { full_name, phone, email, ... }
// Creates bookings + booking_rooms (+ discount_usage when a code is used) in one step.
export const createReservation = async (input) => {
  if (!USE_MOCK) return (await api.post("/reservations", input)).data;
  return withDb(TEAM, (db, me) => {
    let guest_id = input.guest_id ? Number(input.guest_id) : null;
    if (guest_id) {
      if (!db.guests.some((g) => g.id === guest_id)) fail("Choose a guest.");
    } else {
      checkNewGuest(input.newGuest);
    }
    // Price everything first, so a refused discount code leaves nothing half-saved.
    const quote = computeQuote(db, { ...input, guest_id }, { requireRooms: true });
    if (!guest_id) {
      const g = { id: db.nextGuestId++, ...checkGuest(db, input.newGuest, null) };
      db.guests.push(g);
      guest_id = g.id;
      // The usage limit is per guest and a new guest has no history, so the quote still holds.
    }
    const booking = commitReservation(db, { ...input, guest_id }, quote, {
      status: "CONFIRMED",
      userId: me.id,
      source: input.source || "WALK_IN",
    });
    logAction(db, `Created reservation ${booking.bookingCode}`);
    return booking;
  }, { write: true });
};

const findBooking = (db, id) => db.reservations.find((b) => b.id === id) ?? fail("This reservation no longer exists.");
const linesOf = (db, id) => db.bookingRooms.filter((l) => l.booking_id === id);

// PUT /api/reservations/{id}/check-in
export const checkInReservation = async (id) => {
  if (!USE_MOCK) return void (await api.put(`/reservations/${id}/check-in`));
  return withDb(TEAM, (db) => {
    const b = findBooking(db, id);
    const today = toISO(new Date());
    if (b.status !== "CONFIRMED") fail("Only a confirmed reservation can be checked in.");
    if (b.checkIn > today) fail(`This guest arrives on ${b.checkIn}. Check-in opens on that day.`);
    if (b.checkOut <= today) fail("The stay has already ended. Cancel it instead.");
    const lines = linesOf(db, id).filter((l) => l.active);
    for (const l of lines) {
      const room = db.hotelRooms.find((r) => r.id === l.room_id);
      if (room.status !== "AVAILABLE")
        fail(`Room ${room.roomNo} is ${room.status.toLowerCase()} and cannot be given to the guest yet.`);
    }
    lines.forEach((l) => (db.hotelRooms.find((r) => r.id === l.room_id).status = "OCCUPIED"));
    b.status = "CHECKED_IN";
    b.checkedInAt = new Date().toISOString();
    logAction(db, `Checked in ${b.bookingCode}`);
  }, { write: true });
};

// PUT /api/reservations/{id}/check-out   (rooms go to CLEANING and are released for booking)
export const checkOutReservation = async (id) => {
  if (!USE_MOCK) return void (await api.put(`/reservations/${id}/check-out`));
  return withDb(TEAM, (db) => {
    const b = findBooking(db, id);
    if (b.status !== "CHECKED_IN") fail("Only a guest who is checked in can be checked out.");
    linesOf(db, id).filter((l) => l.active).forEach((l) => {
      const room = db.hotelRooms.find((r) => r.id === l.room_id);
      if (room) room.status = "CLEANING";
      l.active = false;
    });
    b.status = "CHECKED_OUT";
    b.checkedOutAt = new Date().toISOString();
    logAction(db, `Checked out ${b.bookingCode}`);
  }, { write: true });
};

// PUT /api/reservations/{id}/cancel   body: { reason }
// Frees the rooms and gives the discount use back (discount_usage.released = true, usedCount - 1).
export const cancelReservation = async (id, reason) => {
  if (!USE_MOCK) return void (await api.put(`/reservations/${id}/cancel`, { reason }));
  return withDb(TEAM, (db) => {
    const b = findBooking(db, id);
    if (b.status === "CANCELLED") fail("This reservation is already cancelled.");
    if (b.status === "CHECKED_IN") fail("The guest is in the hotel. Check them out instead of cancelling.");
    if (b.status === "CHECKED_OUT") fail("This stay is finished and cannot be cancelled.");
    if (!text(reason)) fail("Enter the reason for cancelling.");
    linesOf(db, id).forEach((l) => (l.active = false));
    db.discountUsage.filter((u) => u.booking_id === id && !u.released).forEach((u) => {
      u.released = true;
      const d = db.discounts.find((x) => x.id === u.discount_id);
      if (d && d.usedCount > 0) d.usedCount -= 1;
    });
    b.status = "CANCELLED";
    b.cancelReason = text(reason);
    b.cancelledAt = new Date().toISOString();
    logAction(db, `Cancelled ${b.bookingCode}`);
  }, { write: true });
};

export const whoAmI = () => currentDbUser(loadDb());
