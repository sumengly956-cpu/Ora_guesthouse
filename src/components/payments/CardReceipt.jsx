import { formatDate, formatDateTime } from "../../utils/dates";
import { brandLabel } from "../../utils/card";
import { money } from "../../utils/money";

// The "Payment successful" screen the guest sees right after paying by card
export default function CardReceipt({ booking, payment, email, onViewReceipt, onClose }) {
  const rows = [
    ["Room", booking.roomName],
    ["Stay", `${formatDate(booking.checkIn)} to ${formatDate(booking.checkOut)}`],
    ["Paid with", `${brandLabel(payment.cardBrand)} •••• ${payment.cardLast4}`],
    ["Date", formatDateTime(payment.time)],
    ["Transaction ID", payment.transactionId],
    ["Receipt no.", payment.receiptNo],
  ];
  return (
    <div>
      <div className="text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-700">
          <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7" /></svg>
        </span>
        <h3 className="mt-3 font-display text-xl font-bold text-jungle">Payment successful</h3>
        <p className="mt-1 font-display text-3xl font-bold text-jungle">{money(payment.amount)}</p>
        <p className="mt-1 text-sm text-stone-600">Your booking is confirmed. We will email a receipt to {email}.</p>
      </div>
      <dl className="mt-5 divide-y divide-stone-100 rounded-xl bg-stone-50 px-4 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2.5">
            <dt className="text-stone-500">{label}</dt>
            <dd className="break-all text-right font-medium text-stone-800">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex gap-3">
        <button onClick={onViewReceipt} className="flex-1 rounded-lg border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-100">View receipt</button>
        <button onClick={onClose} className="flex-1 rounded-lg bg-jungle px-4 py-2.5 text-sm font-semibold text-white hover:bg-moss">Done</button>
      </div>
    </div>
  );
}
