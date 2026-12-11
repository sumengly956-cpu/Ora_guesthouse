import { useState } from "react";
import { recordCashPayment } from "../../services/paymentService";
import { errorMessage } from "../../utils/errors";
import { money } from "../../utils/money";
import { formatDate } from "../../utils/dates";
import { depositLeft } from "../../utils/cashPlan";
import { accentButton, inputClass } from "../ui";

export default function CashPaymentModal({ booking, onClose, onSaved }) {
  const deposit = depositLeft(booking); // > 0 when the guest chose "deposit first" and has not paid it yet
  const [amount, setAmount] = useState(String(deposit > 0 ? deposit : booking.balance));
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    const value = Number(amount);
    if (!(value > 0)) return setError("Enter an amount above 0.");
    if (value > booking.balance) return setError(`The most you can take is ${money(booking.balance)}.`);
    setSaving(true);
    setError("");
    try {
      onSaved(await recordCashPayment({ bookingId: booking.id, amount: value, note }));
    } catch (e) {
      setError(errorMessage(e, "The payment was not saved."));
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Take a cash payment"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-display text-xl font-bold text-jungle">Take a cash payment</h3>
        <p className="mt-1 text-sm text-stone-600">
          {booking.guestName} · {booking.roomName} · {formatDate(booking.checkIn)} to {formatDate(booking.checkOut)}
        </p>

        <dl className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-stone-50 p-4 text-sm">
          <div><dt className="text-xs text-stone-500">Total</dt><dd className="font-semibold">{money(booking.totalPrice)}</dd></div>
          <div><dt className="text-xs text-stone-500">Paid so far</dt><dd className="font-semibold">{money(booking.paidAmount)}</dd></div>
          <div><dt className="text-xs text-stone-500">Balance</dt><dd className="font-semibold text-jungle">{money(booking.balance)}</dd></div>
        </dl>

        <div className="mt-4 space-y-4">
          <label className="block text-sm font-medium text-stone-700">
            Cash received (USD)
            <input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} />
          </label>
          <div className="flex gap-4">
            {deposit > 0 && deposit < booking.balance && (
              <button type="button" onClick={() => setAmount(String(deposit))} className="text-xs font-semibold text-moss underline">
                Use the deposit ({money(deposit)})
              </button>
            )}
            <button type="button" onClick={() => setAmount(String(booking.balance))} className="text-xs font-semibold text-moss underline">
              Use the full balance
            </button>
          </div>
          <label className="block text-sm font-medium text-stone-700">
            Note (optional)
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Deposit, final payment…" className={inputClass} />
          </label>
        </div>

        {error && <p role="alert" className="mt-4 text-sm font-medium text-red-700">{error}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={onClose} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-stone-600">Cancel</button>
          <button onClick={submit} disabled={saving} className={accentButton}>{saving ? "Saving…" : "Save payment"}</button>
        </div>
      </div>
    </div>
  );
}
