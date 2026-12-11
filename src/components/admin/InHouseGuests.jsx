import { useEffect, useState } from "react";
import { getAllBookings } from "../../services/bookingService";
import { addDays, diffNights, formatDate, toISO } from "../../utils/dates";
import { errorMessage } from "../../utils/errors";
import { money } from "../../utils/money";
import PaymentBadge from "../PaymentBadge";

const guestCount = (list) => list.reduce((sum, b) => sum + b.adults + (b.children || 0), 0);

const views = [
  { id: "staying", label: "Staying now", hint: "Checked in to a room", test: (b) => b.stayStatus === "CHECKED_IN" },
  { id: "arriving", label: "Arriving today", hint: "Check in today", test: (b, today) => b.stayStatus !== "CHECKED_IN" && b.stayStatus !== "CHECKED_OUT" && b.checkIn === today },
  { id: "leaving", label: "Leaving today", hint: "Check out today", test: (b, today) => b.stayStatus === "CHECKED_IN" && b.checkOut === today },
  { id: "soon", label: "Coming up", hint: "Next 7 days", test: (b, today) => b.stayStatus !== "CHECKED_IN" && b.stayStatus !== "CHECKED_OUT" && b.checkIn > today && b.checkIn <= addDays(today, 7) },
];

export default function InHouseGuests() {
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState("");
  const [view, setView] = useState("staying");
  const today = toISO(new Date());

  useEffect(() => {
    let cancelled = false;
    getAllBookings()
      .then((data) => { if (!cancelled) setBookings(data); })
      .catch((e) => { if (!cancelled) setError(errorMessage(e, "Could not load the guests.")); });
    return () => { cancelled = true; };
  }, []);

  const confirmed = bookings?.filter((b) => b.status === "CONFIRMED") ?? [];
  const pendingToday = bookings?.filter((b) => b.status === "PENDING" && b.checkIn <= today && today < b.checkOut).length ?? 0;
  const lists = Object.fromEntries(views.map((v) => [v.id, confirmed.filter((b) => v.test(b, today))]));
  const current = views.find((v) => v.id === view);
  const shown = [...lists[view]].sort((a, b) => a.checkOut.localeCompare(b.checkOut) || a.roomName.localeCompare(b.roomName));

  const stayText = (b) => {
    const total = diffNights(b.checkIn, b.checkOut);
    if (b.checkOut === today) return "Leaves today";
    if (b.checkIn === today) return `Arrives today · ${total} ${total === 1 ? "night" : "nights"}`;
    if (b.checkIn > today) return `In ${diffNights(today, b.checkIn)} ${diffNights(today, b.checkIn) === 1 ? "day" : "days"} · ${total} ${total === 1 ? "night" : "nights"}`;
    return `Night ${diffNights(b.checkIn, today) + 1} of ${total}`;
  };

  return (
    <div>
      <h2 className="font-display text-xl font-bold text-jungle">Guests in the hotel</h2>
      <p className="mt-1 text-sm text-stone-600">Today is {formatDate(today)}. Only confirmed bookings are shown here.</p>

      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {!bookings && !error && <p className="mt-5 text-stone-600">Loading guests…</p>}

      {bookings && (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4" role="tablist" aria-label="Guest lists">
            {views.map((v) => {
              const list = lists[v.id];
              const active = v.id === view;
              return (
                <button
                  key={v.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setView(v.id)}
                  className={`rounded-2xl p-4 text-left ring-1 ${active ? "bg-jungle text-white ring-jungle" : "bg-white text-stone-800 ring-stone-200 hover:bg-stone-50"}`}
                >
                  <span className={`block text-xs ${active ? "text-white/80" : "text-stone-500"}`}>{v.label}</span>
                  <span className="mt-1 block font-display text-xl font-bold sm:text-2xl">
                    {list.length} {list.length === 1 ? "booking" : "bookings"}
                  </span>
                  <span className={`block text-xs ${active ? "text-white/80" : "text-stone-500"}`}>
                    {guestCount(list)} {guestCount(list) === 1 ? "guest" : "guests"} · {v.hint}
                  </span>
                </button>
              );
            })}
          </div>

          {pendingToday > 0 && (
            <p role="status" className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              {pendingToday} pending {pendingToday === 1 ? "booking is" : "bookings are"} for tonight but not confirmed yet, so not shown as staying. Confirm {pendingToday === 1 ? "it" : "them"} in the Bookings tab.
            </p>
          )}

          <div className="mt-5 space-y-3 md:hidden">
            {shown.map((b) => (
              <div key={b.id} className="space-y-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-stone-900">{b.roomName}</p>
                    <p className="text-sm font-medium text-stone-700">{b.guestName}</p>
                    <p className="text-xs text-stone-500">{b.guestPhone || b.guestEmail || "No contact"}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <PaymentBadge status={b.paymentStatus} />
                    {b.balance > 0 && <p className="mt-1 text-xs font-medium text-amber-800">Owes {money(b.balance)}</p>}
                  </div>
                </div>

                <div className="rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-700">
                  <p>{formatDate(b.checkIn)} to {formatDate(b.checkOut)}</p>
                  <p className="mt-0.5 text-stone-500">
                    {stayText(b)} · {b.adults} {b.adults === 1 ? "adult" : "adults"}
                    {b.children > 0 && `, ${b.children} ${b.children === 1 ? "child" : "children"}`}
                  </p>
                </div>
              </div>
            ))}
            {shown.length === 0 && (
              <div className="rounded-xl border border-stone-200 bg-white px-4 py-6 text-center text-sm text-stone-500">
                No guests in this list.
              </div>
            )}
          </div>

          <div className="mt-5 hidden overflow-x-auto rounded-2xl bg-white ring-1 ring-stone-200 md:block">
            <table className="w-full min-w-[52rem] text-left text-sm" aria-label={current.label}>
              <thead className="border-b border-stone-200 text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Guest</th>
                  <th className="px-4 py-3 font-medium">Room</th>
                  <th className="px-4 py-3 font-medium">Stay</th>
                  <th className="px-4 py-3 font-medium">People</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {shown.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-stone-800">{b.guestName}</p>
                      <p className="text-xs text-stone-500">{b.guestEmail}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-stone-800">{b.roomName}</td>
                    <td className="px-4 py-3 text-stone-600">
                      {formatDate(b.checkIn)} to {formatDate(b.checkOut)}
                      <span className="block text-xs text-stone-500">{stayText(b)}</span>
                    </td>
                    <td className="px-4 py-3 text-stone-600">
                      {b.adults} {b.adults === 1 ? "adult" : "adults"}
                      {b.children > 0 && `, ${b.children} ${b.children === 1 ? "child" : "children"}`}
                    </td>
                    <td className="px-4 py-3 text-stone-600">{b.guestPhone || "Not given"}</td>
                    <td className="px-4 py-3">
                      <PaymentBadge status={b.paymentStatus} />
                      {b.balance > 0 && <p className="mt-1 text-xs font-medium text-amber-800">Owes {money(b.balance)}</p>}
                    </td>
                  </tr>
                ))}
                {shown.length === 0 && (
                  <tr><td colSpan={6} className="px-4 py-6 text-center text-stone-500">No guests in this list.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}