// A tiny fake database that lives in the browser (localStorage).
// Used only when USE_MOCK is true in src/config.js.
// NOTE: this is for demos only. Anything in the browser can be read by whoever uses it.
// Real privacy needs a backend that checks the role on every request.

import { addDays, diffNights, toISO } from "../utils/dates";
import { getStoredUser } from "../utils/authStorage";
import { ensureSetup } from "./setupSeed";
import { ensureFlow } from "./flowSeed";

const KEY = "guesthouse_mock_db";
const VERSION = 4;

const img = (n) => `/assets/photo_${n}_2026-12-11_11-41-43.jpg`;

// Older saved data may still point at the removed internet photos.
const OLD_ROOM_PHOTOS = {
  "garden-single": 16,
  "standard-double": 8,
  "twin-room": 15,
  "deluxe-balcony": 14,
  "family-room": 10,
  "pool-suite": 6,
};

const person = (o) => ({
  active: true,
  position: "",
  phone: "",
  address: "",
  nationalId: "",
  dateOfBirth: "",
  salary: "",
  emergencyName: "",
  emergencyPhone: "",
  ...o,
});

const seed = () => {
  const today = toISO(new Date());
  const ago = (hours) => new Date(Date.now() - hours * 36e5).toISOString();

  return ensureSetup({
    version: VERSION,
    nextRoomId: 7,
    nextBookingId: 3,
    nextUserId: 5,
    nextPaymentId: 3,
    nextHandoverId: 2,
    nextTaskId: 1,

    housekeepingTasks: [],
    audit: [],

    users: [
      person({
        id: 1,
        name: "Vanna Admin",
        email: "admin@demo.com",
        password: "admin123",
        role: "ADMIN",
        position: "Manager",
        phone: "012 111 222",
        address: "Svay Dangkum, Siem Reap",
        nationalId: "010234567",
        dateOfBirth: "1985-04-12",
        salary: 900,
        emergencyName: "Chantha",
        emergencyPhone: "012 999 111",
      }),

      person({
        id: 2,
        name: "Dara Staff",
        email: "staff@demo.com",
        password: "staff123",
        role: "STAFF",
        position: "Receptionist",
        phone: "012 333 444",
        address: "Sala Kamreuk, Siem Reap",
        nationalId: "020345678",
        dateOfBirth: "1996-09-03",
        salary: 350,
        emergencyName: "Sokha",
        emergencyPhone: "012 777 888",
      }),

      person({
        id: 3,
        name: "Srey Leak",
        email: "staff2@demo.com",
        password: "staff123",
        role: "STAFF",
        position: "Housekeeping",
        phone: "011 555 666",
        address: "Slor Kram, Siem Reap",
        nationalId: "030456789",
        dateOfBirth: "1999-01-27",
        salary: 300,
        emergencyName: "Vanna",
        emergencyPhone: "011 222 333",
      }),

      person({
        id: 4,
        name: "Sophea Guest",
        email: "guest@demo.com",
        password: "guest123",
        role: "USER",
        phone: "012 345 678",
      }),
    ],

    rooms: [
      {
        id: 1,
        name: "Garden Single",
        type: "Single",
        pricePerNight: 18,
        capacity: 1,
        available: true,
        status: "AVAILABLE",
        imageUrl: img(16),
        description:
          "A quiet single room facing the garden, with a writing desk and air conditioning.",
      },
      {
        id: 2,
        name: "Standard Double",
        type: "Double",
        pricePerNight: 25,
        capacity: 2,
        available: true,
        status: "AVAILABLE",
        imageUrl: img(8),
        description:
          "A bright double room with a flat-screen TV, tea and coffee, and a private shower.",
      },
      {
        id: 3,
        name: "Twin Room",
        type: "Twin",
        pricePerNight: 28,
        capacity: 2,
        available: true,
        status: "AVAILABLE",
        imageUrl: img(15),
        description: "Two single beds, ideal for friends travelling together.",
      },
      {
        id: 4,
        name: "Deluxe Double with Balcony",
        type: "Deluxe",
        pricePerNight: 35,
        capacity: 3,
        available: true,
        status: "AVAILABLE",
        imageUrl: img(14),
        description:
          "A larger room with a private balcony over the pool and extra space for a third guest.",
      },
      {
        id: 5,
        name: "Family Room",
        type: "Family",
        pricePerNight: 48,
        capacity: 4,
        available: true,
        status: "AVAILABLE",
        imageUrl: img(10),
        description:
          "Two double beds and a sitting area. Comfortable for a family of four.",
      },
      {
        id: 6,
        name: "Pool View Suite",
        type: "Suite",
        pricePerNight: 60,
        capacity: 4,
        available: true,
        status: "AVAILABLE",
        imageUrl: img(6),
        description:
          "Our best room, opening straight onto the pool, with a separate living area.",
      },
    ],

    bookings: [
      {
        id: 1,
        roomId: 2,
        roomName: "Standard Double",
        guestName: "Sophea Guest",
        guestEmail: "guest@demo.com",
        guestPhone: "012 345 678",
        checkIn: addDays(today, 10),
        checkOut: addDays(today, 13),
        adults: 2,
        children: 0,
        totalPrice: 75,
        status: "CONFIRMED",
        stayStatus: "NOT_ARRIVED",
        source: "ONLINE",
      },
      {
        id: 2,
        roomId: 4,
        roomName: "Deluxe Double with Balcony",
        guestName: "Sophea Guest",
        guestEmail: "guest@demo.com",
        guestPhone: "012 345 678",
        checkIn: addDays(today, 30),
        checkOut: addDays(today, 32),
        adults: 2,
        children: 1,
        totalPrice: 70,
        status: "PENDING",
        stayStatus: "NOT_ARRIVED",
        source: "ONLINE",
      },
    ],

    payments: [
      {
        id: 1,
        receiptNo: "R-0001",
        bookingId: 1,
        amount: 30,
        note: "Deposit",
        receivedBy: 2,
        receivedByName: "Dara Staff",
        time: ago(20),
        voided: false,
        voidReason: "",
        handoverId: null,
      },
      {
        id: 2,
        receiptNo: "R-0002",
        bookingId: 2,
        amount: 25,
        note: "Deposit at the desk",
        receivedBy: 3,
        receivedByName: "Srey Leak",
        time: ago(50),
        voided: false,
        voidReason: "",
        handoverId: 1,
      },
    ],

    handovers: [
      {
        id: 1,
        staffId: 3,
        staffName: "Srey Leak",
        amount: 25,
        paymentIds: [2],
        time: ago(48),
        note: "",
        status: "RECEIVED",
        countedAmount: 25,
        confirmedBy: "Vanna Admin",
        confirmedTime: ago(47),
        adminNote: "",
      },
    ],
  });
};

const save = (db) => localStorage.setItem(KEY, JSON.stringify(db));

// Check whether existing browser data has the required structure.
const looksValid = (db) =>
  db &&
  ["users", "rooms", "bookings", "payments", "handovers", "audit"].every(
    (key) => Array.isArray(db[key])
  );

// Load the database.
export const loadDb = () => {
  try {
    const raw = localStorage.getItem(KEY);

    if (raw) {
      const db = JSON.parse(raw);

      if (looksValid(db)) {
        db.version = VERSION;

        // Swap any old internet photo links for the local ones.
        db.rooms.forEach((r) => {
          const m = /picsum\.photos\/seed\/([^/]+)\//.exec(r.imageUrl || "");
          if (m) r.imageUrl = OLD_ROOM_PHOTOS[m[1]] ? img(OLD_ROOM_PHOTOS[m[1]]) : "";
        });

        // Add missing workflow fields without deleting existing data.
        db.housekeepingTasks ??= [];
        db.nextTaskId ??= 1;

        // Hotel setup tables (hotels, room types, rate plans, discounts ...).
        ensureSetup(db);

        // Roles, permissions, guests, reservations ... (the rest of the database diagram).
        ensureFlow(db);

        // -----------------------------------------
        // ROOM STATUS = PHYSICAL ROOM CONDITION
        // -----------------------------------------
        db.rooms.forEach((room) => {
          room.status ??=
            room.available === false ? "MAINTENANCE" : "AVAILABLE";

          // Convert old RESERVED status into AVAILABLE.
          // Reservation dates are NOT room cleanliness status.
          if (room.status === "RESERVED") {
            room.status = "AVAILABLE";
          }

          // Physical readiness only.
          room.available = room.status === "AVAILABLE";
        });

        // -----------------------------------------
        // BOOKING AND STAY STATUS
        // -----------------------------------------
        db.bookings.forEach((booking) => {
          booking.stayStatus ??= "NOT_ARRIVED";
          booking.source ??= "ONLINE";
        });

        // -----------------------------------------
        // UPDATE ID COUNTERS
        // -----------------------------------------
        db.nextRoomId ??=
          Math.max(0, ...db.rooms.map((r) => Number(r.id) || 0)) + 1;

        db.nextBookingId ??=
          Math.max(0, ...db.bookings.map((b) => Number(b.id) || 0)) + 1;

        db.nextPaymentId ??=
          Math.max(0, ...db.payments.map((p) => Number(p.id) || 0)) + 1;

        db.nextHandoverId ??=
          Math.max(0, ...db.handovers.map((h) => Number(h.id) || 0)) + 1;

        save(db);
        return db;
      }
    }
  } catch {
    // Broken data: use fresh sample data.
  }

  const db = ensureFlow(seed());
  save(db);
  return db;
};

export const saveDb = save;

export const resetMockDb = () => localStorage.removeItem(KEY);

export const wait = (ms = 350) =>
  new Promise((resolve) => setTimeout(resolve, ms));

// -----------------------------------------
// DATE AVAILABILITY
// -----------------------------------------

// True when two date ranges share at least one night.
// Check-out date is exclusive.
export const overlaps = (aIn, aOut, bIn, bOut) => aIn < bOut && aOut > bIn;

export const nightsBetween = diffNights;

// -----------------------------------------
// USER AND ROLE HELPERS
// -----------------------------------------

export const currentDbUser = (db) => {
  const email = getStoredUser()?.email?.toLowerCase();

  return (
    db.users.find((u) => u.email.toLowerCase() === email && u.active) ?? null
  );
};

export const assertRole = (db, roles) => {
  const me = currentDbUser(db);

  if (!me || !roles.includes(me.role)) {
    throw new Error("You do not have permission to do this.");
  }

  return me;
};

// -----------------------------------------
// AUDIT LOG
// -----------------------------------------

export const logAction = (db, text) => {
  const actor = currentDbUser(db)?.name ?? "System";

  db.audit.unshift({
    id: Date.now() + Math.random(),
    time: new Date().toISOString(),
    actor,
    text,
  });

  db.audit = db.audit.slice(0, 100);
};

// -----------------------------------------
// MONEY HELPERS
// -----------------------------------------

export const round2 = (n) => Math.round(n * 100) / 100;

// A payment counts as received unless voided or refunded.
export const isLive = (p) => !p.voided && !p.refunded;

// Total money paid for a booking.
export const paidFor = (db, bookingId) =>
  round2(
    db.payments
      .filter((p) => p.bookingId === bookingId && isLive(p))
      .reduce((sum, p) => sum + p.amount, 0)
  );

// Add payment information to a booking.
export const withPayment = (db, booking) => {
  const paid = paidFor(db, booking.id);

  const cashPaid = round2(
    db.payments
      .filter(
        (p) => p.bookingId === booking.id && isLive(p) && p.method !== "CARD"
      )
      .reduce((sum, p) => sum + p.amount, 0)
  );

  const balance =
    booking.status === "CANCELLED"
      ? 0
      : Math.max(round2(booking.totalPrice - paid), 0);

  const paymentStatus =
    paid <= 0 ? "UNPAID" : paid >= booking.totalPrice ? "PAID" : "PARTIAL";

  const cardPayment =
    db.payments.find(
      (p) => p.bookingId === booking.id && p.method === "CARD"
    ) ?? null;

  return {
    ...booking,
    paidAmount: paid,
    cashPaid,
    balance,
    paymentStatus,
    cardPayment,
  };
};

// Refund card payments when a booking is cancelled.
export const refundCardPayments = (db, bookingId) => {
  const now = new Date().toISOString();

  db.payments.forEach((p) => {
    if (p.bookingId === bookingId && p.method === "CARD" && isLive(p)) {
      p.refunded = true;
      p.refundTime = now;
    }
  });
};
