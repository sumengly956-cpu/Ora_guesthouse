import {
  createDiscount,
  deleteDiscount,
  getDiscountRoomTypes,
  getDiscounts,
  getHotels,
  getRoomTypes,
  updateDiscount,
} from "../../services/hotelSetupService";
import { useAction, useDelete, useEditor, useResource } from "../../hooks/useCrud";
import { DISCOUNT_TYPES } from "../../data/setupEnums";
import { formatDateLong, rangeStatus } from "../../utils/dates";
import { money } from "../../utils/money";
import { inputClass } from "../ui";
import StatusBadge from "../StatusBadge";
import Field from "./Field";
import PageHeader from "./PageHeader";
import DataTable from "./DataTable";
import FormModal from "./FormModal";
import ConfirmDelete from "./ConfirmDelete";
import Notice from "./Notice";
import Chips from "./Chips";

const empty = {
  name: "",
  description: "",
  code: "",
  discountType: "PERCENTAGE",
  discountValue: "",
  maxDiscountAmount: "",
  validFrom: "",
  validTo: "",
  minNight: 1,
  maxAdvanceDays: 90,
  usageLimitPerGuest: 1,
  hotel_id: "",
};

const loadAll = async () => {
  const [discounts, hotels, roomTypes, links] = await Promise.all([
    getDiscounts(),
    getHotels(),
    getRoomTypes(),
    getDiscountRoomTypes(),
  ]);
  return { discounts, hotels, roomTypes, links };
};

const valueText = (d) =>
  d.discountType === "PERCENTAGE"
    ? `${d.discountValue}%${d.maxDiscountAmount ? ` (max ${money(d.maxDiscountAmount)})` : ""}`
    : money(d.discountValue);

export default function DiscountManagement() {
  const { data, error, loading, refresh } = useResource(loadAll);
  const { run, busy } = useAction(refresh);
  const editor = useEditor(empty);
  const del = useDelete(run);

  const hotelName = (id) => data.hotels.find((h) => h.id === id)?.name ?? "—";
  const typeNames = (discount) =>
    data.links
      .filter((l) => l.discount_id === discount.id)
      .map((l) => data.roomTypes.find((t) => t.id === l.room_type_id)?.name)
      .filter(Boolean);

  const startNew = () =>
    editor.openNew({
      ...empty,
      hotel_id: data.hotels.length === 1 ? String(data.hotels[0].id) : "",
    });

  const submit = async () => {
    editor.setError("");
    const result = await run(
      () => (editor.isNew ? createDiscount(editor.form) : updateDiscount(editor.id, editor.form)),
      editor.isNew ? "Discount created. Now choose which room types it applies to." : "Discount updated."
    );
    if (result.ok) editor.close();
    else editor.setError(result.error);
  };

  const columns = [
    {
      key: "name",
      header: "Discount",
      primary: true,
      render: (d) => (
        <span>
          {d.name}
          <span className="ml-2 rounded bg-stone-100 px-1.5 py-0.5 font-mono text-xs text-stone-700">{d.code}</span>
        </span>
      ),
    },
    { key: "hotel", header: "Hotel", render: (d) => hotelName(d.hotel_id) },
    { key: "value", header: "Discount", render: valueText },
    {
      key: "validity",
      header: "Valid",
      render: (d) => (
        <span className="flex flex-col items-end gap-1 md:items-start">
          <span>{formatDateLong(d.validFrom)} – {formatDateLong(d.validTo)}</span>
          <StatusBadge status={rangeStatus(d.validFrom, d.validTo)} />
        </span>
      ),
    },
    {
      key: "rules",
      header: "Rules",
      render: (d) => (
        <span className="block whitespace-nowrap text-xs leading-5">
          Min {d.minNight} {d.minNight === 1 ? "night" : "nights"}
          <br />
          Book up to {d.maxAdvanceDays} days ahead
          <br />
          {d.usageLimitPerGuest}× per guest
        </span>
      ),
    },
    { key: "usedCount", header: "Times used" },
    {
      key: "roomTypes",
      header: "Applies to",
      render: (d) => <Chips items={typeNames(d)} empty="No room types yet" className="justify-end md:justify-start" />,
    },
  ];

  const isPercentage = editor.form.discountType === "PERCENTAGE";

  return (
    <div>
      <PageHeader
        title="Discount management"
        description="Discount codes with their value, validity and usage limits. Choose the room types a discount applies to in “Discount room types”."
        addLabel="Add discount"
        onAdd={startNew}
        disabled={!data || data.hotels.length === 0}
        onRefresh={refresh}
        loading={loading}
      />

      {error && <Notice tone="error">{error}</Notice>}
      {data && data.hotels.length === 0 && <Notice tone="warn">Add a hotel before adding discounts.</Notice>}
      {!data && !error && <p className="mt-5 text-stone-600">Loading discounts…</p>}

      {data && (
        <DataTable
          columns={columns}
          rows={data.discounts}
          loading={loading}
          empty="No discounts yet. Add your first discount."
          onEdit={(d) => {
            const { id, ...rest } = d;
            void id;
            editor.openEdit(d, {
              ...rest,
              hotel_id: String(d.hotel_id),
              maxDiscountAmount: d.maxDiscountAmount ?? "",
            });
          }}
          onDelete={del.ask}
        />
      )}

      {editor.open && data && (
        <FormModal
          title={editor.isNew ? "Add discount" : "Edit discount"}
          onClose={editor.close}
          onSubmit={submit}
          busy={busy}
          error={editor.error}
          wide
        >
          <Field label="Name">
            <input value={editor.form.name} onChange={editor.set("name")} className={inputClass} placeholder="Welcome offer" />
          </Field>
          <Field label="Code" hint="Letters, numbers, dash and underscore. Saved in capitals.">
            <input value={editor.form.code} onChange={editor.set("code")} className={`${inputClass} font-mono uppercase`} placeholder="WELCOME10" />
          </Field>
          <Field label="Description" span>
            <textarea rows={2} value={editor.form.description} onChange={editor.set("description")} className={inputClass} />
          </Field>
          <Field label="Hotel">
            <select value={editor.form.hotel_id} onChange={editor.set("hotel_id")} className={inputClass}>
              <option value="">Choose a hotel</option>
              {data.hotels.map((h) => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Discount type">
            <select value={editor.form.discountType} onChange={editor.set("discountType")} className={inputClass}>
              {DISCOUNT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </Field>
          <Field label={isPercentage ? "Discount value (%)" : "Discount value (USD)"}>
            <input type="number" min={0} step="0.01" value={editor.form.discountValue} onChange={editor.set("discountValue")} className={inputClass} />
          </Field>
          <Field
            label="Maximum discount amount (USD)"
            hint={isPercentage ? "Optional. Caps the saving on large bookings." : "Only used for percentage discounts."}
          >
            <input
              type="number"
              min={0}
              step="0.01"
              value={isPercentage ? editor.form.maxDiscountAmount : ""}
              disabled={!isPercentage}
              onChange={editor.set("maxDiscountAmount")}
              className={`${inputClass} disabled:bg-stone-100`}
            />
          </Field>
          <Field label="Valid from">
            <input type="date" value={editor.form.validFrom} onChange={editor.set("validFrom")} className={inputClass} />
          </Field>
          <Field label="Valid to">
            <input type="date" value={editor.form.validTo} min={editor.form.validFrom || undefined} onChange={editor.set("validTo")} className={inputClass} />
          </Field>
          <Field label="Minimum nights">
            <input type="number" min={1} step={1} value={editor.form.minNight} onChange={editor.set("minNight")} className={inputClass} />
          </Field>
          <Field label="Maximum advance days" hint="How many days before arrival the guest may book.">
            <input type="number" min={0} step={1} value={editor.form.maxAdvanceDays} onChange={editor.set("maxAdvanceDays")} className={inputClass} />
          </Field>
          <Field label="Usage limit per guest">
            <input type="number" min={1} step={1} value={editor.form.usageLimitPerGuest} onChange={editor.set("usageLimitPerGuest")} className={inputClass} />
          </Field>
          {!editor.isNew && (
            <Field label="Times used" hint="Counted automatically.">
              <input value={data.discounts.find((d) => d.id === editor.id)?.usedCount ?? 0} disabled className={`${inputClass} bg-stone-100`} />
            </Field>
          )}
        </FormModal>
      )}

      {del.row && (
        <ConfirmDelete
          title="Delete discount"
          error={del.error}
          busy={busy}
          onCancel={del.cancel}
          onConfirm={() => del.confirm((d) => deleteDiscount(d.id), "Discount deleted.")}
        >
          Delete <strong>{del.row.name}</strong> ({del.row.code})? Its room type assignments are removed too.
          A discount that has already been used cannot be deleted.
        </ConfirmDelete>
      )}
    </div>
  );
}
