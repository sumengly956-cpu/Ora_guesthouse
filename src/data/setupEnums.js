// Allowed values for the enum-like columns in the database diagram.
// If your Java enums use different names, change them here and the whole UI follows.

export const ROOM_STATUSES = [
  { value: "AVAILABLE", label: "Available" },
  { value: "OCCUPIED", label: "Occupied" },
  { value: "CLEANING", label: "Cleaning" },
  { value: "MAINTENANCE", label: "Maintenance" },
];

export const BED_TYPES = [
  { value: "SINGLE", label: "Single" },
  { value: "TWIN", label: "Twin" },
  { value: "DOUBLE", label: "Double" },
  { value: "QUEEN", label: "Queen" },
  { value: "KING", label: "King" },
];

export const DISCOUNT_TYPES = [
  { value: "PERCENTAGE", label: "Percentage (%)" },
  { value: "FIXED_AMOUNT", label: "Fixed amount ($)" },
];

export const labelOf = (list, value) =>
  list.find((o) => o.value === value)?.label ?? value;

// Guests and reservations (guests.id_type, bookings.status, bookings.source)
export const ID_TYPES = [
  { value: "PASSPORT", label: "Passport" },
  { value: "NATIONAL_ID", label: "National ID" },
  { value: "DRIVING_LICENSE", label: "Driving licence" },
  { value: "OTHER", label: "Other" },
];

export const BOOKING_SOURCES = [
  { value: "WALK_IN", label: "Walk-in / front desk" },
  { value: "ONLINE", label: "Online" },
  { value: "PHONE", label: "Phone" },
];

export const BOOKING_STATUSES = [
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "CHECKED_IN", label: "Checked in" },
  { value: "CHECKED_OUT", label: "Checked out" },
  { value: "CANCELLED", label: "Cancelled" },
];
