import { hotel } from "../../data/hotel";
import { formatDate, formatDateTime } from "../../utils/dates";
import { money } from "../../utils/money";
import { isCard, methodLabel } from "../../utils/paymentLabels";

export default function ReceiptModal({ payment, onClose }) {
  const card = isCard(payment);
  const row = "flex justify-between gap-4 py-1.5";
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Receipt ${payment.receiptNo}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div className="w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
        <div id="receipt" className="rounded-2xl bg-white p-6 text-sm text-stone-800">
          <p className="font-display text-xl font-bold text-jungle">{hotel.name}</p>
          <p className="text-stone-500">{hotel.address}</p>
          <div className="mt-4 flex justify-between border-y border-stone-200 py-2">
            <span className="font-semibold">Receipt {payment.receiptNo}</span>
            <span className="text-stone-500">{formatDateTime(payment.time)}</span>
          </div>
          {payment.refunded && (
            <p className="mt-3 rounded bg-violet-50 px-3 py-2 font-semibold text-violet-800">REFUNDED to the card</p>
          )}
          {payment.voided && (
            <p className="mt-3 rounded bg-red-50 px-3 py-2 font-semibold text-red-800">
              VOIDED: {payment.voidReason}
            </p>
          )}
          <dl className="mt-3 divide-y divide-stone-100">
            <div className={row}><dt className="text-stone-500">Guest</dt><dd>{payment.guestName}</dd></div>
            <div className={row}><dt className="text-stone-500">Room</dt><dd>{payment.roomName}</dd></div>
            <div className={row}><dt className="text-stone-500">Stay</dt><dd>{formatDate(payment.checkIn)} to {formatDate(payment.checkOut)}</dd></div>
            <div className={row}><dt className="text-stone-500">Booking total</dt><dd>{money(payment.bookingTotal)}</dd></div>
            <div className={row}><dt className="font-semibold">{card ? "Amount paid" : "Cash received"}</dt><dd className="font-display text-lg font-bold text-jungle">{money(payment.amount)}</dd></div>
            <div className={row}><dt className="text-stone-500">Paid so far</dt><dd>{money(payment.bookingPaid)}</dd></div>
            <div className={row}><dt className="text-stone-500">Balance left</dt><dd>{money(payment.bookingBalance)}</dd></div>
            {card ? (
              <>
                <div className={row}><dt className="text-stone-500">Paid with</dt><dd>{methodLabel(payment)}</dd></div>
                <div className={row}><dt className="text-stone-500">Transaction ID</dt><dd className="break-all text-right">{payment.transactionId}</dd></div>
              </>
            ) : (
              <div className={row}><dt className="text-stone-500">Received by</dt><dd>{payment.receivedByName}</dd></div>
            )}
            {payment.note && <div className={row}><dt className="text-stone-500">Note</dt><dd>{payment.note}</dd></div>}
          </dl>
          <p className="mt-4 text-center text-xs text-stone-500">{card ? "Paid by card. Thank you for staying with us." : "Paid in cash. Thank you for staying with us."}</p>
        </div>
        <div className="no-print mt-4 flex justify-center gap-3">
          <button onClick={() => window.print()} className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-jungle">Print</button>
          <button onClick={onClose} className="rounded-lg bg-jungle px-5 py-2.5 text-sm font-semibold text-white">Close</button>
        </div>
      </div>
    </div>
  );
}
