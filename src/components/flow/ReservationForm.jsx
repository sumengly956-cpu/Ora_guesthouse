import { useEffect, useMemo, useState } from "react";
import { getGuests, getFreeRooms, quoteReservation } from "../../services/flowService";
import { getHotels, getRoomTypes } from "../../services/hotelSetupService";
import { useResource } from "../../hooks/useCrud";
import { BOOKING_SOURCES, ID_TYPES } from "../../data/setupEnums";
import { addDays, toISO } from "../../utils/dates";
import { money } from "../../utils/money";
import { errorMessage } from "../../utils/errors";
import { inputClass } from "../ui";
import Field from "../setup/Field";
import FormModal from "../setup/FormModal";
import Notice from "../setup/Notice";

const loadLookups = async () => {
  const [hotels, roomTypes, guests] = await Promise.all([getHotels(), getRoomTypes(), getGuests()]);
  return { hotels, roomTypes, guests };
};

const num = (v) => (v === "" || v == null ? null : Number(v));
let lineKey = 1;
const newLine = () => ({ key: lineKey++, room_type_id: "", room_id: "" });
const emptyGuest = { full_name: "", phone: "", email: "", id_type: "", id_number: "", country: "" };

// New reservation: writes bookings + booking_rooms (+ discount_usage when a code is used).
export default function ReservationForm({ onClose, onSave, busy, error }) {
  const { data, error: loadError } = useResource(loadLookups);
  const today = toISO(new Date());

  const [form, setForm] = useState({
    hotel_id: "",
    checkIn: today,
    checkOut: addDays(today, 1),
    adults: 1,
    children: 0,
    guest_id: "",
    source: "WALK_IN",
    discountCode: "",
    notes: "",
  });
  const [newGuest, setNewGuest] = useState(emptyGuest);
  const [lines, setLines] = useState([newLine()]);
  const [free, setFree] = useState([]);
  const [quote, setQuote] = useState(null); // { key, result?, error? }
  const [quoting, setQuoting] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const hotelId = form.hotel_id || (data?.hotels.length === 1 ? String(data.hotels[0].id) : "");

  // Rooms that are free for the chosen hotel and dates.
  useEffect(() => {
    let cancelled = false;
    if (!hotelId) return undefined;
    getFreeRooms({ hotel_id: Number(hotelId), checkIn: form.checkIn, checkOut: form.checkOut })
      .then((rooms) => {
        if (cancelled) return;
        setFree(rooms);
        // A room picked earlier may no longer be free for the new dates.
        setLines((ls) =>
          ls.map((l) => (l.room_id && !rooms.some((r) => String(r.id) === String(l.room_id)) ? { ...l, room_id: "" } : l))
        );
      })
      .catch(() => !cancelled && setFree([]));
    return () => {
      cancelled = true;
    };
  }, [hotelId, form.checkIn, form.checkOut]);

  const input = useMemo(
    () => ({
      hotel_id: num(hotelId),
      guest_id: form.guest_id && form.guest_id !== "new" ? Number(form.guest_id) : null,
      checkIn: form.checkIn,
      checkOut: form.checkOut,
      adults: Number(form.adults),
      children: Number(form.children),
      lines: lines.map((l) => ({ room_type_id: num(l.room_type_id), room_id: num(l.room_id) })),
      discountCode: form.discountCode,
      notes: form.notes,
      source: form.source,
    }),
    [form, hotelId, lines]
  );
  const inputKey = JSON.stringify(input);
  const currentQuote = quote?.key === inputKey ? quote : null;

  const checkPrice = async () => {
    setQuoting(true);
    try {
      setQuote({ key: inputKey, result: await quoteReservation(input) });
    } catch (e) {
      setQuote({ key: inputKey, error: errorMessage(e, "Could not work out the price.") });
    } finally {
      setQuoting(false);
    }
  };

  const updateLine = (key, patch) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const roomsFor = (line) =>
    free.filter(
      (r) =>
        String(r.room_type_id) === String(line.room_type_id) &&
        !lines.some((o) => o.key !== line.key && String(o.room_id) === String(r.id))
    );
  const freeCount = (typeId) => free.filter((r) => r.room_type_id === typeId).length;

  const submit = () =>
    onSave({
      ...input,
      ...(form.guest_id === "new" ? { guest_id: null, newGuest } : {}),
    });

  const typeName = (id) => data.roomTypes.find((t) => t.id === id)?.name ?? "—";
  const roomNo = (id) => free.find((r) => r.id === id)?.roomNo;

  return (
    <FormModal title="New reservation" onClose={onClose} onSubmit={submit} busy={busy} error={error} wide submitLabel="Create reservation">
      {loadError && <div className="sm:col-span-2"><Notice tone="error">{loadError}</Notice></div>}
      {!data && !loadError && <p className="text-sm text-stone-600 sm:col-span-2">Loading…</p>}

      {data && (
        <>
          <Field label="Hotel">
            <select value={hotelId} onChange={set("hotel_id")} className={inputClass}>
              <option value="">Choose a hotel</option>
              {data.hotels.map((h) => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Source">
            <select value={form.source} onChange={set("source")} className={inputClass}>
              {BOOKING_SOURCES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Check-in">
            <input type="date" min={today} value={form.checkIn} onChange={set("checkIn")} className={inputClass} />
          </Field>
          <Field label="Check-out">
            <input type="date" min={addDays(form.checkIn || today, 1)} value={form.checkOut} onChange={set("checkOut")} className={inputClass} />
          </Field>
          <Field label="Adults">
            <input type="number" min={1} value={form.adults} onChange={set("adults")} className={inputClass} />
          </Field>
          <Field label="Children">
            <input type="number" min={0} value={form.children} onChange={set("children")} className={inputClass} />
          </Field>

          {/* guest */}
          <Field label="Guest" span>
            <select value={form.guest_id} onChange={set("guest_id")} className={inputClass}>
              <option value="">Choose a guest</option>
              <option value="new">+ New guest</option>
              {data.guests.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.full_name}{g.phone ? ` · ${g.phone}` : ""}
                </option>
              ))}
            </select>
          </Field>
          {form.guest_id === "new" && (
            <fieldset className="grid gap-4 rounded-xl bg-stone-50 p-4 sm:col-span-2 sm:grid-cols-2">
              <legend className="px-1 text-sm font-semibold text-stone-700">New guest details</legend>
              <Field label="Full name" span>
                <input value={newGuest.full_name} onChange={(e) => setNewGuest({ ...newGuest, full_name: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Phone">
                <input value={newGuest.phone} onChange={(e) => setNewGuest({ ...newGuest, phone: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Email">
                <input type="email" value={newGuest.email} onChange={(e) => setNewGuest({ ...newGuest, email: e.target.value })} className={inputClass} />
              </Field>
              <Field label="ID type">
                <select value={newGuest.id_type} onChange={(e) => setNewGuest({ ...newGuest, id_type: e.target.value })} className={inputClass}>
                  <option value="">None</option>
                  {ID_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="ID number">
                <input value={newGuest.id_number} onChange={(e) => setNewGuest({ ...newGuest, id_number: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Country" span>
                <input value={newGuest.country} onChange={(e) => setNewGuest({ ...newGuest, country: e.target.value })} className={inputClass} />
              </Field>
            </fieldset>
          )}

          {/* rooms -> booking_rooms */}
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-stone-800">Rooms</h3>
              <button
                type="button"
                onClick={() => setLines((ls) => [...ls, newLine()])}
                className="text-sm font-semibold text-moss hover:underline"
              >
                + Add another room
              </button>
            </div>
            {!hotelId && <p className="mt-2 text-sm text-stone-500">Choose a hotel to see its free rooms.</p>}
            {hotelId && (
              <ul className="mt-2 space-y-2">
                {lines.map((l, i) => (
                  <li key={l.key} className="grid gap-2 rounded-xl bg-stone-50 p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                    <label className="block text-sm font-medium text-stone-700">
                      Room type {lines.length > 1 ? i + 1 : ""}
                      <select
                        value={l.room_type_id}
                        onChange={(e) => updateLine(l.key, { room_type_id: e.target.value, room_id: "" })}
                        className={inputClass}
                      >
                        <option value="">Choose a room type</option>
                        {data.roomTypes.map((t) => (
                          <option key={t.id} value={t.id} disabled={freeCount(t.id) === 0}>
                            {t.name} · up to {t.capacity} · {freeCount(t.id)} free
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-sm font-medium text-stone-700">
                      Room
                      <select
                        value={l.room_id}
                        onChange={(e) => updateLine(l.key, { room_id: e.target.value })}
                        disabled={!l.room_type_id}
                        className={`${inputClass} disabled:bg-stone-100`}
                      >
                        <option value="">Choose a room</option>
                        {roomsFor(l).map((r) => (
                          <option key={r.id} value={r.id}>Room {r.roomNo} (floor {r.floor})</option>
                        ))}
                      </select>
                    </label>
                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}
                        className="pb-2 text-sm font-semibold text-red-700 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Field label="Discount code" hint="Optional. Checked against dates, nights, room types and the guest's usage limit.">
            <input value={form.discountCode} onChange={set("discountCode")} className={`${inputClass} uppercase`} placeholder="WELCOME10" />
          </Field>
          <Field label="Notes">
            <input value={form.notes} onChange={set("notes")} className={inputClass} />
          </Field>

          {/* price */}
          <div className="rounded-xl bg-white p-4 ring-1 ring-stone-200 sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-stone-800">Price</h3>
              <button
                type="button"
                onClick={checkPrice}
                disabled={quoting || !hotelId}
                className="rounded-lg px-3 py-1.5 text-sm font-semibold text-moss ring-1 ring-moss hover:bg-emerald-50 disabled:opacity-60"
              >
                {quoting ? "Checking…" : "Check price"}
              </button>
            </div>
            {!currentQuote && <p className="mt-2 text-sm text-stone-500">Press “Check price” to see the total, or just create the reservation.</p>}
            {currentQuote?.error && <Notice tone="error">{currentQuote.error}</Notice>}
            {currentQuote?.result && (
              <dl className="mt-3 space-y-1.5 text-sm">
                {currentQuote.result.lines.map((l, i) => (
                  <div key={i} className="flex justify-between gap-4">
                    <dt className="text-stone-600">
                      {typeName(l.room_type_id)}{roomNo(l.room_id) ? ` · room ${roomNo(l.room_id)}` : ""} · {l.nights} night{l.nights === 1 ? "" : "s"}
                    </dt>
                    <dd>{money(l.lineTotal)}</dd>
                  </div>
                ))}
                <div className="flex justify-between gap-4 border-t border-stone-100 pt-1.5">
                  <dt className="text-stone-600">Subtotal</dt>
                  <dd>{money(currentQuote.result.subtotal)}</dd>
                </div>
                {currentQuote.result.discountAmount > 0 && (
                  <div className="flex justify-between gap-4 text-green-800">
                    <dt>Discount {currentQuote.result.discountCode}</dt>
                    <dd>− {money(currentQuote.result.discountAmount)}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-4 border-t border-stone-200 pt-1.5 text-base font-bold text-jungle">
                  <dt>Total</dt>
                  <dd>{money(currentQuote.result.total)}</dd>
                </div>
              </dl>
            )}
          </div>
        </>
      )}
    </FormModal>
  );
}
