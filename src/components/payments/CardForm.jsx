import { useState } from "react";
import { BRANDS, TEST_CARDS, detectBrand, formatExpiry, formatNumber } from "../../utils/card";
import { money } from "../../utils/money";
import { accentButton, inputClass } from "../ui";
import CardPreview from "./CardPreview";

// The card step of checkout. The parent owns the values so it can clear them after paying.
export default function CardForm({ card, setCard, total, summary, busy, error, onPay, onBack }) {
  const [showBack, setShowBack] = useState(false);
  const [hints, setHints] = useState(false);
  const brand = detectBrand(card.number);
  const set = (key, fmt = (v) => v) => (e) => setCard({ ...card, [key]: fmt(e.target.value) });

  return (
    <form onSubmit={(e) => { e.preventDefault(); onPay(); }} noValidate>
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xl font-bold text-jungle">Pay by card</h3>
        <span className="flex items-center gap-1 text-xs text-stone-500">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
          Secure checkout
        </span>
      </div>
      <p className="mt-1 text-sm text-stone-600">{summary}</p>

      <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
        <strong>Demo only.</strong> No money is taken. Do not enter your real card; use a test card.{" "}
        <button type="button" onClick={() => setHints(!hints)} className="font-semibold underline">{hints ? "Hide test cards" : "Show test cards"}</button>
      </p>
      {hints && (
        <ul className="mt-2 space-y-1 rounded-lg bg-stone-50 p-3 text-xs text-stone-700">
          {TEST_CARDS.map((t) => (
            <li key={t.number} className="flex flex-wrap items-center justify-between gap-2">
              <button type="button" onClick={() => setCard({ ...card, number: formatNumber(t.number), expiry: card.expiry || "12/34", cvc: card.cvc || "123", name: card.name || "Demo Guest" })} className="font-mono font-semibold text-moss underline">{t.number}</button>
              <span>{t.note}</span>
            </li>
          ))}
          <li className="text-stone-500">Use any future expiry date and any security code.</li>
        </ul>
      )}

      <div className="mt-5"><CardPreview {...card} showBack={showBack} /></div>

      <fieldset disabled={busy} className="mt-5 space-y-4">
        <label className="block text-sm font-medium text-stone-700">
          Card number
          <div className="relative">
            <input
              value={card.number}
              onChange={set("number", formatNumber)}
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="1234 1234 1234 1234"
              className={`${inputClass} pr-24 font-mono`}
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-stone-500">
              {brand ? BRANDS[brand] : "Visa · Mastercard · Amex"}
            </span>
          </div>
        </label>
        <label className="block text-sm font-medium text-stone-700">
          Name on card
          <input value={card.name} onChange={set("name")} autoComplete="cc-name" placeholder="As shown on the card" className={inputClass} />
        </label>
        <div className="grid grid-cols-2 gap-4">
          <label className="block text-sm font-medium text-stone-700">
            Expiry date
            <input value={card.expiry} onChange={set("expiry", formatExpiry)} inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" maxLength={5} className={`${inputClass} font-mono`} />
          </label>
          <label className="block text-sm font-medium text-stone-700">
            Security code
            <input
              value={card.cvc}
              onChange={set("cvc", (v) => v.replace(/\D/g, "").slice(0, 4))}
              onFocus={() => setShowBack(true)}
              onBlur={() => setShowBack(false)}
              inputMode="numeric"
              autoComplete="cc-csc"
              placeholder={brand === "amex" ? "4 digits" : "3 digits"}
              className={`${inputClass} font-mono`}
            />
          </label>
        </div>
      </fieldset>

      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm font-medium text-red-800">{error}</p>}

      <div className="mt-6 flex items-center justify-between gap-3">
        <button type="button" onClick={onBack} disabled={busy} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-stone-600 disabled:opacity-50">Back</button>
        <button type="submit" disabled={busy} className={`${accentButton} flex items-center gap-2`}>
          {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-jungle/30 border-t-jungle" aria-hidden="true" />}
          {busy ? "Processing…" : `Pay ${money(total)}`}
        </button>
      </div>
      <p className="mt-3 text-center text-xs text-stone-500">Your card details are used for this payment only and are not saved.</p>
    </form>
  );
}
