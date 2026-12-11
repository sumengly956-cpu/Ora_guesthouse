import { useState } from "react";
import { formatDateTime } from "../../utils/dates";
import { money } from "../../utils/money";

const statusOf = (p) => {
  if (p.voided) return "Voided";
  if (p.handoverId === 0) return "Kept by admin";
  if (p.handoverId === null) return "With staff";
  return "Handed over";
};

export default function PaymentsTable({ payments, isAdmin, onReceipt, onVoid }) {
  const [query, setQuery] = useState("");
  const [staff, setStaff] = useState("ALL");

  const staffList = [...new Map(payments.map((p) => [p.receivedBy, p.receivedByName])).entries()];
  const shown = payments.filter((p) => {
    const text = `${p.guestName} ${p.receiptNo} ${p.roomName}`.toLowerCase();
    return text.includes(query.toLowerCase()) && (staff === "ALL" || String(p.receivedBy) === staff);
  });

  return (
    <section aria-label="Cash payments">
      <h3 className="font-display text-lg font-bold text-jungle">Cash payments</h3>
      <div className="mt-3 flex flex-wrap gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search guest, room or receipt"
          aria-label="Search payments"
          className="min-w-56 flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
        />
        {isAdmin && (
          <select value={staff} onChange={(e) => setStaff(e.target.value)} aria-label="Filter by staff member" className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm">
            <option value="ALL">All staff</option>
            {staffList.map(([id, name]) => (
              <option key={id} value={String(id)}>{name}</option>
            ))}
          </select>
        )}
      </div>

      <div className="mt-4 overflow-x-auto rounded-2xl bg-white ring-1 ring-stone-200">
        <table className="w-full min-w-[46rem] text-left text-sm">
          <thead className="border-b border-stone-200 text-stone-500">
            <tr>
              <th className="px-4 py-3 font-medium">Receipt</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Guest</th>
              <th className="px-4 py-3 font-medium">Amount</th>
              {isAdmin && <th className="px-4 py-3 font-medium">Received by</th>}
              <th className="px-4 py-3 font-medium">Cash is</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {shown.map((p) => (
              <tr key={p.id} className={p.voided ? "text-stone-400" : ""}>
                <td className="px-4 py-3 font-medium">{p.receiptNo}</td>
                <td className="px-4 py-3">{formatDateTime(p.time)}</td>
                <td className="px-4 py-3">{p.guestName}<span className="block text-xs text-stone-500">{p.roomName}</span></td>
                <td className={`px-4 py-3 font-semibold ${p.voided ? "line-through" : ""}`}>{money(p.amount)}</td>
                {isAdmin && <td className="px-4 py-3">{p.receivedByName}</td>}
                <td className="px-4 py-3">{statusOf(p)}</td>
                <td className="space-x-3 px-4 py-3 text-right">
                  <button onClick={() => onReceipt(p)} className="font-semibold text-moss">Receipt</button>
                  {isAdmin && !p.voided && !(p.handoverId > 0) && (
                    <button onClick={() => onVoid(p)} className="font-semibold text-red-700">Void</button>
                  )}
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr><td colSpan={isAdmin ? 7 : 6} className="px-4 py-6 text-center text-stone-500">No payments to show.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
