import { USE_MOCK } from "../config";
import api from "./api";
import {
  assertRole,
  loadDb,
  logAction,
  nightsBetween,
  overlaps,
  paidFor,
  saveDb,
  wait,
  withPayment,
} from "./mockDb";
import { recordCashPayment } from "./paymentService";
import { CASH_PLANS } from "../utils/cashPlan";
import { toISO, addDays } from "../utils/dates";

const FRONT_DESK_ROLES = ["ADMIN", "STAFF"];

export const getFrontDeskData = async () => {
  if (!USE_MOCK) {
    return (await api.get("/admin/front-desk")).data;
  }

  await wait(120);

  const db = loadDb();
  assertRole(db, FRONT_DESK_ROLES);

  return {
    rooms: db.rooms,
    bookings: [...db.bookings]
      .map((b) => withPayment(db, b))
      .sort((a, b) => a.checkIn.localeCompare(b.checkIn)),
  };
};

export const createWalkIn = async (data) => {
  if (!USE_MOCK) {
    return (await api.post("/admin/walk-ins", data)).data;
  }

  await wait(180);

  const db = loadDb();
  const actor = assertRole(db, FRONT_DESK_ROLES);
  const room = db.rooms.find((r) => r.id === Number(data.roomId));

  if (!room || room.status !== "AVAILABLE") {
    throw new Error("That room is not available. Choose another room.");
  }

  const today = toISO(new Date());
  const checkOut = data.checkOut || addDays(today, 1);

  if (checkOut <= today) {
    throw new Error("Check-out must be after today.");
  }

  const hasConflict = db.bookings.some(
    (b) =>
      b.roomId === room.id &&
      !["CANCELLED", "NO_SHOW"].includes(b.status) &&
      overlaps(b.checkIn, b.checkOut, today, checkOut)
  );

  if (hasConflict) {
    throw new Error("That room already has a booking overlapping these dates.");
  }

  const nights = nightsBetween(today, checkOut);
  const totalPrice = Number((room.pricePerNight * nights).toFixed(2));

  const booking = {
    id: db.nextBookingId++,
    roomId: room.id,
    roomName: room.name,
    guestName: data.guestName.trim(),
    guestEmail: data.guestEmail?.trim() || "",
    guestPhone: data.guestPhone?.trim() || "",
    nationalId: data.nationalId?.trim() || "",
    checkIn: today,
    checkOut,
    adults: Number(data.adults || 1),
    children: Number(data.children || 0),
    totalPrice,
    pricePerNight: room.pricePerNight,
    status: "CONFIRMED",
    stayStatus: "CHECKED_IN",
    source: "WALK_IN",
    paymentMethod: "CASH",
    cashPlan: CASH_PLANS.FULL,
    depositDue: 0,
    checkedInAt: new Date().toISOString(),
    checkedInBy: actor.name,
  };

  db.bookings.push(booking);

  room.status = "OCCUPIED";
  room.available = false;

  logAction(db, `Walk-in guest ${booking.guestName} checked into ${room.name}`);

  saveDb(db);

  let payment = null;
  const initialCash = Number(data.initialCash || 0);

  if (initialCash > 0) {
    payment = await recordCashPayment({
      bookingId: booking.id,
      amount: Math.min(initialCash, totalPrice),
      note: data.cashNote?.trim() || "Walk-in payment at check-in",
    });
  }

  return {
    booking: withPayment(
      db,
      loadDb().bookings.find((x) => x.id === booking.id)
    ),
    payment,
  };
};

export const checkInBooking = async (bookingId, roomId) => {
  if (!USE_MOCK) {
    return (
      await api.post(`/admin/bookings/${bookingId}/check-in`, {
        roomId,
      })
    ).data;
  }

  await wait(150);

  const db = loadDb();
  const actor = assertRole(db, FRONT_DESK_ROLES);
  const booking = db.bookings.find((b) => b.id === Number(bookingId));
  const room = db.rooms.find((r) => r.id === Number(roomId || booking?.roomId));

  if (!booking || booking.status !== "CONFIRMED") {
    throw new Error("Only confirmed bookings can be checked in.");
  }

  if (booking.stayStatus === "CHECKED_IN") {
    throw new Error("This guest is already checked in.");
  }

  if (booking.stayStatus === "CHECKED_OUT") {
    throw new Error("This booking has already checked out.");
  }

  if (booking.checkIn > toISO(new Date())) {
    throw new Error("This guest is not due to check in yet.");
  }

  if (!room || room.status !== "AVAILABLE") {
    throw new Error("The selected room is not clean and ready for check-in.");
  }

  const roomDateConflict = db.bookings.some(
    (b) =>
      b.id !== booking.id &&
      b.roomId === room.id &&
      !["CANCELLED", "NO_SHOW"].includes(b.status) &&
      overlaps(b.checkIn, b.checkOut, booking.checkIn, booking.checkOut)
  );

  if (roomDateConflict) {
    throw new Error("This room has another reservation during these dates.");
  }

  const alreadyOccupiedByOther = db.bookings.some(
    (b) =>
      b.id !== booking.id &&
      b.roomId === room.id &&
      b.status !== "CANCELLED" &&
      b.stayStatus === "CHECKED_IN"
  );

  if (alreadyOccupiedByOther) {
    throw new Error("Another guest is currently checked in to this room.");
  }

  if (room.id !== booking.roomId) {
    booking.roomId = room.id;
    booking.roomName = room.name;
  }

  booking.stayStatus = "CHECKED_IN";
  booking.checkedInAt = new Date().toISOString();
  booking.checkedInBy = actor.name;

  room.status = "OCCUPIED";
  room.available = false;

  logAction(db, `${booking.guestName} checked in to ${room.name}`);

  saveDb(db);
  return withPayment(db, booking);
};

export const checkOutBooking = async (
  bookingId,
  { early = false, checkOutDate } = {}
) => {
  if (!USE_MOCK) {
    return (
      await api.post(`/admin/bookings/${bookingId}/check-out`, {
        early,
        checkOutDate,
      })
    ).data;
  }

  await wait(150);

  const db = loadDb();
  const actor = assertRole(db, FRONT_DESK_ROLES);
  const booking = db.bookings.find((b) => b.id === Number(bookingId));

  if (!booking || booking.stayStatus !== "CHECKED_IN") {
    throw new Error("This guest is not currently checked in.");
  }

  const room = db.rooms.find((r) => r.id === booking.roomId);

  if (!room) {
    throw new Error("The assigned room could not be found.");
  }

  const today = toISO(new Date());
  const nowIso = new Date().toISOString();

  if (early) {
    const actualCheckOut = checkOutDate || today;
    const scheduledCheckOut = booking.checkOut;

    if (actualCheckOut <= booking.checkIn) {
      throw new Error("Actual check-out must be after the check-in date.");
    }

    if (actualCheckOut > today) {
      throw new Error("Actual early check-out cannot be in the future.");
    }

    if (actualCheckOut >= scheduledCheckOut) {
      throw new Error("Choose a date earlier than the scheduled check-out.");
    }

    const originalTotal = Number(booking.totalPrice || 0);

    const scheduledNights = Math.max(
      1,
      nightsBetween(booking.checkIn, scheduledCheckOut)
    );

    const nightlyRate = Number(
      booking.pricePerNight ?? originalTotal / scheduledNights
    );

    const actualNights = Math.max(
      0,
      nightsBetween(booking.checkIn, actualCheckOut)
    );

    const adjustedTotal = Number((nightlyRate * actualNights).toFixed(2));

    const amountPaid = paidFor(db, booking.id);

    // Keep the original scheduled date and original bill for reference.
    booking.originalCheckOut = booking.originalCheckOut || scheduledCheckOut;

    booking.originalTotalPrice = booking.originalTotalPrice ?? originalTotal;

    booking.pricePerNight = nightlyRate;

    // Change the active reservation end date to the actual checkout date.
    // This releases the remaining nights for new reservations.
    booking.checkOut = actualCheckOut;
    booking.totalPrice = adjustedTotal;
    booking.earlyCheckOut = true;
    booking.earlyCheckOutAt = nowIso;

    // Store the billing adjustment for staff review.
    booking.billingAdjustment = {
      type: "EARLY_CHECKOUT",
      scheduledCheckOut: booking.originalCheckOut,
      actualCheckOut,
      originalTotal,
      adjustedTotal,
      nightsRemoved: Math.max(0, scheduledNights - actualNights),
      amountPaid,
      refundDue: Number(Math.max(0, amountPaid - adjustedTotal).toFixed(2)),
      balanceDue: Number(Math.max(0, adjustedTotal - amountPaid).toFixed(2)),
      refundStatus:
        amountPaid > adjustedTotal ? "REFUND_REQUIRED" : "NO_REFUND_DUE",
      calculatedAt: nowIso,
      calculatedBy: actor.name,
    };
  }

  booking.stayStatus = "CHECKED_OUT";
  booking.checkedOutAt = nowIso;
  booking.checkedOutBy = actor.name;

  // The room is physically unavailable until housekeeping finishes.
  room.status = "CLEANING";
  room.available = false;

  // Create a housekeeping task automatically after checkout.
  const task = {
    id: db.nextTaskId++,
    roomId: room.id,
    roomName: room.name,
    bookingId: booking.id,
    guestName: booking.guestName,
    status: "PENDING",
    createdAt: nowIso,
    assignedTo: "",
    note: early
      ? `Early check-out on ${booking.checkOut}. Original scheduled check-out: ${booking.originalCheckOut}.`
      : "",
    issue: "",
    inspectionRequired: true,
  };

  db.housekeepingTasks.unshift(task);

  logAction(
    db,
    early
      ? `${booking.guestName} checked out early of ${room.name}; actual checkout ${booking.checkOut}, scheduled checkout ${booking.originalCheckOut}; housekeeping task #${task.id} created`
      : `${booking.guestName} checked out of ${room.name}; housekeeping task #${task.id} created`
  );

  saveDb(db);

  return {
    booking: withPayment(db, booking),
    task,
  };
};
