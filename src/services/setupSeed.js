// Sample data for the hotel-setup tables from the database diagram:
//   hotels, roomTypes, hotelRooms (the diagram's "Room"), ratePlans,
//   discounts, discountRoomTypes (the diagram's "Discount_room_types").
//
// NOTE: "hotelRooms" are the physical rooms (room number, floor, status).
// The older "rooms" list in the mock DB is what guests book online and is NOT changed.

import { addDays, toISO } from "../utils/dates";

const SETUP_KEYS = [
  "hotels",
  "roomTypes",
  "hotelRooms",
  "ratePlans",
  "discounts",
  "discountRoomTypes",
];

const seedSetup = () => {
  const today = toISO(new Date());

  const hotels = [
    {
      id: 1,
      name: "Ora Guesthouse",
      address: "Krong Siem Reap, Siem Reap",
      city: "Siem Reap",
      phone: "+855 00 000 000",
      checkInTime: "14:00",
      checkOutTime: "12:00",
    },
  ];

  const roomTypes = [
    { id: 1, name: "Single", description: "Quiet single room facing the garden.", capacity: 1, bedType: "SINGLE", amenities: "Air conditioning, Wi-Fi, Writing desk" },
    { id: 2, name: "Double", description: "Bright double room with a private shower.", capacity: 2, bedType: "DOUBLE", amenities: "Air conditioning, Wi-Fi, Flat-screen TV, Tea and coffee" },
    { id: 3, name: "Twin", description: "Two single beds, ideal for friends.", capacity: 2, bedType: "TWIN", amenities: "Air conditioning, Wi-Fi, Flat-screen TV" },
    { id: 4, name: "Deluxe", description: "Larger room with a private balcony over the pool.", capacity: 3, bedType: "QUEEN", amenities: "Air conditioning, Wi-Fi, Balcony, Flat-screen TV, Tea and coffee" },
    { id: 5, name: "Family", description: "Two beds and a sitting area for a family of four.", capacity: 4, bedType: "DOUBLE", amenities: "Air conditioning, Wi-Fi, Sitting area, Flat-screen TV" },
    { id: 6, name: "Suite", description: "Our best room, opening straight onto the pool.", capacity: 4, bedType: "KING", amenities: "Air conditioning, Wi-Fi, Pool access, Living area, Hairdryer" },
  ];

  const room = (id, roomNo, floor, room_type_id, status = "AVAILABLE") => ({
    id, hotel_id: 1, room_type_id, roomNo, floor, status,
  });

  const hotelRooms = [
    room(1, "101", 1, 1),
    room(2, "102", 1, 2),
    room(3, "103", 1, 2, "OCCUPIED"),
    room(4, "104", 1, 3),
    room(5, "105", 1, 3, "CLEANING"),
    room(6, "201", 2, 4),
    room(7, "202", 2, 4, "OCCUPIED"),
    room(8, "203", 2, 5),
    room(9, "204", 2, 5, "MAINTENANCE"),
    room(10, "205", 2, 6),
  ];

  // Two back-to-back rate plans for every room type: standard season, then peak season.
  const basePrice = { 1: 18, 2: 25, 3: 28, 4: 35, 5: 48, 6: 60 };
  const ratePlans = [];
  roomTypes.forEach((rt) => {
    ratePlans.push({
      id: ratePlans.length + 1,
      room_type_id: rt.id,
      validFrom: addDays(today, -30),
      validTo: addDays(today, 89),
      pricePerNight: basePrice[rt.id],
    });
    ratePlans.push({
      id: ratePlans.length + 1,
      room_type_id: rt.id,
      validFrom: addDays(today, 90),
      validTo: addDays(today, 365),
      pricePerNight: Math.round(basePrice[rt.id] * 1.2 * 100) / 100,
    });
  });

  const discounts = [
    {
      id: 1,
      name: "Welcome offer",
      description: "10% off for first-time guests.",
      code: "WELCOME10",
      discountType: "PERCENTAGE",
      discountValue: 10,
      maxDiscountAmount: 15,
      validFrom: addDays(today, -30),
      validTo: addDays(today, 180),
      minNight: 2,
      maxAdvanceDays: 120,
      usageLimitPerGuest: 1,
      usedCount: 3,
      hotel_id: 1,
    },
    {
      id: 2,
      name: "Long stay",
      description: "15% off when you stay five nights or more.",
      code: "LONGSTAY15",
      discountType: "PERCENTAGE",
      discountValue: 15,
      maxDiscountAmount: 40,
      validFrom: addDays(today, 0),
      validTo: addDays(today, 270),
      minNight: 5,
      maxAdvanceDays: 180,
      usageLimitPerGuest: 2,
      usedCount: 0,
      hotel_id: 1,
    },
    {
      id: 3,
      name: "Weekday saver",
      description: "$5 off per booking on the smaller rooms.",
      code: "SAVE5",
      discountType: "FIXED_AMOUNT",
      discountValue: 5,
      maxDiscountAmount: null,
      validFrom: addDays(today, -90),
      validTo: addDays(today, -10),
      minNight: 1,
      maxAdvanceDays: 60,
      usageLimitPerGuest: 3,
      usedCount: 12,
      hotel_id: 1,
    },
  ];

  const link = (discount_id, room_type_id) => ({ discount_id, room_type_id });
  const discountRoomTypes = [
    ...[1, 2, 3, 4, 5, 6].map((t) => link(1, t)),
    ...[4, 5, 6].map((t) => link(2, t)),
    ...[1, 2, 3].map((t) => link(3, t)),
  ];

  return {
    hotels,
    roomTypes,
    hotelRooms,
    ratePlans,
    discounts,
    discountRoomTypes,
    nextHotelId: 2,
    nextRoomTypeId: 7,
    nextHotelRoomId: 11,
    nextRatePlanId: ratePlans.length + 1,
    nextDiscountId: 4,
  };
};

// Adds the setup tables to a database object that does not have them yet.
// Safe to call on every load: tables that already exist are never touched.
export const ensureSetup = (db) => {
  if (SETUP_KEYS.every((k) => Array.isArray(db[k]))) return db;
  const fresh = seedSetup();
  Object.entries(fresh).forEach(([key, value]) => {
    db[key] ??= value;
  });
  return db;
};
