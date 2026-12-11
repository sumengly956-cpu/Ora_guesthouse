// Cash payments, handovers (staff giving cash to the admin) and the admin summary.
// Demo mode keeps everything in mockDb. Real endpoints are noted above each function.
import api from "./api";
import { USE_MOCK } from "../config";
import { assertRole, isLive, loadDb, logAction, paidFor, round2, saveDb, wait } from "./mockDb";
import { toISO, addDays } from "../utils/dates";

const money = (n) => `$${n.toFixed(2)}`;
const sum = (list) => round2(list.reduce((total, p) => total + p.amount, 0));
const dayOf = (payment) => toISO(new Date(payment.time));

// A payment together with the booking details a receipt needs
export const joinPayment = (db, p) => {
  const b = db.bookings.find((x) => x.id === p.bookingId);
  const paid = paidFor(db, p.bookingId);
  return {
    ...p,
    roomName: b?.roomName ?? "",
    guestName: b?.guestName ?? "",
    guestEmail: b?.guestEmail ?? "",
    checkIn: b?.checkIn ?? "",
    checkOut: b?.checkOut ?? "",
    bookingTotal: b?.totalPrice ?? 0,
    bookingPaid: paid,
    bookingBalance: round2((b?.totalPrice ?? 0) - paid),
  };
};

// POST /api/payments   body: { bookingId, amount, note }
export const recordCashPayment = async ({ bookingId, amount, note }) => {
  if (USE_MOCK) {
    await wait();
    const db = loadDb();
    const me = assertRole(db, ["ADMIN", "STAFF"]);
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error("Booking not found.");
    if (booking.status === "CANCELLED") throw new Error("This booking is cancelled.");
    const value = round2(Number(amount));
    if (!(value > 0)) throw new Error("Enter an amount above 0.");
    const balance = round2(booking.totalPrice - paidFor(db, booking.id));
    if (value > balance) throw new Error(`The amount is more than the balance of ${money(balance)}.`);
    const id = db.nextPaymentId++;
    const payment = {
      id,
      receiptNo: `R-${String(id).padStart(4, "0")}`,
      bookingId,
      amount: value,
      note: (note ?? "").trim(),
      method: "CASH",
      receivedBy: me.id,
      receivedByName: me.name,
      time: new Date().toISOString(),
      voided: false,
      voidReason: "",
      handoverId: me.role === "ADMIN" ? 0 : null, // 0 = the admin kept it, null = staff still holds it
    };
    db.payments.push(payment);
    logAction(db, `Recorded ${money(value)} cash for booking #${booking.id}`);
    saveDb(db);
    return joinPayment(db, payment);
  }
  return (await api.post("/payments", { bookingId, amount, note })).data;
};

// GET /api/payments   (admin: all, staff: only their own)
export const getPayments = async () => {
  if (USE_MOCK) {
    await wait();
    const db = loadDb();
    const me = assertRole(db, ["ADMIN", "STAFF"]);
    return db.payments
      .filter((p) => me.role === "ADMIN" || p.receivedBy === me.id)
      .map((p) => joinPayment(db, p))
      .sort((a, b) => b.time.localeCompare(a.time));
  }
  return (await api.get("/payments")).data;
};

// PUT /api/payments/{id}/void   body: { reason }   (admin only)
export const voidPayment = async (id, reason) => {
  if (USE_MOCK) {
    await wait();
    const db = loadDb();
    assertRole(db, ["ADMIN"]);
    const p = db.payments.find((x) => x.id === id);
    if (!p) throw new Error("Payment not found.");
    if (p.method === "CARD") throw new Error("Card payments cannot be voided. They are refunded automatically when the booking is cancelled.");
    if (p.refunded) throw new Error("This payment was already refunded.");
    if (p.voided) throw new Error("This payment is already voided.");
    if (!reason?.trim()) throw new Error("Give a reason for voiding the payment.");
    if (p.handoverId > 0) throw new Error("This cash is already part of a handover and cannot be voided.");
    p.voided = true;
    p.voidReason = reason.trim();
    logAction(db, `Voided ${money(p.amount)} (${p.receiptNo}): ${p.voidReason}`);
    saveDb(db);
    return;
  }
  await api.put(`/payments/${id}/void`, { reason });
};

// POST /api/handovers   body: { note }   (staff gives all uncounted cash to the admin)
export const createHandover = async (note) => {
  if (USE_MOCK) {
    await wait();
    const db = loadDb();
    const me = assertRole(db, ["STAFF"]);
    const mine = db.payments.filter((p) => p.receivedBy === me.id && !p.voided && p.handoverId === null);
    if (mine.length === 0) throw new Error("You have no cash to hand over.");
    const handover = {
      id: db.nextHandoverId++,
      staffId: me.id,
      staffName: me.name,
      amount: sum(mine),
      paymentIds: mine.map((p) => p.id),
      time: new Date().toISOString(),
      note: (note ?? "").trim(),
      status: "PENDING",
      countedAmount: null,
      confirmedBy: "",
      confirmedTime: "",
      adminNote: "",
    };
    mine.forEach((p) => { p.handoverId = handover.id; });
    db.handovers.push(handover);
    logAction(db, `Handed over ${money(handover.amount)} cash`);
    saveDb(db);
    return handover;
  }
  return (await api.post("/handovers", { note })).data;
};

// GET /api/handovers   (admin: all, staff: their own)
export const getHandovers = async () => {
  if (USE_MOCK) {
    await wait(100);
    const db = loadDb();
    const me = assertRole(db, ["ADMIN", "STAFF"]);
    return db.handovers
      .filter((h) => me.role === "ADMIN" || h.staffId === me.id)
      .sort((a, b) => b.time.localeCompare(a.time));
  }
  return (await api.get("/handovers")).data;
};

// PUT /api/handovers/{id}/confirm   body: { countedAmount, note }   (admin counts the cash)
export const confirmHandover = async (id, countedAmount, note) => {
  if (USE_MOCK) {
    await wait();
    const db = loadDb();
    const me = assertRole(db, ["ADMIN"]);
    const h = db.handovers.find((x) => x.id === id);
    if (!h) throw new Error("Handover not found.");
    if (h.status !== "PENDING") throw new Error("This handover was already counted.");
    const counted = round2(Number(countedAmount));
    if (Number.isNaN(counted) || counted < 0) throw new Error("Enter the amount you counted.");
    h.countedAmount = counted;
    h.status = counted === h.amount ? "RECEIVED" : "DISPUTED";
    h.confirmedBy = me.name;
    h.confirmedTime = new Date().toISOString();
    h.adminNote = (note ?? "").trim();
    logAction(
      db,
      h.status === "RECEIVED"
        ? `Received ${money(counted)} from ${h.staffName}`
        : `Counted ${money(counted)} from ${h.staffName}, expected ${money(h.amount)}`,
    );
    saveDb(db);
    return h;
  }
  return (await api.put(`/handovers/${id}/confirm`, { countedAmount, note })).data;
};

// GET /api/payments/summary
export const getCashSummary = async () => {
  if (USE_MOCK) {
    await wait(100);
    const db = loadDb();
    const me = assertRole(db, ["ADMIN", "STAFF"]);
    const everything = db.payments.filter(isLive); // cash and card
    const live = everything.filter((p) => p.method !== "CARD"); // the cash figures below only count cash
    const cardLive = everything.filter((p) => p.method === "CARD");
    const today = toISO(new Date());
    const mine = live.filter((p) => p.receivedBy === me.id);
    const base = {
      myCollectedToday: sum(mine.filter((p) => dayOf(p) === today)),
      myWithMe: sum(mine.filter((p) => p.handoverId === null)),
    };
    if (me.role !== "ADMIN") return base;

    const pending = db.handovers.filter((h) => h.status === "PENDING");
    const owed = db.bookings
      .filter((b) => b.status !== "CANCELLED")
      .reduce((total, b) => total + Math.max(b.totalPrice - paidFor(db, b.id), 0), 0);
    const people = db.users.filter((u) => u.role !== "USER");
    return {
      ...base,
      today: sum(live.filter((p) => dayOf(p) === today)),
      month: sum(live.filter((p) => dayOf(p).slice(0, 7) === today.slice(0, 7))),
      total: sum(live),
      cardToday: sum(cardLive.filter((p) => dayOf(p) === today)),
      cardTotal: sum(cardLive),
      outstanding: round2(owed),
      withStaff: sum(live.filter((p) => p.handoverId === null)),
      pendingCount: pending.length,
      pendingAmount: round2(pending.reduce((t, h) => t + h.amount, 0)),
      byStaff: people.map((u) => {
        const own = live.filter((p) => p.receivedBy === u.id);
        const withStaff = sum(own.filter((p) => p.handoverId === null));
        return { id: u.id, name: u.name, role: u.role, collected: sum(own), withStaff, handedOver: round2(sum(own) - withStaff) };
      }),
      last7: Array.from({ length: 7 }, (_, i) => {
        const day = addDays(today, i - 6);
        return { day, amount: sum(live.filter((p) => dayOf(p) === day)) };
      }),
    };
  }
  return (await api.get("/payments/summary")).data;
};
