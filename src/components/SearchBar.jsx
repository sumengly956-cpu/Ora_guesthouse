import { useState } from "react";
import { addDays, diffNights, toISO } from "../utils/dates";
const field = "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-800 focus:border-moss focus:outline-none focus:ring-2 focus:ring-moss/30";
export default function SearchBar({ value, onApply }) {
    const [draft, setDraft] = useState(value);
    const [error, setError] = useState("");
    const today = toISO(new Date());
    const setCheckIn = (checkIn) => {
        setDraft((d) => ({
            ...d,
            checkIn,
            checkOut: d.checkOut <= checkIn ? addDays(checkIn, 1) : d.checkOut,
        }));
    };
    const submit = () => {
        const nights = diffNights(draft.checkIn, draft.checkOut);
        if (nights < 1)
            return setError("Check-out must be after check-in.");
        if (nights > 30)
            return setError("You can book up to 30 nights. Choose shorter dates.");
        setError("");
        onApply(draft);
        document.getElementById("rooms")?.scrollIntoView({ behavior: "smooth" });
    };
    return (<div className="relative z-10 mx-auto -mt-6 max-w-6xl px-4">
      <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-lg">
        <div className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_1fr_auto] md:items-end">
          <label className="text-sm font-medium text-stone-700">
            Check-in
            <input type="date" min={today} value={draft.checkIn} onChange={(e) => setCheckIn(e.target.value)} className={`${field} mt-1`}/>
          </label>
          <label className="text-sm font-medium text-stone-700">
            Check-out
            <input type="date" min={addDays(draft.checkIn, 1)} value={draft.checkOut} onChange={(e) => setDraft({ ...draft, checkOut: e.target.value })} className={`${field} mt-1`}/>
          </label>
          <label className="text-sm font-medium text-stone-700">
            Adults
            <select value={draft.adults} onChange={(e) => setDraft({ ...draft, adults: Number(e.target.value) })} className={`${field} mt-1`}>
              {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (<option key={n} value={n}>{n}</option>))}
            </select>
          </label>
          <label className="text-sm font-medium text-stone-700">
            Children
            <select value={draft.children} onChange={(e) => setDraft({ ...draft, children: Number(e.target.value) })} className={`${field} mt-1`}>
              {Array.from({ length: 11 }, (_, i) => i).map((n) => (<option key={n} value={n}>{n}</option>))}
            </select>
          </label>
          <button onClick={submit} className="rounded-lg bg-jungle px-6 py-2.5 text-sm font-semibold text-white hover:bg-moss">
            Check availability
          </button>
        </div>
        {error && <p role="alert" className="mt-3 text-sm font-medium text-red-700">{error}</p>}
      </div>
    </div>);
}
