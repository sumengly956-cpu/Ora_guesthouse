// Business rules for the booking part of the database diagram.
// Pure functions on the mock database object: no storage, no permissions here.
//
//   rate plan  -> price of every night        (Rate Plan table)
//   discount   -> valid dates, min nights, advance days, room types, usage limit per guest
//   booking    -> bookings + booking_rooms + discount_usage rows

import { addDays, diffNights, toISO } from "../utils/dates";

export const round2 = (n) => Math.round(n * 100) / 100;

// Statuses that still hold a room.
export const LIVE_STATUSES = ["CONFIRMED", "CHECKED_IN"];

export const stayDates = (from, to) => {
  const out = [];
  for (let d = from; d < to; d = addDays(d, 1)) out.push(d);
  return out;
};

const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v ?? "") && !Number.isNaN(Date.parse(`${v}T00:00:00`));

// Price of one room type for a date range: each night uses the rate plan that covers that night.
export const priceStay = (db, roomTypeId, from, to) => {
  const type = db.roomTypes.find((t) => t.id === roomTypeId);
  const nights = stayDates(from, to);
  const perNight = nights.map((date) => {
    const plan = db.ratePlans.find(
      (p) => p.room_type_id === roomTypeId && p.validFrom <= date && date <= p.validTo
    );
    if (!plan)
      throw new Error(
        `No rate plan covers ${date} for ${type?.name ?? "this room type"}. Add one in Hotel setup > Rate plans.`
      );
    return plan.pricePerNight;
  });
  return {
    nights: nights.length,
    perNight,
    lineTotal: round2(perNight.reduce((a, b) => a + b, 0)),
  };
};

// True when the room is held by a live booking during [from, to).
export const roomBusy = (db, roomId, from, to, ignoreBookingId = null) =>
  db.bookingRooms.some((l) => {
    if (l.room_id !== roomId || !l.active || l.booking_id === ignoreBookingId) return false;
    const b = db.reservations.find((x) => x.id === l.booking_id);
    return b && LIVE_STATUSES.includes(b.status) && l.checkIn < to && l.checkOut > from;
  });

// Rooms of a hotel that can be booked for the dates (optionally one room type only).
export const freeRooms = (db, { hotel_id, room_type_id = null, checkIn, checkOut }) => {
  const today = toISO(new Date());
  return db.hotelRooms.filter(
    (r) =>
      r.hotel_id === hotel_id &&
      (room_type_id === null || r.room_type_id === room_type_id) &&
      r.status !== "MAINTENANCE" &&
      !(r.status === "OCCUPIED" && checkIn <= today) &&
      !roomBusy(db, r.id, checkIn, checkOut)
  );
};

// Checks a discount code against the booking and returns { discount, amount }.
// `lines` = [{ room_type_id, lineTotal }]. Throws a readable message when the code cannot be used.
export const evaluateDiscount = (db, { code, hotel_id, guest_id, checkIn, nights, lines }) => {
  const today = toISO(new Date());
  const wanted = String(code ?? "").trim().toUpperCase();
  const d = db.discounts.find((x) => x.code === wanted);
  if (!d) throw new Error(`The code ${wanted} does not exist.`);
  if (d.hotel_id !== hotel_id) throw new Error(`The code ${wanted} is for another hotel.`);
  if (today < d.validFrom) throw new Error(`The code ${wanted} starts on ${d.validFrom}.`);
  if (today > d.validTo) throw new Error(`The code ${wanted} expired on ${d.validTo}.`);
  if (nights < d.minNight) throw new Error(`The code ${wanted} needs at least ${d.minNight} night(s).`);
  const daysAhead = diffNights(today, checkIn);
  if (daysAhead > d.maxAdvanceDays)
    throw new Error(`The code ${wanted} can only be used up to ${d.maxAdvanceDays} days before check-in.`);

  if (guest_id) {
    const used = db.discountUsage.filter(
      (u) => u.discount_id === d.id && u.guest_id === guest_id && !u.released
    ).length;
    if (used >= d.usageLimitPerGuest)
      throw new Error(`This guest already used ${wanted} ${used} time(s) (limit ${d.usageLimitPerGuest}).`);
  }

  const allowed = db.discountRoomTypes.filter((l) => l.discount_id === d.id).map((l) => l.room_type_id);
  const eligible = round2(
    lines.filter((l) => allowed.includes(l.room_type_id)).reduce((s, l) => s + l.lineTotal, 0)
  );
  if (eligible <= 0) throw new Error(`The code ${wanted} does not apply to the chosen room types.`);

  let amount =
    d.discountType === "PERCENTAGE"
      ? (eligible * d.discountValue) / 100
      : Math.min(d.discountValue, eligible);
  if (d.discountType === "PERCENTAGE" && d.maxDiscountAmount != null)
    amount = Math.min(amount, d.maxDiscountAmount);
  return { discount: d, amount: round2(amount) };
};

// Validates a booking request and works out every price. Does not change the database.
// input: { hotel_id, guest_id?, checkIn, checkOut, adults, children, lines:[{room_type_id, room_id?}], discountCode? }
// requireRooms: true when saving (every line needs a real room).
// seed: true is only for sample data (allows stays that already started in rooms already marked OCCUPIED).
export const computeQuote = (db, input, { requireRooms = false, seed = false } = {}) => {
  const today = toISO(new Date());
  const hotel = db.hotels.find((h) => h.id === input.hotel_id);
  if (!hotel) throw new Error("Choose a hotel.");
  if (!isDate(input.checkIn)) throw new Error("Choose a check-in date.");
  if (!isDate(input.checkOut)) throw new Error("Choose a check-out date.");
  if (input.checkOut <= input.checkIn) throw new Error("Check-out must be after check-in.");
  if (!seed && input.checkIn < today) throw new Error("Check-in cannot be in the past.");

  const adults = Number(input.adults);
  const children = Number(input.children ?? 0);
  if (!Number.isInteger(adults) || adults < 1) throw new Error("At least 1 adult is needed.");
  if (!Number.isInteger(children) || children < 0) throw new Error("Children must be 0 or more.");
  if (!input.lines?.length) throw new Error("Add at least one room.");

  const seen = new Set();
  const lines = input.lines.map((l, i) => {
    const type = db.roomTypes.find((t) => t.id === l.room_type_id);
    if (!type) throw new Error(`Room ${i + 1}: choose a room type.`);
    let room = null;
    if (l.room_id) {
      room = db.hotelRooms.find((r) => r.id === l.room_id);
      if (!room || room.hotel_id !== hotel.id || room.room_type_id !== type.id)
        throw new Error(`Room ${i + 1}: this room does not belong to ${hotel.name} / ${type.name}.`);
      if (seen.has(room.id)) throw new Error(`Room ${room.roomNo} is picked twice.`);
      seen.add(room.id);
      if (!seed && !freeRooms(db, { hotel_id: hotel.id, room_type_id: type.id, checkIn: input.checkIn, checkOut: input.checkOut })
        .some((r) => r.id === room.id))
        throw new Error(`Room ${room.roomNo} is not available for these dates.`);
    } else if (requireRooms) {
      throw new Error(`Room ${i + 1}: choose a room number.`);
    }
    const price = priceStay(db, type.id, input.checkIn, input.checkOut);
    return {
      room_id: room?.id ?? null,
      room_type_id: type.id,
      capacity: type.capacity,
      nights: price.nights,
      perNight: price.perNight,
      lineTotal: price.lineTotal,
    };
  });

  const capacity = lines.reduce((s, l) => s + l.capacity, 0);
  if (adults + children > capacity)
    throw new Error(`${adults + children} guests do not fit: the chosen rooms hold ${capacity}.`);

  const subtotal = round2(lines.reduce((s, l) => s + l.lineTotal, 0));
  let discount = null;
  let discountAmount = 0;
  if (String(input.discountCode ?? "").trim()) {
    const r = evaluateDiscount(db, {
      code: input.discountCode,
      hotel_id: hotel.id,
      guest_id: input.guest_id ?? null,
      checkIn: input.checkIn,
      nights: lines[0].nights,
      lines,
    });
    discount = r.discount;
    discountAmount = r.amount;
  }

  return {
    nights: lines[0].nights,
    lines,
    subtotal,
    discount_id: discount?.id ?? null,
    discountCode: discount?.code ?? "",
    discountAmount,
    total: round2(subtotal - discountAmount),
  };
};

// Writes the booking, its rooms and the discount usage. `quote` comes from computeQuote.
export const commitReservation = (db, input, quote, { status, userId = null, source = "WALK_IN", bumpUsed = true }) => {
  const id = db.nextReservationId++;
  const stamp = input.checkIn.replaceAll("-", "");
  const booking = {
    id,
    bookingCode: `BK-${stamp}-${String(id).padStart(4, "0")}`,
    guest_id: input.guest_id,
    hotel_id: input.hotel_id,
    checkIn: input.checkIn,
    checkOut: input.checkOut,
    adults: Number(input.adults),
    children: Number(input.children ?? 0),
    status,
    source,
    subtotal: quote.subtotal,
    discountAmount: quote.discountAmount,
    total: quote.total,
    discount_id: quote.discount_id,
    discountCode: quote.discountCode,
    notes: String(input.notes ?? "").trim(),
    cancelReason: "",
    cancelledAt: null,
    checkedInAt: null,
    checkedOutAt: null,
    created_by_user_id: userId,
  };
  db.reservations.push(booking);

  quote.lines.forEach((l, i) => {
    db.bookingRooms.push({
      id: db.nextBookingRoomId++,
      booking_id: id,
      room_id: l.room_id,
      room_type_id: l.room_type_id,
      // Guests are split over the rooms; the first room takes the remainder.
      adults: Math.floor(booking.adults / quote.lines.length) + (i === 0 ? booking.adults % quote.lines.length : 0),
      children: Math.floor(booking.children / quote.lines.length) + (i === 0 ? booking.children % quote.lines.length : 0),
      checkIn: booking.checkIn,
      checkOut: booking.checkOut,
      nights: l.nights,
      lineTotal: l.lineTotal,
      active: true,
    });
  });

  if (quote.discount_id) {
    db.discountUsage.push({
      id: db.nextUsageId++,
      discount_id: quote.discount_id,
      booking_id: id,
      guest_id: booking.guest_id,
      amount: quote.discountAmount,
      released: false,
    });
    if (bumpUsed) {
      const d = db.discounts.find((x) => x.id === quote.discount_id);
      if (d) d.usedCount += 1;
    }
  }
  return booking;
};
