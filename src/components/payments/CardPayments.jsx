import { formatDateTime } from "../../utils/dates";
import { money } from "../../utils/money";
import { methodLabel } from "../../utils/paymentLabels";

// Admin only: guests who paid online by card. Kept apart from the cash table, because this money never
// passes through staff, so it is not in the cash totals or the handovers.
export default function CardPayments({ payments, onReceipt }) {
  const total = payments.filter((p) => !p.refunded).reduce((sum, p) => sum + p.amount, 0);

  return (
    <section aria-label="Card payments">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-bold text-jungle">Card payments</h3>
          <p className="text-sm text-stone-600">Paid online by card. Not cash, so not counted in the cash totals or handovers.</p>
        </div>
        <p className="text-sm text-stone-600">Paid by card: <strong className="font-semibold text-jungle">{money(total)}</strong></p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-2xl bg-white ring-1 ring-stone-200">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="border-b border-stone-200 text-stone-500">
            <tr>
              <th className="px-4 py-3 font-medium">Receipt</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Guest</th>
              <th className="px-4 py-3 font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">Card</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {payments.map((p) => (
              <tr key={p.id} className={p.refunded ? "text-stone-400" : ""}>
                <td className="px-4 py-3 font-medium">{p.receiptNo}</td>
                <td className="px-4 py-3">{formatDateTime(p.time)}</td>
                <td className="px-4 py-3">{p.guestName}<span className="block text-xs text-stone-500">{p.roomName}</span></td>
                <td className={`px-4 py-3 font-semibold ${p.refunded ? "line-through" : ""}`}>{money(p.amount)}</td>
                <td className="px-4 py-3">{methodLabel(p)}</td>
                <td className="px-4 py-3">{p.refunded ? "Refunded" : "Paid"}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => onReceipt(p)} className="font-semibold text-moss">Receipt</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
