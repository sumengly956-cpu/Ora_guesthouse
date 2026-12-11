export const toISO = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
};
const parse = (iso) => new Date(`${iso}T00:00:00`);
export const addDays = (iso, n) => {
    const d = parse(iso);
    d.setDate(d.getDate() + n);
    return toISO(d);
};
export const diffNights = (from, to) => Math.round((parse(to).getTime() - parse(from).getTime()) / 86400000);
export const formatDate = (iso) => parse(iso).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
});

export const formatDateTime = (isoTime) =>
  new Date(isoTime).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export const weekdayShort = (iso) => parse(iso).toLocaleDateString("en-GB", { weekday: "short" });

// "5 Oct 2026"
export const formatDateLong = (iso) =>
  parse(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

// "ACTIVE" | "UPCOMING" | "EXPIRED" for a valid-from / valid-to range (both days included)
export const rangeStatus = (from, to, today = toISO(new Date())) =>
  today < from ? "UPCOMING" : today > to ? "EXPIRED" : "ACTIVE";
