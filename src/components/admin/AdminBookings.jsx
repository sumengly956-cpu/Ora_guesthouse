import { useEffect, useState } from "react";
import { getAllBookings, updateBookingStatus } from "../../services/bookingService";
import { useAuth } from "../../hooks/useAuth";
import { errorMessage } from "../../utils/errors";
import { formatDate } from "../../utils/dates";
import { money } from "../../utils/money";
import { depositLeft } from "../../utils/cashPlan";
import StatusBadge from "../StatusBadge";
import PaymentBadge from "../PaymentBadge";
import CashPaymentModal from "../payments/CashPaymentModal";
import ReceiptModal from "../payments/ReceiptModal";

const statuses = ["PENDING", "CONFIRMED", "CANCELLED"];
const label = (s) => s.charAt(0) + s.slice(1).toLowerCase();

export default function AdminBookings() {
  const { isAdmin } = useAuth();
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [version, setVersion] = useState(0);
  const [filter, setFilter] = useState("ALL");
  const [cashFor, setCashFor] = useState(null);
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getAllBookings()
      .then((data) => { if (!cancelled) setBookings(data); })
      .catch((e) => { if (!cancelled) setError(errorMessage(e, "Could not load bookings.")); });
    return () => { cancelled = true; };
  }, [version]);

  const change = async (booking, status) => {
    if (status === "CANCELLED" && booking.paidAmount > 0 && isAdmin) {
      const card = booking.paidAmount - booking.cashPaid;
      const parts = [];
      if (card > 0) parts.push(`${money(card)} by card (refunded to the card automatically)`);
      if (booking.cashPaid > 0) parts.push(`${money(booking.cashPaid)} in cash (give it back by hand, then void the payment in the Cash payments tab)`);
      if (!window.confirm(`${booking.guestName} has paid ${parts.join(" and ")}. Cancel the booking anyway?`)) return;
    }
    try {
      await updateBookingStatus(booking.id, status);
      setError("");
      setVersion((v) => v + 1);
    } catch (e) {
      setError(errorMessage(e, "The status could not be changed."));
    }
  };

  const paymentSaved = (payment) => {
    setCashFor(null);
    setReceipt(payment);
    setNotice(`Cash payment of ${money(payment.amount)} saved.`);
    setVersion((v) => v + 1);
  };

  const shown = bookings?.filter((b) => filter === "ALL" || b.status === filter);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold text-jungle">Bookings</h2>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
          aria-label="Filter by status"
        >
          <option value="ALL">All statuses</option>
          {statuses.map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </select>
      </div>

      {notice && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {!bookings && !error && <p className="mt-5 text-stone-600">Loading bookings…</p>}

      {shown && (
        <>
          <div className="mt-5 space-y-3 md:hidden">
            {shown.map((b) => (
              <div key={b.id} className="space-y-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-stone-900">{b.roomName}</p>
                    <p className="text-sm font-medium text-stone-700">{b.guestName}</p>
                    <p className="text-xs text-stone-500">{b.guestEmail}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <PaymentBadge status={b.paymentStatus} />
                    <p className="mt-1 text-xs text-stone-500">{money(b.paidAmount)} / {money(b.totalPrice)}</p>
                    {b.balance > 0 && <p className="text-xs font-medium text-amber-800">Owes {money(b.balance)}</p>}
                  </div>
                </div>

                <div className="rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-700">
                  <span className="font-medium text-stone-500">Stay: </span>
                  {formatDate(b.checkIn)} to {formatDate(b.checkOut)}
                  {b.status !== "CANCELLED" && depositLeft(b) > 0 && (
                    <span className="mt-1 block font-medium text-amber-800">Deposit due: {money(depositLeft(b))}</span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={b.status} />
                    <select
                      value={b.status}
                      onChange={(e) => change(b, e.target.value)}
                      className="rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs"
                      aria-label={`Change status for booking ${b.id}`}
                    >
                      {statuses.map((s) => <option key={s} value={s}>{label(s)}</option>)}
                    </select>
                  </div>
                  {b.balance > 0 && (
                    <button
                      onClick={() => { setNotice(""); setCashFor(b); }}
                      className="rounded-lg bg-saffron px-3 py-1.5 text-xs font-semibold text-jungle hover:brightness-95"
                    >
                      Take cash
                    </button>
                  )}
                </div>
              </div>
            ))}
            {shown.length === 0 && (
              <div className="rounded-xl border border-stone-200 bg-white px-4 py-6 text-center text-sm text-stone-500">
                No bookings to show.
              </div>
            )}
          </div>

          <div className="mt-5 hidden overflow-x-auto rounded-2xl bg-white ring-1 ring-stone-200 md:block">
            <table className="w-full min-w-[60rem] text-left text-sm">
              <thead className="border-b border-stone-200 text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Guest</th>
                  <th className="px-4 py-3 font-medium">Room</th>
                  <th className="px-4 py-3 font-medium">Stay</th>
                  <th className="px-4 py-3 font-medium">Cash payment</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Change</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {shown.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-stone-800">{b.guestName}</p>
                      <p className="text-xs text-stone-500">{b.guestEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-stone-600">{b.roomName}</td>
                    <td className="px-4 py-3 text-stone-600">{formatDate(b.checkIn)} to {formatDate(b.checkOut)}</td>
                    <td className="px-4 py-3">
                      <PaymentBadge status={b.paymentStatus} />
                      <p className="mt-1 text-xs text-stone-500">
                        {money(b.paidAmount)} of {money(b.totalPrice)}
                        {b.balance > 0 && ` · owes ${money(b.balance)}`}
                      </p>
                      {b.cardPayment && !b.cardPayment.refunded && <p className="text-xs text-stone-500">Paid by card online</p>}
                      {b.status !== "CANCELLED" && depositLeft(b) > 0 && (
                        <p className="text-xs font-medium text-amber-800">Deposit due: {money(depositLeft(b))}</p>
                      )}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                    <td className="px-4 py-3">
                      <select
                        value={b.status}
                        onChange={(e) => change(b, e.target.value)}
                        className="rounded-lg border border-stone-300 bg-white px-2 py-1 text-sm"
                        aria-label={`Change status for booking ${b.id}`}
                      >
                        {statuses.map((s) => <option key={s} value={s}>{label(s)}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {b.balance > 0 && (
                        <button
                          onClick={() => { setNotice(""); setCashFor(b); }}
                          className="rounded-lg bg-saffron px-3 py-1.5 text-xs font-semibold text-jungle hover:brightness-95"
                        >
                          Take cash
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {shown.length === 0 && (
                  <tr><td colSpan={7} className="px-4 py-6 text-center text-stone-500">No bookings to show.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {cashFor && <CashPaymentModal booking={cashFor} onClose={() => setCashFor(null)} onSaved={paymentSaved} />}
      {receipt && <ReceiptModal payment={receipt} onClose={() => setReceipt(null)} />}
    </div>
  );
}