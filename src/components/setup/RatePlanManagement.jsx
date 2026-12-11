import { useMemo, useState } from "react";
import {
  createRatePlan,
  deleteRatePlan,
  getRatePlans,
  getRoomTypes,
  updateRatePlan,
} from "../../services/hotelSetupService";
import { useAction, useDelete, useEditor, useResource } from "../../hooks/useCrud";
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

const empty = { room_type_id: "", validFrom: "", validTo: "", pricePerNight: "" };

const loadAll = async () => {
  const [plans, roomTypes] = await Promise.all([getRatePlans(), getRoomTypes()]);
  return { plans, roomTypes };
};

export default function RatePlanManagement() {
  const { data, error, loading, refresh } = useResource(loadAll);
  const { run, busy } = useAction(refresh);
  const editor = useEditor(empty);
  const del = useDelete(run);
  const [typeFilter, setTypeFilter] = useState("");

  const typeName = (id) => data.roomTypes.find((t) => t.id === id)?.name ?? "—";

  const shown = useMemo(() => {
    if (!data) return [];
    const nameFor = (id) => data.roomTypes.find((t) => t.id === id)?.name ?? "";
    return data.plans
      .filter((p) => !typeFilter || String(p.room_type_id) === typeFilter)
      .sort(
        (a, b) =>
          nameFor(a.room_type_id).localeCompare(nameFor(b.room_type_id)) ||
          a.validFrom.localeCompare(b.validFrom)
      );
  }, [data, typeFilter]);

  const submit = async () => {
    editor.setError("");
    const result = await run(
      () => (editor.isNew ? createRatePlan(editor.form) : updateRatePlan(editor.id, editor.form)),
      editor.isNew ? "Rate plan created." : "Rate plan updated."
    );
    if (result.ok) editor.close();
    else editor.setError(result.error);
  };

  const columns = [
    { key: "type", header: "Room type", primary: true, render: (p) => typeName(p.room_type_id) },
    { key: "validFrom", header: "Valid from", render: (p) => formatDateLong(p.validFrom) },
    { key: "validTo", header: "Valid to", render: (p) => formatDateLong(p.validTo) },
    { key: "pricePerNight", header: "Price per night", render: (p) => money(p.pricePerNight) },
    { key: "state", header: "Status", render: (p) => <StatusBadge status={rangeStatus(p.validFrom, p.validTo)} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Rate plan management"
        description="Nightly prices for each room type over a date range. Date ranges of the same room type cannot overlap."
        addLabel="Add rate plan"
        onAdd={() => editor.openNew()}
        disabled={!data || data.roomTypes.length === 0}
        onRefresh={refresh}
        loading={loading}
      />

      {error && <Notice tone="error">{error}</Notice>}
      {data && data.roomTypes.length === 0 && (
        <Notice tone="warn">Add a room type before adding rate plans.</Notice>
      )}
      {!data && !error && <p className="mt-5 text-stone-600">Loading rate plans…</p>}

      {data && (
        <>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter by room type"
              className={`${inputClass} mt-0 w-full sm:w-auto`}
            >
              <option value="">All room types</option>
              {data.roomTypes.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            <span className="text-sm text-stone-500">
              {shown.length} of {data.plans.length} rate plans
            </span>
          </div>

          <DataTable
            columns={columns}
            rows={shown}
            loading={loading}
            empty={data.plans.length ? "No rate plans for this room type." : "No rate plans yet. Add your first rate plan."}
            onEdit={(p) => {
              const { id, ...rest } = p;
              void id;
              editor.openEdit(p, { ...rest, room_type_id: String(p.room_type_id) });
            }}
            onDelete={del.ask}
          />
        </>
      )}

      {editor.open && data && (
        <FormModal
          title={editor.isNew ? "Add rate plan" : "Edit rate plan"}
          onClose={editor.close}
          onSubmit={submit}
          busy={busy}
          error={editor.error}
        >
          <Field label="Room type" span>
            <select value={editor.form.room_type_id} onChange={editor.set("room_type_id")} className={inputClass}>
              <option value="">Choose a room type</option>
              {data.roomTypes.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Valid from">
            <input type="date" value={editor.form.validFrom} onChange={editor.set("validFrom")} className={inputClass} />
          </Field>
          <Field label="Valid to">
            <input type="date" value={editor.form.validTo} min={editor.form.validFrom || undefined} onChange={editor.set("validTo")} className={inputClass} />
          </Field>
          <Field label="Price per night (USD)" span>
            <input type="number" min={0} step="0.01" value={editor.form.pricePerNight} onChange={editor.set("pricePerNight")} className={inputClass} />
          </Field>
        </FormModal>
      )}

      {del.row && (
        <ConfirmDelete
          title="Delete rate plan"
          error={del.error}
          busy={busy}
          onCancel={del.cancel}
          onConfirm={() => del.confirm((p) => deleteRatePlan(p.id), "Rate plan deleted.")}
        >
          Delete the <strong>{typeName(del.row.room_type_id)}</strong> rate plan from{" "}
          {formatDateLong(del.row.validFrom)} to {formatDateLong(del.row.validTo)}?
        </ConfirmDelete>
      )}
    </div>
  );
}
