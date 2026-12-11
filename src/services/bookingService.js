
import api from "./api";
import { USE_MOCK } from "../config";
import {
  assertRole,
  currentDbUser,
  loadDb,
  logAction,
  nightsBetween,
  overlaps,
  paidFor,
  refundCardPayments,
  saveDb,
  wait,
  withPayment,
} from "./mockDb";
import { joinPayment } from "./paymentService";
import { getStoredUser } from "../utils/authStorage";
import { CASH_PLANS, depositFor } from "../utils/cashPlan";
import { detectBrand, onlyDigits, validateCard } from "../utils/card";

// POST /api/bookings
export const createBooking = async (data) => {
  if (USE_MOCK) {
    await wait();

    const db = loadDb();
    const room = db.rooms.find((r) => r.id === data.roomId);

    if (!room) throw new Error("Room not found");

    if (room.status === "MAINTENANCE") {
      throw new Error("Room is under maintenance and cannot be booked.");
    }

    const clash = db.bookings.some(
      (b) =>
        b.roomId === room.id &&
        !["CANCELLED", "NO_SHOW"].includes(b.status) &&
        overlaps(b.checkIn, b.checkOut, data.checkIn, data.checkOut)
    );

    if (clash) throw new Error("Room already booked for these dates");

    const cashPlan = data.cashPlan ?? CASH_PLANS.FULL;

    if (!Object.values(CASH_PLANS).includes(cashPlan)) {
      throw new Error("Choose how you will pay.");
    }

    const totalPrice =
      room.pricePerNight * nightsBetween(data.checkIn, data.checkOut);

    const booking = {
      id: db.nextBookingId++,
      roomId: room.id,
      roomName: room.name,
      guestName: data.guestName,
      guestEmail: data.guestEmail,
      guestPhone: data.guestPhone,
      checkIn: data.checkIn,
      checkOut: data.checkOut,
      adults: data.adults,
      children: data.children,
      totalPrice,
      pricePerNight: room.pricePerNight,
      status: "PENDING",
      stayStatus: "NOT_ARRIVED",
      source: "ONLINE",
      paymentMethod: "CASH",
      cashPlan,
      depositDue:
        cashPlan === CASH_PLANS.DEPOSIT
          ? depositFor(room.pricePerNight, totalPrice)
          : 0,
    };

    db.bookings.push(booking);
    saveDb(db);
    return booking;
  }

  return (await api.post("/bookings", data)).data;
};

// GET /api/bookings/my
export const getMyBookings = async () => {
  if (USE_MOCK) {
    await wait();

    const email = getStoredUser()?.email.toLowerCase();
    const db = loadDb();

    return db.bookings
      .filter((b) => b.guestEmail.toLowerCase() === email)
      .map((b) => withPayment(db, b));
  }

  return (await api.get("/bookings/my")).data;
};

// PUT /api/bookings/{id}/cancel
export const cancelBooking = async (id) => {
  if (USE_MOCK) {
    await wait();

    const db = loadDb();
    const me = currentDbUser(db);
    const booking = db.bookings.find((b) => b.id === id);

    if (!booking) throw new Error("Booking not found.");

    if (me?.role === "USER" && withPayment(db, booking).cashPaid > 0) {
      throw new Error(
        "This booking has a cash payment. Please contact the guesthouse to cancel it and arrange a refund."
      );
    }

    db.bookings = db.bookings.map((b) =>
      b.id === id ? { ...b, status: "CANCELLED" } : b
    );

    refundCardPayments(db, id);
    saveDb(db);
    return;
  }

  await api.put(`/bookings/${id}/cancel`);
};

// Admin: GET /api/admin/bookings
export const getAllBookings = async () => {
  if (USE_MOCK) {
    await wait();

    const db = loadDb();
    assertRole(db, ["ADMIN", "STAFF"]);

    return [...db.bookings]
      .reverse()
      .map((b) => withPayment(db, b));
  }

  return (await api.get("/admin/bookings")).data;
};

// Admin: PUT /api/admin/bookings/{id}/status
export const updateBookingStatus = async (id, status) => {
  if (USE_MOCK) {
    await wait(150);

    const db = loadDb();
    const me = assertRole(db, ["ADMIN", "STAFF"]);
    const target = db.bookings.find((b) => b.id === id);

    if (
      status === "CANCELLED" &&
      target?.stayStatus === "CHECKED_IN"
    ) {
      throw new Error(
        "A checked-in guest must be checked out, not cancelled."
      );
    }

    if (
      status === "CANCELLED" &&
      me.role === "STAFF" &&
      paidFor(db, id) > 0
    ) {
      throw new Error(
        "This booking has a payment. Ask an admin to cancel it and handle the refund."
      );
    }

    db.bookings = db.bookings.map((b) =>
      b.id === id ? { ...b, status } : b
    );

    if (status === "CANCELLED") {
      refundCardPayments(db, id);
    }

    saveDb(db);
    return;
  }

  await api.put(`/admin/bookings/${id}/status`, null, {
    params: { status },
  });
};

// Pay by card and book in one step.
export const bookWithCard = async (data, card, otp) => {
  if (!USE_MOCK) {
    throw new Error(
      "Connect a payment provider here. Card numbers must never be sent to your own server."
    );
  }

  const problem = validateCard(card);
  if (problem) throw new Error(problem);

  await wait(otp ? 900 : 1600);

  const db = loadDb();
  const room = db.rooms.find((r) => r.id === data.roomId);

  if (!room) throw new Error("Room not found");

  if (room.status === "MAINTENANCE") {
    throw new Error("Room is under maintenance and cannot be booked.");
  }

  const clash = db.bookings.some(
    (b) =>
      b.roomId === room.id &&
      !["CANCELLED", "NO_SHOW"].includes(b.status) &&
      overlaps(b.checkIn, b.checkOut, data.checkIn, data.checkOut)
  );

  if (clash) {
    throw new Error(
      "Room already booked for these dates. You have not been charged."
    );
  }

  const digits = onlyDigits(card.number);

  if (digits === "4000000000000002") {
    throw new Error("Your card was declined. Try a different card.");
  }

  if (digits === "4000000000009995") {
    throw new Error(
      "Your card has insufficient funds. Try a different card."
    );
  }

  if (digits === "4000000000003220") {
    if (!otp) return { requiresAuth: true };

    if (otp !== "123456") {
      throw new Error(
        "That verification code is not correct. Try again."
      );
    }
  }

  const totalPrice =
    room.pricePerNight * nightsBetween(data.checkIn, data.checkOut);

  const booking = {
    id: db.nextBookingId++,
    roomId: room.id,
    roomName: room.name,
    guestName: data.guestName,
    guestEmail: data.guestEmail,
    guestPhone: data.guestPhone,
    checkIn: data.checkIn,
    checkOut: data.checkOut,
    adults: data.adults,
    children: data.children,
    totalPrice,
    pricePerNight: room.pricePerNight,
    status: "CONFIRMED",
    stayStatus: "NOT_ARRIVED",
    source: "ONLINE",
    paymentMethod: "CARD",
    cashPlan: null,
    depositDue: 0,
  };

  const id = db.nextPaymentId++;

  const payment = {
    id,
    receiptNo: `R-${String(id).padStart(4, "0")}`,
    bookingId: booking.id,
    amount: totalPrice,
    note: "",
    method: "CARD",
    cardBrand: detectBrand(digits),
    cardLast4: digits.slice(-4),
    transactionId: `txn_${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 8)}`,
    receivedBy: null,
    receivedByName: "Online card payment",
    time: new Date().toISOString(),
    voided: false,
    voidReason: "",
    handoverId: 0,
    refunded: false,
  };

  db.bookings.push(booking);
  db.payments.push(payment);

  logAction(
    db,
    `Card payment of $${totalPrice.toFixed(2)} for booking #${booking.id} (${payment.cardBrand} •••• ${payment.cardLast4})`
  );

  saveDb(db);

  return {
    booking,
    payment: joinPayment(db, payment),
  };
};
