import { useState } from "react";
import { money } from "../../utils/money";
import { brandLabel } from "../../utils/card";

// Looks like the bank check some cards ask for ("3-D Secure"). Demo code: 123456.
export default function ThreeDSecure({ amount, brand, last4, busy, error, onSubmit, onCancel }) {
  const [code, setCode] = useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(code); }}>
      <div className="rounded-xl border border-stone-200">
        <div className="flex items-center justify-between rounded-t-xl bg-stone-800 px-4 py-3 text-white">
          <span className="text-sm font-semibold">Bank verification</span>
          <span className="text-xs text-stone-300">3-D Secure</span>
        </div>
        <div className="p-4 text-sm text-stone-700">
          <p>Your bank needs to confirm this payment.</p>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt className="text-stone-500">Merchant</dt><dd className="font-medium">Guesthouse Siem Reap</dd>
            <dt className="text-stone-500">Amount</dt><dd className="font-medium">{money(amount)}</dd>
            <dt className="text-stone-500">Card</dt><dd className="font-medium">{brandLabel(brand)} •••• {last4}</dd>
          </dl>
          <p className="mt-4">Enter the 6-digit code your bank sent to your phone.</p>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            aria-label="Verification code"
            placeholder="000000"
            className="mt-2 w-full rounded-lg border border-stone-300 px-3 py-2 text-center font-mono text-lg tracking-[0.4em] focus:border-moss focus:outline-none focus:ring-2 focus:ring-moss/30"
          />
          <p className="mt-2 text-xs text-stone-500">Demo: the code is 123456.</p>
        </div>
      </div>
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm font-medium text-red-800">{error}</p>}
      <div className="mt-5 flex items-center justify-between gap-3">
        <button type="button" onClick={onCancel} disabled={busy} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-stone-600 disabled:opacity-50">Cancel payment</button>
        <button type="submit" disabled={busy || code.length !== 6} className="flex items-center gap-2 rounded-lg bg-jungle px-6 py-2.5 text-sm font-semibold text-white hover:bg-moss disabled:opacity-60">
          {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" />}
          {busy ? "Verifying…" : "Confirm"}
        </button>
      </div>
    </form>
  );
}
