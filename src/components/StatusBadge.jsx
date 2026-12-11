// Colours for every status the app shows.
// Room statuses match the Java enum RoomStatus; booking statuses are used on the bookings pages.
const styles = {
  // RoomStatus
  AVAILABLE: "bg-green-100 text-green-800",
  RESERVED: "bg-violet-100 text-violet-800",
  NOT_ARRIVED: "bg-stone-100 text-stone-700",
  CHECKED_IN: "bg-blue-100 text-blue-800",
  CHECKED_OUT: "bg-stone-200 text-stone-600",
  IN_PROGRESS: "bg-sky-100 text-sky-800",
  COMPLETED: "bg-green-100 text-green-800",
  OCCUPIED: "bg-blue-100 text-blue-800",
  CLEANING: "bg-sky-100 text-sky-800",
  MAINTENANCE: "bg-orange-100 text-orange-800",
  OUT_OF_SERVICE: "bg-red-100 text-red-800",
  // Booking status
  PENDING: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-green-100 text-green-800",
  CANCELLED: "bg-stone-200 text-stone-600",
  // Valid-from / valid-to ranges (rate plans, discounts)
  ACTIVE: "bg-green-100 text-green-800",
  UPCOMING: "bg-amber-100 text-amber-800",
  EXPIRED: "bg-stone-200 text-stone-600",
};

// "OUT_OF_SERVICE" -> "Out of service"
const toLabel = (status) => {
  const text = String(status).replaceAll("_", " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${styles[status] ?? "bg-stone-100 text-stone-700"}`}>
      {toLabel(status)}
    </span>
  );
}
