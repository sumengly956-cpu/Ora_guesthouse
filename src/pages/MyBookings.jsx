import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { cancelBooking, getMyBookings } from "../services/bookingService";
import { diffNights, formatDate } from "../utils/dates";
import { errorMessage } from "../utils/errors";
import { money } from "../utils/money";
import { brandLabel } from "../utils/card";
import { depositLeft } from "../utils/cashPlan";
import StatusBadge from "../components/StatusBadge";
import PaymentBadge from "../components/PaymentBadge";

export default function MyBookings() {
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getMyBookings()
      .then((data) => { if (!cancelled) setBookings(data); })
      .catch(() => { if (!cancelled) setError("We could not load your bookings."); });
    return () => { cancelled = true; };
  }, [version]);

  const cancel = async (b) => {
    const card = b.cardPayment && !b.cardPayment.refunded ? b.cardPayment : null;
    const refundNote = card ? ` Your ${money(card.amount)} card payment will be refunded to ${brandLabel(card.cardBrand)} •••• ${card.cardLast4}.` : "";
    if (!window.confirm(`Cancel this booking?${refundNote}`)) return;
    const id = b.id;
    try {
      await cancelBooking(id);
      setError("");
      setVersion((v) => v + 1);
    } catch (e) {
      setError(errorMessage(e, "The booking could not be cancelled."));
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="font-display text-3xl font-bold text-jungle">My bookings</h1>
      <p className="mt-2 text-sm text-stone-600">You can pay by card when you book, or pay cash at the front desk (staff record each cash payment for you).</p>

      {error && <p role="alert" className="mt-6 rounded-lg bg-red-50 p-4 text-red-800">{error}</p>}
      {!bookings && !error && <p className="mt-6 text-stone-600">Loading your bookings…</p>}
      {bookings && bookings.length === 0 && (
        <p className="mt-6 text-stone-600">
          You have no bookings yet. <Link to="/#rooms" className="font-semibold text-moss underline">Find a room</Link>
        </p>
      )}

      <div className="mt-6 space-y-4">
        {bookings?.map((b) => {
          const nights = diffNights(b.checkIn, b.checkOut);
          const cancelled = b.status === "CANCELLED";
          return (
            <article key={b.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 ring-1 ring-stone-200">
              <div>
                <h2 className="font-display text-lg font-bold text-jungle">{b.roomName}</h2>
                <p className="text-sm text-stone-600">
                  {formatDate(b.checkIn)} to {formatDate(b.checkOut)} · {nights} {nights === 1 ? "night" : "nights"}
                </p>
                <p className="text-sm text-stone-600">
                  {b.adults} {b.adults === 1 ? "adult" : "adults"}
                  {b.children > 0 && `, ${b.children} ${b.children === 1 ? "child" : "children"}`}
                </p>
                {!cancelled && (
                  <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-stone-700">
                    <PaymentBadge status={b.paymentStatus} />
                    Paid {money(b.paidAmount)} of {money(b.totalPrice)}
                    {b.balance > 0 && <strong className="font-semibold">· pay {money(b.balance)} in cash at the desk</strong>}
                  </p>
                )}
                {!cancelled && b.cardPayment && (
                  <p className="text-xs text-stone-500">
                    Paid by {brandLabel(b.cardPayment.cardBrand)} •••• {b.cardPayment.cardLast4} · Receipt {b.cardPayment.receiptNo}
                  </p>
                )}
                {!cancelled && depositLeft(b) > 0 && (
                  <p className="text-sm font-medium text-amber-800">
                    Deposit of {money(depositLeft(b))} is due at the front desk to secure your room.
                  </p>
                )}
                {cancelled && b.cardPayment?.refunded && (
                  <p className="mt-2 text-sm text-stone-600">
                    Refunded {money(b.cardPayment.amount)} to {brandLabel(b.cardPayment.cardBrand)} •••• {b.cardPayment.cardLast4}. It can take 5 to 10 business days to show.
                  </p>
                )}
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="font-display text-xl font-bold text-jungle">{money(b.totalPrice)}</p>
                  <StatusBadge status={b.status} />
                </div>
                {!cancelled && b.cashPaid === 0 && (
                  <button onClick={() => cancel(b)} className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-100">
                    Cancel
                  </button>
                )}
              </div>
              {!cancelled && b.cashPaid > 0 && (
                <p className="w-full text-xs text-stone-500">To cancel a booking that has a cash payment, please contact the guesthouse.</p>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
