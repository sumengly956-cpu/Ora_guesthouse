import { useState } from "react";
import { formatDateTime } from "../../utils/dates";
import { money } from "../../utils/money";

const statusStyle = {
  PENDING: "bg-amber-100 text-amber-800",
  RECEIVED: "bg-green-100 text-green-800",
  DISPUTED: "bg-red-100 text-red-800",
};
const statusLabel = { PENDING: "Waiting to be counted", RECEIVED: "Received", DISPUTED: "Amount differs" };

function CountForm({ handover, busy, onConfirm }) {
  const [counted, setCounted] = useState(String(handover.amount));
  const [note, setNote] = useState("");
  return (
    <div className="mt-3 flex flex-wrap items-end gap-3 border-t border-stone-100 pt-3">
      <label className="text-xs font-medium text-stone-600">
        Cash you counted
        <input
          type="number"
          min="0"
          step="0.01"
          value={counted}
          onChange={(e) => setCounted(e.target.value)}
          className="mt-1 block w-32 rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
      </label>
      <label className="min-w-40 flex-1 text-xs font-medium text-stone-600">
        Note (optional)
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
      </label>
      <button
        onClick={() => onConfirm(handover.id, counted, note)}
        disabled={busy}
        className="rounded-lg bg-jungle px-4 py-2 text-sm font-semibold text-white hover:bg-moss disabled:opacity-60"
      >
        Confirm count
      </button>
    </div>
  );
}

export default function HandoverList({ handovers, isAdmin, busy, onConfirm }) {
  return (
    <section aria-label="Cash handovers">
      <h3 className="font-display text-lg font-bold text-jungle">Cash handovers</h3>
      <p className="mt-1 text-sm text-stone-600">
        {isAdmin ? "Staff give the cash they collected to you. Count it, then confirm." : "Cash you gave to the admin, and whether it was counted."}
      </p>
      <ul className="mt-4 space-y-3">
        {handovers.map((h) => (
          <li key={h.id} className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium text-stone-800">{h.staffName} · {money(h.amount)}</p>
                <p className="text-xs text-stone-500">Handed over {formatDateTime(h.time)} · {h.paymentIds.length} {h.paymentIds.length === 1 ? "payment" : "payments"}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[h.status]}`}>{statusLabel[h.status]}</span>
            </div>
            {h.status === "DISPUTED" && (
              <p className="mt-2 text-sm text-red-800">
                Counted {money(h.countedAmount)}, expected {money(h.amount)}: {money(Math.abs(h.countedAmount - h.amount))} {h.countedAmount < h.amount ? "short" : "over"}. {h.adminNote}
              </p>
            )}
            {h.status !== "PENDING" && (
              <p className="mt-1 text-xs text-stone-500">Counted by {h.confirmedBy}, {formatDateTime(h.confirmedTime)}</p>
            )}
            {isAdmin && h.status === "PENDING" && <CountForm handover={h} busy={busy} onConfirm={onConfirm} />}
          </li>
        ))}
        {handovers.length === 0 && <li className="rounded-2xl bg-white p-4 text-sm text-stone-500 ring-1 ring-stone-200">No handovers yet.</li>}
      </ul>
    </section>
  );
}
