import { createRoomType, deleteRoomType, getHotelRooms, getRoomTypes, updateRoomType } from "../../services/hotelSetupService";
import { useAction, useDelete, useEditor, useResource } from "../../hooks/useCrud";
import { BED_TYPES, labelOf } from "../../data/setupEnums";
import { inputClass } from "../ui";
import Field from "./Field";
import PageHeader from "./PageHeader";
import DataTable from "./DataTable";
import FormModal from "./FormModal";
import ConfirmDelete from "./ConfirmDelete";
import Notice from "./Notice";
import Chips from "./Chips";

const empty = { name: "", description: "", capacity: 2, bedType: "DOUBLE", amenities: "" };

const loadAll = async () => {
  const [roomTypes, rooms] = await Promise.all([getRoomTypes(), getHotelRooms()]);
  return { roomTypes, rooms };
};

const splitAmenities = (text) =>
  String(text ?? "")
    .split(",")
    .map((a) => a.trim())
    .filter(Boolean);

export default function RoomTypeManagement() {
  const { data, error, loading, refresh } = useResource(loadAll);
  const { run, busy } = useAction(refresh);
  const editor = useEditor(empty);
  const del = useDelete(run);

  const submit = async () => {
    editor.setError("");
    const result = await run(
      () => (editor.isNew ? createRoomType(editor.form) : updateRoomType(editor.id, editor.form)),
      editor.isNew ? "Room type created." : "Room type updated."
    );
    if (result.ok) editor.close();
    else editor.setError(result.error);
  };

  const columns = [
    { key: "name", header: "Room type", primary: true },
    { key: "capacity", header: "Capacity", render: (t) => `${t.capacity} ${t.capacity === 1 ? "guest" : "guests"}` },
    { key: "bedType", header: "Bed type", render: (t) => labelOf(BED_TYPES, t.bedType) },
    { key: "amenities", header: "Amenities", render: (t) => <Chips items={splitAmenities(t.amenities)} className="justify-end md:justify-start" /> },
    { key: "rooms", header: "Rooms", render: (t) => data.rooms.filter((r) => r.room_type_id === t.id).length },
  ];

  return (
    <div>
      <PageHeader
        title="Room type management"
        description="Types of rooms you offer, with capacity, bed type and amenities."
        addLabel="Add room type"
        onAdd={() => editor.openNew()}
        onRefresh={refresh}
        loading={loading}
      />

      {error && <Notice tone="error">{error}</Notice>}
      {!data && !error && <p className="mt-5 text-stone-600">Loading room types…</p>}

      {data && (
        <DataTable
          columns={columns}
          rows={data.roomTypes}
          loading={loading}
          empty="No room types yet. Add your first room type."
          onEdit={(t) => {
            const { id, ...rest } = t;
            void id;
            editor.openEdit(t, rest);
          }}
          onDelete={del.ask}
        />
      )}

      {editor.open && (
        <FormModal
          title={editor.isNew ? "Add room type" : "Edit room type"}
          onClose={editor.close}
          onSubmit={submit}
          busy={busy}
          error={editor.error}
        >
          <Field label="Name" span>
            <input value={editor.form.name} onChange={editor.set("name")} className={inputClass} placeholder="Deluxe, Family…" />
          </Field>
          <Field label="Capacity (guests)">
            <input type="number" min={1} step={1} value={editor.form.capacity} onChange={editor.set("capacity")} className={inputClass} />
          </Field>
          <Field label="Bed type">
            <select value={editor.form.bedType} onChange={editor.set("bedType")} className={inputClass}>
              {BED_TYPES.map((b) => (
                <option key={b.value} value={b.value}>{b.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Amenities" hint="Separate with commas, for example: Wi-Fi, Air conditioning, Balcony" span>
            <input value={editor.form.amenities} onChange={editor.set("amenities")} className={inputClass} />
          </Field>
          <Field label="Description" span>
            <textarea rows={3} value={editor.form.description} onChange={editor.set("description")} className={inputClass} />
          </Field>
        </FormModal>
      )}

      {del.row && (
        <ConfirmDelete
          title="Delete room type"
          error={del.error}
          busy={busy}
          onCancel={del.cancel}
          onConfirm={() => del.confirm((t) => deleteRoomType(t.id), "Room type deleted.")}
        >
          Delete <strong>{del.row.name}</strong>? A room type that has rooms, rate plans or discounts cannot be deleted.
        </ConfirmDelete>
      )}
    </div>
  );
}
