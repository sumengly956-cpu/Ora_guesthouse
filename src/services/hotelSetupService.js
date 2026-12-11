// Hotel setup: hotels, room types, rooms, rate plans, discounts and
// discount <-> room type links, following the database diagram.
//
// Every page talks to this file only. With USE_MOCK = true the data lives in the
// browser (see mockDb.js). To use a real backend, set USE_MOCK = false: each function
// already has its REST call next to the mock code. The checks below (required fields,
// unique values, "cannot delete while in use") must also be done on the server.

import api from "./api";
import { USE_MOCK } from "../config";
import { assertRole, loadDb, logAction, saveDb, wait } from "./mockDb";
import {
  BED_TYPES,
  DISCOUNT_TYPES,
  ROOM_STATUSES,
} from "../data/setupEnums";

// ---------------------------------------------------------------- helpers

const fail = (message) => {
  throw new Error(message);
};

const text = (v) => String(v ?? "").trim();

const toInt = (v) => {
  const s = text(v);
  return s !== "" && /^-?\d+$/.test(s) ? Number(s) : NaN;
};

const toNum = (v) => {
  const s = text(v);
  return s !== "" && Number.isFinite(Number(s)) ? Number(s) : NaN;
};

const round2 = (n) => Math.round(n * 100) / 100;

const isDate = (v) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00`));

const isTime = (v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

const oneOf = (list, value) => list.some((o) => o.value === value);

const requireDates = (from, to) => {
  if (!isDate(from)) fail("Choose a valid 'valid from' date.");
  if (!isDate(to)) fail("Choose a valid 'valid to' date.");
  if (to < from) fail("'Valid to' cannot be before 'valid from'.");
};

// Runs `work` on the mock database as an admin and saves when `write` is true.
const withDb = async (work, { write = false } = {}) => {
  await wait();
  const db = loadDb();
  assertRole(db, ["ADMIN"]);
  const result = work(db);
  if (write) saveDb(db);
  return result;
};

const nameOf = (list, id, fallback = "record") =>
  list.find((x) => x.id === id)?.name ?? fallback;

const listNames = (items, pick) => {
  const names = items.slice(0, 3).map(pick);
  const extra = items.length - names.length;
  return names.join(", ") + (extra > 0 ? ` and ${extra} more` : "");
};

// ---------------------------------------------------------------- hotels

// GET /api/hotels
export const getHotels = async () => {
  if (USE_MOCK) return withDb((db) => db.hotels);
  return (await api.get("/hotels")).data;
};

const checkHotel = (db, data, id) => {
  const name = text(data.name);
  if (!name) fail("Enter the hotel name.");
  if (!text(data.address)) fail("Enter the address.");
  if (!text(data.city)) fail("Enter the city.");
  if (!text(data.phone)) fail("Enter the phone number.");
  if (!isTime(text(data.checkInTime))) fail("Choose a check-in time.");
  if (!isTime(text(data.checkOutTime))) fail("Choose a check-out time.");
  if (db.hotels.some((h) => h.id !== id && h.name.toLowerCase() === name.toLowerCase()))
    fail("Another hotel already has this name.");
  return {
    name,
    address: text(data.address),
    city: text(data.city),
    phone: text(data.phone),
    checkInTime: text(data.checkInTime),
    checkOutTime: text(data.checkOutTime),
  };
};

// POST /api/hotels
export const createHotel = async (data) => {
  if (!USE_MOCK) return (await api.post("/hotels", data)).data;
  return withDb(
    (db) => {
      const hotel = { id: db.nextHotelId++, ...checkHotel(db, data, null) };
      db.hotels.push(hotel);
      logAction(db, `Created hotel ${hotel.name}`);
      return hotel;
    },
    { write: true }
  );
};

// PUT /api/hotels/{id}
export const updateHotel = async (id, data) => {
  if (!USE_MOCK) return (await api.put(`/hotels/${id}`, data)).data;
  return withDb(
    (db) => {
      const current = db.hotels.find((h) => h.id === id);
      if (!current) fail("This hotel no longer exists.");
      Object.assign(current, checkHotel(db, data, id));
      logAction(db, `Updated hotel ${current.name}`);
      return current;
    },
    { write: true }
  );
};

// DELETE /api/hotels/{id}
export const deleteHotel = async (id) => {
  if (!USE_MOCK) return void (await api.delete(`/hotels/${id}`));
  return withDb(
    (db) => {
      const hotel = db.hotels.find((h) => h.id === id);
      if (!hotel) fail("This hotel no longer exists.");
      const rooms = db.hotelRooms.filter((r) => r.hotel_id === id);
      if (rooms.length)
        fail(`Cannot delete ${hotel.name}: it still has ${rooms.length} room(s). Delete or move the rooms first.`);
      const discounts = db.discounts.filter((d) => d.hotel_id === id);
      if (discounts.length)
        fail(`Cannot delete ${hotel.name}: it is used by discount ${listNames(discounts, (d) => d.code)}.`);
      db.hotels = db.hotels.filter((h) => h.id !== id);
      logAction(db, `Deleted hotel ${hotel.name}`);
    },
    { write: true }
  );
};

// ------------------------------------------------------------ room types

// GET /api/room-types
export const getRoomTypes = async () => {
  if (USE_MOCK) return withDb((db) => db.roomTypes);
  return (await api.get("/room-types")).data;
};

const checkRoomType = (db, data, id) => {
  const name = text(data.name);
  if (!name) fail("Enter the room type name.");
  const capacity = toInt(data.capacity);
  if (!(capacity >= 1)) fail("Capacity must be a whole number of 1 or more.");
  if (!oneOf(BED_TYPES, data.bedType)) fail("Choose a bed type.");
  if (db.roomTypes.some((t) => t.id !== id && t.name.toLowerCase() === name.toLowerCase()))
    fail("Another room type already has this name.");
  return {
    name,
    description: text(data.description),
    capacity,
    bedType: data.bedType,
    // Stored as one text column, as in the diagram: "Wi-Fi, Air conditioning"
    amenities: text(data.amenities)
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean)
      .join(", "),
  };
};

// POST /api/room-types
export const createRoomType = async (data) => {
  if (!USE_MOCK) return (await api.post("/room-types", data)).data;
  return withDb(
    (db) => {
      const type = { id: db.nextRoomTypeId++, ...checkRoomType(db, data, null) };
      db.roomTypes.push(type);
      logAction(db, `Created room type ${type.name}`);
      return type;
    },
    { write: true }
  );
};

// PUT /api/room-types/{id}
export const updateRoomType = async (id, data) => {
  if (!USE_MOCK) return (await api.put(`/room-types/${id}`, data)).data;
  return withDb(
    (db) => {
      const current = db.roomTypes.find((t) => t.id === id);
      if (!current) fail("This room type no longer exists.");
      Object.assign(current, checkRoomType(db, data, id));
      logAction(db, `Updated room type ${current.name}`);
      return current;
    },
    { write: true }
  );
};

// DELETE /api/room-types/{id}
export const deleteRoomType = async (id) => {
  if (!USE_MOCK) return void (await api.delete(`/room-types/${id}`));
  return withDb(
    (db) => {
      const type = db.roomTypes.find((t) => t.id === id);
      if (!type) fail("This room type no longer exists.");
      const rooms = db.hotelRooms.filter((r) => r.room_type_id === id);
      if (rooms.length)
        fail(`Cannot delete ${type.name}: ${rooms.length} room(s) use it (${listNames(rooms, (r) => r.roomNo)}).`);
      const plans = db.ratePlans.filter((p) => p.room_type_id === id);
      if (plans.length)
        fail(`Cannot delete ${type.name}: it has ${plans.length} rate plan(s). Delete them first.`);
      const links = db.discountRoomTypes.filter((l) => l.room_type_id === id);
      if (links.length) {
        const codes = links.map((l) => db.discounts.find((d) => d.id === l.discount_id)?.code ?? "?");
        fail(`Cannot delete ${type.name}: it is assigned to discount ${listNames(codes, (c) => c)}. Remove it there first.`);
      }
      db.roomTypes = db.roomTypes.filter((t) => t.id !== id);
      logAction(db, `Deleted room type ${type.name}`);
    },
    { write: true }
  );
};

// ----------------------------------------------------------------- rooms
// These are the physical rooms of the diagram's "Room" table.

// GET /api/hotel-rooms
export const getHotelRooms = async () => {
  if (USE_MOCK) return withDb((db) => db.hotelRooms);
  return (await api.get("/hotel-rooms")).data;
};

const checkHotelRoom = (db, data, id) => {
  const hotel_id = toInt(data.hotel_id);
  const room_type_id = toInt(data.room_type_id);
  if (!db.hotels.some((h) => h.id === hotel_id)) fail("Choose a hotel.");
  if (!db.roomTypes.some((t) => t.id === room_type_id)) fail("Choose a room type.");
  const roomNo = text(data.roomNo);
  if (!roomNo) fail("Enter the room number.");
  const floor = toInt(data.floor);
  if (!(floor >= 0)) fail("Floor must be a whole number (0 for the ground floor).");
  if (!oneOf(ROOM_STATUSES, data.status)) fail("Choose a room status.");
  if (db.hotelRooms.some((r) => r.id !== id && r.hotel_id === hotel_id && r.roomNo.toLowerCase() === roomNo.toLowerCase()))
    fail(`Room ${roomNo} already exists in ${nameOf(db.hotels, hotel_id)}.`);
  return { hotel_id, room_type_id, roomNo, floor, status: data.status };
};

// POST /api/hotel-rooms
export const createHotelRoom = async (data) => {
  if (!USE_MOCK) return (await api.post("/hotel-rooms", data)).data;
  return withDb(
    (db) => {
      const room = { id: db.nextHotelRoomId++, ...checkHotelRoom(db, data, null) };
      db.hotelRooms.push(room);
      logAction(db, `Created room ${room.roomNo}`);
      return room;
    },
    { write: true }
  );
};

// PUT /api/hotel-rooms/{id}
export const updateHotelRoom = async (id, data) => {
  if (!USE_MOCK) return (await api.put(`/hotel-rooms/${id}`, data)).data;
  return withDb(
    (db) => {
      const current = db.hotelRooms.find((r) => r.id === id);
      if (!current) fail("This room no longer exists.");
      Object.assign(current, checkHotelRoom(db, data, id));
      logAction(db, `Updated room ${current.roomNo}`);
      return current;
    },
    { write: true }
  );
};

// DELETE /api/hotel-rooms/{id}
export const deleteHotelRoom = async (id) => {
  if (!USE_MOCK) return void (await api.delete(`/hotel-rooms/${id}`));
  return withDb(
    (db) => {
      const room = db.hotelRooms.find((r) => r.id === id);
      if (!room) fail("This room no longer exists.");
      if (room.status === "OCCUPIED")
        fail(`Cannot delete room ${room.roomNo} while it is occupied.`);
      db.hotelRooms = db.hotelRooms.filter((r) => r.id !== id);
      logAction(db, `Deleted room ${room.roomNo}`);
    },
    { write: true }
  );
};

// ------------------------------------------------------------ rate plans

// GET /api/rate-plans
export const getRatePlans = async () => {
  if (USE_MOCK) return withDb((db) => db.ratePlans);
  return (await api.get("/rate-plans")).data;
};

const checkRatePlan = (db, data, id) => {
  const room_type_id = toInt(data.room_type_id);
  if (!db.roomTypes.some((t) => t.id === room_type_id)) fail("Choose a room type.");
  const validFrom = text(data.validFrom);
  const validTo = text(data.validTo);
  requireDates(validFrom, validTo);
  const price = toNum(data.pricePerNight);
  if (!(price > 0)) fail("Price per night must be above 0.");
  const clash = db.ratePlans.find(
    (p) =>
      p.id !== id &&
      p.room_type_id === room_type_id &&
      p.validFrom <= validTo &&
      p.validTo >= validFrom
  );
  if (clash)
    fail(`These dates overlap another ${nameOf(db.roomTypes, room_type_id)} rate plan (${clash.validFrom} to ${clash.validTo}).`);
  return { room_type_id, validFrom, validTo, pricePerNight: round2(price) };
};

// POST /api/rate-plans
export const createRatePlan = async (data) => {
  if (!USE_MOCK) return (await api.post("/rate-plans", data)).data;
  return withDb(
    (db) => {
      const plan = { id: db.nextRatePlanId++, ...checkRatePlan(db, data, null) };
      db.ratePlans.push(plan);
      logAction(db, `Created rate plan for ${nameOf(db.roomTypes, plan.room_type_id)}`);
      return plan;
    },
    { write: true }
  );
};

// PUT /api/rate-plans/{id}
export const updateRatePlan = async (id, data) => {
  if (!USE_MOCK) return (await api.put(`/rate-plans/${id}`, data)).data;
  return withDb(
    (db) => {
      const current = db.ratePlans.find((p) => p.id === id);
      if (!current) fail("This rate plan no longer exists.");
      Object.assign(current, checkRatePlan(db, data, id));
      logAction(db, `Updated rate plan for ${nameOf(db.roomTypes, current.room_type_id)}`);
      return current;
    },
    { write: true }
  );
};

// DELETE /api/rate-plans/{id}
export const deleteRatePlan = async (id) => {
  if (!USE_MOCK) return void (await api.delete(`/rate-plans/${id}`));
  return withDb(
    (db) => {
      const plan = db.ratePlans.find((p) => p.id === id);
      if (!plan) fail("This rate plan no longer exists.");
      db.ratePlans = db.ratePlans.filter((p) => p.id !== id);
      logAction(db, `Deleted rate plan for ${nameOf(db.roomTypes, plan.room_type_id)}`);
    },
    { write: true }
  );
};

// ------------------------------------------------------------- discounts

// GET /api/discounts
export const getDiscounts = async () => {
  if (USE_MOCK) return withDb((db) => db.discounts);
  return (await api.get("/discounts")).data;
};

const checkDiscount = (db, data, id) => {
  const name = text(data.name);
  if (!name) fail("Enter the discount name.");
  const code = text(data.code).toUpperCase();
  if (!code) fail("Enter the discount code.");
  if (!/^[A-Z0-9_-]+$/.test(code))
    fail("The code can only use letters, numbers, dash and underscore.");
  if (db.discounts.some((d) => d.id !== id && d.code === code))
    fail(`The code ${code} is already used by another discount.`);

  if (!oneOf(DISCOUNT_TYPES, data.discountType)) fail("Choose a discount type.");
  const value = toNum(data.discountValue);
  if (!(value > 0)) fail("Discount value must be above 0.");
  if (data.discountType === "PERCENTAGE" && value > 100)
    fail("A percentage discount cannot be more than 100.");

  // The cap only makes sense for percentage discounts.
  let maxDiscountAmount = null;
  if (data.discountType === "PERCENTAGE" && text(data.maxDiscountAmount) !== "") {
    const cap = toNum(data.maxDiscountAmount);
    if (!(cap > 0)) fail("Maximum discount amount must be above 0, or leave it empty.");
    maxDiscountAmount = round2(cap);
  }

  const validFrom = text(data.validFrom);
  const validTo = text(data.validTo);
  requireDates(validFrom, validTo);

  const minNight = toInt(data.minNight);
  if (!(minNight >= 1)) fail("Minimum nights must be a whole number of 1 or more.");
  const maxAdvanceDays = toInt(data.maxAdvanceDays);
  if (!(maxAdvanceDays >= 0)) fail("Maximum advance days must be a whole number of 0 or more.");
  const usageLimitPerGuest = toInt(data.usageLimitPerGuest);
  if (!(usageLimitPerGuest >= 1)) fail("Usage limit per guest must be a whole number of 1 or more.");

  const hotel_id = toInt(data.hotel_id);
  if (!db.hotels.some((h) => h.id === hotel_id)) fail("Choose a hotel.");

  return {
    name,
    description: text(data.description),
    code,
    discountType: data.discountType,
    discountValue: round2(value),
    maxDiscountAmount,
    validFrom,
    validTo,
    minNight,
    maxAdvanceDays,
    usageLimitPerGuest,
    hotel_id,
  };
};

// POST /api/discounts   (usedCount always starts at 0)
export const createDiscount = async (data) => {
  if (!USE_MOCK) return (await api.post("/discounts", data)).data;
  return withDb(
    (db) => {
      const discount = {
        id: db.nextDiscountId++,
        ...checkDiscount(db, data, null),
        usedCount: 0,
      };
      db.discounts.push(discount);
      logAction(db, `Created discount ${discount.code}`);
      return discount;
    },
    { write: true }
  );
};

// PUT /api/discounts/{id}   (usedCount is kept, never edited by hand)
export const updateDiscount = async (id, data) => {
  if (!USE_MOCK) return (await api.put(`/discounts/${id}`, data)).data;
  return withDb(
    (db) => {
      const current = db.discounts.find((d) => d.id === id);
      if (!current) fail("This discount no longer exists.");
      Object.assign(current, checkDiscount(db, data, id));
      logAction(db, `Updated discount ${current.code}`);
      return current;
    },
    { write: true }
  );
};

// DELETE /api/discounts/{id}   (its room type links are removed with it)
export const deleteDiscount = async (id) => {
  if (!USE_MOCK) return void (await api.delete(`/discounts/${id}`));
  return withDb(
    (db) => {
      const discount = db.discounts.find((d) => d.id === id);
      if (!discount) fail("This discount no longer exists.");
      if (discount.usedCount > 0)
        fail(`Cannot delete ${discount.code}: it was already used ${discount.usedCount} time(s). Let it expire instead.`);
      db.discounts = db.discounts.filter((d) => d.id !== id);
      db.discountRoomTypes = db.discountRoomTypes.filter((l) => l.discount_id !== id);
      logAction(db, `Deleted discount ${discount.code}`);
    },
    { write: true }
  );
};

// ------------------------------------------------- discount_room_types

// GET /api/discount-room-types   -> [{ discount_id, room_type_id }]
export const getDiscountRoomTypes = async () => {
  if (USE_MOCK) return withDb((db) => db.discountRoomTypes);
  return (await api.get("/discount-room-types")).data;
};

// PUT /api/discounts/{id}/room-types   body: { roomTypeIds: [1, 2] }
// Replaces the full list of room types for one discount.
export const setDiscountRoomTypes = async (discountId, roomTypeIds) => {
  if (!USE_MOCK)
    return (await api.put(`/discounts/${discountId}/room-types`, { roomTypeIds })).data;
  return withDb(
    (db) => {
      const discount = db.discounts.find((d) => d.id === discountId);
      if (!discount) fail("This discount no longer exists.");
      const ids = [...new Set(roomTypeIds.map(Number))];
      const unknown = ids.find((tid) => !db.roomTypes.some((t) => t.id === tid));
      if (unknown !== undefined) fail("One of the selected room types no longer exists.");
      db.discountRoomTypes = [
        ...db.discountRoomTypes.filter((l) => l.discount_id !== discountId),
        ...ids.map((room_type_id) => ({ discount_id: discountId, room_type_id })),
      ];
      logAction(db, `Set ${ids.length} room type(s) for discount ${discount.code}`);
      return db.discountRoomTypes.filter((l) => l.discount_id === discountId);
    },
    { write: true }
  );
};
