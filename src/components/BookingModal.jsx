import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { bookWithCard, createBooking } from "../services/bookingService";
import { formatDate } from "../utils/dates";
import { CASH_PLANS, depositFor } from "../utils/cashPlan";
import { detectBrand, onlyDigits, validateCard } from "../utils/card";
import { errorMessage } from "../utils/errors";
import { money } from "../utils/money";
import CardForm from "./payments/CardForm";
import CardReceipt from "./payments/CardReceipt";
import ReceiptModal from "./payments/ReceiptModal";
import ThreeDSecure from "./payments/ThreeDSecure";

const field = "mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-moss focus:outline-none focus:ring-2 focus:ring-moss/30";
const CARD = "CARD";
const emptyCard = { number: "", name: "", expiry: "", cvc: "" };

// Steps: details -> (card -> verify) -> done
export default function BookingModal({ room, search, nights, onClose }) {
  const { user } = useAuth();
  const [guestName, setGuestName] = useState(user?.name ?? "");
  const [guestEmail, setGuestEmail] = useState(user?.email ?? "");
  const [guestPhone, setGuestPhone] = useState("");
  const [payChoice, setPayChoice] = useState(CARD);
  const [step, setStep] = useState("details");
  const [card, setCard] = useState(emptyCard);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [paid, setPaid] = useState(null); // { booking, payment } after a card payment
  const [showReceipt, setShowReceipt] = useState(false);
  const [cashDone, setCashDone] = useState(false);

  const total = room.pricePerNight * nights;
  const deposit = depositFor(room.pricePerNight, total);
  const bookingData = {
    roomId: room.id,
    guestName,
    guestEmail,
    guestPhone,
    checkIn: search.checkIn,
    checkOut: search.checkOut,
    adults: search.adults,
    children: search.children,
  };
  const stay = `${room.name} · ${formatDate(search.checkIn)} to ${formatDate(search.checkOut)} · ${nights} ${nights === 1 ? "night" : "nights"}`;
  const close = () => { if (!busy) onClose(); }; // do not close the window while a payment is in progress

  const next = async () => {
    if (!guestName.trim() || !guestEmail.trim()) return setError("Enter your name and email.");
    setError("");
    if (payChoice === CARD) return setStep("card");
    setBusy(true);
    try {
      await createBooking({ ...bookingData, cashPlan: payChoice });
      setCashDone(true);
      setStep("done");
    } catch {
      setError("The booking was not saved. Check your details and try again.");
    } finally {
      setBusy(false);
    }
  };

  const pay = async (otp) => {
    if (!otp) {
      const problem = validateCard(card);
      if (problem) return setError(problem);
    }
    setBusy(true);
    setError("");
    try {
      const result = await bookWithCard(bookingData, card, otp);
      if (result.requiresAuth) {
        setStep("verify");
      } else {
        setPaid(result);
        setCard(emptyCard); // forget the card details as soon as the payment is done
        setStep("done");
      }
    } catch (e) {
      setError(errorMessage(e, "The payment could not be completed. You have not been charged."));
    } finally {
      setBusy(false);
    }
  };

  const choice = (value, title, text) => (
    <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm ${payChoice === value ? "border-moss bg-moss/5" : "border-stone-300"}`}>
      <input type="radio" name="payChoice" checked={payChoice === value} onChange={() => setPayChoice(value)} className="mt-0.5" />
      <span><strong>{title}</strong><span className="block text-stone-600">{text}</span></span>
    </label>
  );

  return (
    <div role="dialog" aria-modal="true" aria-label={`Reserve ${room.name}`} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={close}>
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6" onClick={(e) => e.stopPropagation()}>
        {step === "done" && paid && (
          <CardReceipt booking={paid.booking} payment={paid.payment} email={guestEmail} onViewReceipt={() => setShowReceipt(true)} onClose={onClose} />
        )}

        {step === "done" && cashDone && (
          <div className="text-center">
            <h3 className="font-display text-xl font-bold text-jungle">Booking received</h3>
            <p className="mt-2 text-sm text-stone-700">
              {room.name}, {formatDate(search.checkIn)} to {formatDate(search.checkOut)}. We will email {guestEmail}.
            </p>
            <p className="mt-3 rounded-lg bg-amber-50 p-3 text-left text-sm text-amber-900">
              {payChoice === CASH_PLANS.DEPOSIT
                ? `Please pay a ${money(deposit)} cash deposit at the front desk to secure your room. The remaining ${money(total - deposit)} is paid in cash at check-in.`
                : `Please pay ${money(total)} in cash at the front desk when you check in.`}
            </p>
            <button onClick={onClose} className="mt-6 rounded-lg bg-jungle px-6 py-2.5 text-sm font-semibold text-white">Close</button>
          </div>
        )}

        {step === "card" && (
          <CardForm
            card={card}
            setCard={(c) => { setCard(c); setError(""); }}
            total={total}
            summary={stay}
            busy={busy}
            error={error}
            onPay={() => pay()}
            onBack={() => { setStep("details"); setError(""); }}
          />
        )}

        {step === "verify" && (
          <ThreeDSecure
            amount={total}
            brand={detectBrand(card.number)}
            last4={onlyDigits(card.number).slice(-4)}
            busy={busy}
            error={error}
            onSubmit={(code) => pay(code)}
            onCancel={() => { setStep("card"); setError(""); }}
          />
        )}

        {step === "details" && (
          <>
            <h3 className="font-display text-xl font-bold text-jungle">Reserve {room.name}</h3>
            <p className="mt-1 text-sm text-stone-600">
              {formatDate(search.checkIn)} to {formatDate(search.checkOut)} · {nights} {nights === 1 ? "night" : "nights"} · {money(total)}
            </p>
            <div className="mt-5 space-y-4">
              <label className="block text-sm font-medium text-stone-700">
                Full name
                <input value={guestName} onChange={(e) => setGuestName(e.target.value)} autoComplete="name" className={field} />
              </label>
              <label className="block text-sm font-medium text-stone-700">
                Email
                <input type="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} autoComplete="email" className={field} />
              </label>
              <label className="block text-sm font-medium text-stone-700">
                Phone
                <input type="tel" value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} autoComplete="tel" className={field} />
              </label>
              <fieldset>
                <legend className="text-sm font-medium text-stone-700">How would you like to pay?</legend>
                <div className="mt-2 space-y-2">
                  {choice(CARD, "Pay now by card", `Visa, Mastercard or American Express. Pay ${money(total)} now and your booking is confirmed straight away.`)}
                  {choice(CASH_PLANS.FULL, "Cash at check-in", `Pay ${money(total)} in cash at the front desk when you arrive.`)}
                  {deposit < total && choice(CASH_PLANS.DEPOSIT, "Cash deposit first", `Pay ${money(deposit)} in cash at the front desk to secure the room, then ${money(total - deposit)} at check-in.`)}
                </div>
              </fieldset>
            </div>
            {error && <p role="alert" className="mt-4 text-sm font-medium text-red-700">{error}</p>}
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={close} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-stone-600">Cancel</button>
              <button onClick={next} disabled={busy} className="rounded-lg bg-saffron px-6 py-2.5 text-sm font-semibold text-jungle disabled:opacity-60">
                {busy ? "Saving…" : payChoice === CARD ? "Continue to payment" : "Confirm booking"}
              </button>
            </div>
          </>
        )}
      </div>
      {showReceipt && paid && <ReceiptModal payment={paid.payment} onClose={() => setShowReceipt(false)} />}
    </div>
  );
}
