import { useId, useState } from "react";
import {
  getDiscountRoomTypes,
  getDiscounts,
  getHotelRooms,
  getHotels,
  getRoomTypes,
  setDiscountRoomTypes,
} from "../../services/hotelSetupService";
import { useAction, useResource } from "../../hooks/useCrud";
import { BED_TYPES, labelOf } from "../../data/setupEnums";
import { formatDateLong, rangeStatus } from "../../utils/dates";
import { accentButton, inputClass } from "../ui";
import StatusBadge from "../StatusBadge";
import PageHeader from "./PageHeader";
import Notice from "./Notice";
import Chips from "./Chips";

const loadAll = async () => {
  const [discounts, roomTypes, links, hotels, rooms] = await Promise.all([
    getDiscounts(),
    getRoomTypes(),
    getDiscountRoomTypes(),
    getHotels(),
    getHotelRooms(),
  ]);
  return { discounts, roomTypes, links, hotels, rooms };
};

const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

export default function DiscountRoomTypes() {
  const { data, error, loading, refresh } = useResource(loadAll);
  const { run, busy } = useAction(refresh);
  const pickerId = useId();
  const [picked, setPicked] = useState(null); // discount id chosen by the person
  // Room types ticked in the checklist: { discountId, ids } or null while untouched
  const [draft, setDraft] = useState(null);
  const [formError, setFormError] = useState("");

  const discountId =
    picked !== null && data?.discounts.some((d) => d.id === picked)
      ? picked
      : data?.discounts[0]?.id ?? null;
  const discount = data?.discounts.find((d) => d.id === discountId) ?? null;

  const saved = data && discount
    ? data.links.filter((l) => l.discount_id === discount.id).map((l) => l.room_type_id)
    : [];
  const ticked = draft && draft.discountId === discountId ? draft.ids : saved;
  const dirty = !sameSet(ticked, saved);

  const choose = (e) => {
    setPicked(Number(e.target.value));
    setDraft(null);
    setFormError("");
  };

  const toggle = (typeId) => {
    const ids = ticked.includes(typeId) ? ticked.filter((t) => t !== typeId) : [...ticked, typeId];
    setDraft({ discountId, ids });
  };

  const setAll = (all) =>
    setDraft({ discountId, ids: all ? data.roomTypes.map((t) => t.id) : [] });

  const save = async () => {
    setFormError("");
    const result = await run(
      () => setDiscountRoomTypes(discount.id, ticked),
      `Room types saved for ${discount.code}.`
    );
    // The ticked boxes stay as they are: after the automatic refresh they match the saved list.
    if (!result.ok) setFormError(result.error);
  };

  // Manual refresh also drops any unsaved ticks and shows what is really saved.
  const reload = () => {
    setDraft(null);
    setFormError("");
    refresh();
  };

  const hotelName = (id) => data.hotels.find((h) => h.id === id)?.name ?? "—";
  const roomsIn = (typeId) =>
    data.rooms.filter((r) => r.hotel_id === discount.hotel_id && r.room_type_id === typeId).length;

  return (
    <div>
      <PageHeader
        title="Discount room types"
        description="Choose which room types each discount applies to."
        onRefresh={reload}
        loading={loading}
      />

      {error && <Notice tone="error">{error}</Notice>}
      {!data && !error && <p className="mt-5 text-stone-600">Loading…</p>}

      {data && data.discounts.length === 0 && (
        <Notice tone="warn">There are no discounts yet. Add a discount first.</Notice>
      )}
      {data && data.roomTypes.length === 0 && (
        <Notice tone="warn">There are no room types yet. Add a room type first.</Notice>
      )}

      {data && discount && data.roomTypes.length > 0 && (
        <section className={`mt-5 rounded-2xl bg-white p-4 ring-1 ring-stone-200 transition-opacity sm:p-5 ${loading ? "opacity-60" : ""}`}>
          <label htmlFor={pickerId} className="block text-sm font-medium text-stone-700">
            Discount
          </label>
          <select id={pickerId} value={discountId} onChange={choose} className={inputClass}>
            {data.discounts.map((d) => (
              <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
            ))}
          </select>

          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-stone-600">
            <span>{hotelName(discount.hotel_id)}</span>
            <span>{formatDateLong(discount.validFrom)} – {formatDateLong(discount.validTo)}</span>
            <StatusBadge status={rangeStatus(discount.validFrom, discount.validTo)} />
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-stone-800">
              Applies to {ticked.length} of {data.roomTypes.length} room types
            </h3>
            <div className="flex gap-3 text-sm font-semibold text-moss">
              <button type="button" onClick={() => setAll(true)} className="hover:underline">Select all</button>
              <button type="button" onClick={() => setAll(false)} className="hover:underline">Clear</button>
            </div>
          </div>

          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {data.roomTypes.map((t) => {
              const on = ticked.includes(t.id);
              return (
                <li key={t.id}>
                  <label
                    className={`flex cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 ${
                      on ? "bg-emerald-50 ring-moss" : "bg-white ring-stone-200 hover:bg-stone-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => toggle(t.id)}
                      className="mt-1 h-4 w-4 shrink-0 accent-[#2f5d50]"
                    />
                    <span className="min-w-0 text-sm">
                      <span className="block font-semibold text-stone-900">{t.name}</span>
                      <span className="block text-xs text-stone-500">
                        {t.capacity} {t.capacity === 1 ? "guest" : "guests"} · {labelOf(BED_TYPES, t.bedType)} ·{" "}
                        {roomsIn(t.id)} {roomsIn(t.id) === 1 ? "room" : "rooms"} here
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>

          {formError && <Notice tone="error">{formError}</Notice>}

          <div className="mt-5 flex flex-col-reverse items-stretch gap-2 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
            {dirty && (
              <button
                type="button"
                onClick={() => {
                  setDraft(null);
                  setFormError("");
                }}
                className="rounded-lg px-4 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-100"
              >
                Discard changes
              </button>
            )}
            <button type="button" onClick={save} disabled={busy || !dirty} className={accentButton}>
              {busy ? "Saving…" : "Save room types"}
            </button>
          </div>
        </section>
      )}

      {data && data.discounts.length > 0 && data.roomTypes.length > 0 && (
        <section className="mt-6">
          <h3 className="font-display text-base font-bold text-jungle">All assignments</h3>
          <div className="mt-3 space-y-2">
            {data.discounts.map((d) => {
              const names = data.links
                .filter((l) => l.discount_id === d.id)
                .map((l) => data.roomTypes.find((t) => t.id === l.room_type_id)?.name)
                .filter(Boolean);
              return (
                <div
                  key={d.id}
                  className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-white p-3 sm:flex-row sm:items-center sm:gap-4"
                >
                  <div className="shrink-0 sm:w-56">
                    <p className="text-sm font-semibold text-stone-900">{d.name}</p>
                    <p className="font-mono text-xs text-stone-500">{d.code}</p>
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <Chips items={names} empty="No room types assigned" />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPicked(d.id);
                      setDraft(null);
                      setFormError("");
                    }}
                    className="self-start text-sm font-semibold text-moss hover:underline sm:self-center"
                  >
                    Change
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
