import { createHotel, deleteHotel, getDiscounts, getHotelRooms, getHotels, updateHotel } from "../../services/hotelSetupService";
import { useAction, useDelete, useEditor, useResource } from "../../hooks/useCrud";
import { inputClass } from "../ui";
import Field from "./Field";
import PageHeader from "./PageHeader";
import DataTable from "./DataTable";
import FormModal from "./FormModal";
import ConfirmDelete from "./ConfirmDelete";
import Notice from "./Notice";

const empty = { name: "", address: "", city: "", phone: "", checkInTime: "14:00", checkOutTime: "12:00" };

const loadAll = async () => {
  const [hotels, rooms, discounts] = await Promise.all([getHotels(), getHotelRooms(), getDiscounts()]);
  return { hotels, rooms, discounts };
};

export default function HotelManagement() {
  const { data, error, loading, refresh } = useResource(loadAll);
  const { run, busy } = useAction(refresh);
  const editor = useEditor(empty);
  const del = useDelete(run);

  const count = (list, hotel) => list.filter((x) => x.hotel_id === hotel.id).length;

  const submit = async () => {
    editor.setError("");
    const result = await run(
      () => (editor.isNew ? createHotel(editor.form) : updateHotel(editor.id, editor.form)),
      editor.isNew ? "Hotel created." : "Hotel updated."
    );
    if (result.ok) editor.close();
    else editor.setError(result.error);
  };

  const columns = [
    { key: "name", header: "Hotel", primary: true },
    { key: "address", header: "Address", render: (h) => `${h.address}, ${h.city}` },
    { key: "phone", header: "Phone" },
    { key: "checkInTime", header: "Check-in" },
    { key: "checkOutTime", header: "Check-out" },
    { key: "rooms", header: "Rooms", render: (h) => count(data.rooms, h) },
    { key: "discounts", header: "Discounts", render: (h) => count(data.discounts, h) },
  ];

  return (
    <div>
      <PageHeader
        title="Hotel management"
        description="Hotel details and the standard check-in and check-out times."
        addLabel="Add hotel"
        onAdd={() => editor.openNew()}
        onRefresh={refresh}
        loading={loading}
      />

      {error && <Notice tone="error">{error}</Notice>}
      {!data && !error && <p className="mt-5 text-stone-600">Loading hotels…</p>}

      {data && (
        <DataTable
          columns={columns}
          rows={data.hotels}
          loading={loading}
          empty="No hotels yet. Add your first hotel."
          onEdit={(h) => {
            const { id, ...rest } = h;
            void id;
            editor.openEdit(h, rest);
          }}
          onDelete={del.ask}
        />
      )}

      {editor.open && (
        <FormModal
          title={editor.isNew ? "Add hotel" : "Edit hotel"}
          onClose={editor.close}
          onSubmit={submit}
          busy={busy}
          error={editor.error}
        >
          <Field label="Name" span>
            <input value={editor.form.name} onChange={editor.set("name")} className={inputClass} />
          </Field>
          <Field label="Address" span>
            <input value={editor.form.address} onChange={editor.set("address")} className={inputClass} />
          </Field>
          <Field label="City">
            <input value={editor.form.city} onChange={editor.set("city")} className={inputClass} />
          </Field>
          <Field label="Phone">
            <input value={editor.form.phone} onChange={editor.set("phone")} className={inputClass} inputMode="tel" />
          </Field>
          <Field label="Check-in time">
            <input type="time" value={editor.form.checkInTime} onChange={editor.set("checkInTime")} className={inputClass} />
          </Field>
          <Field label="Check-out time">
            <input type="time" value={editor.form.checkOutTime} onChange={editor.set("checkOutTime")} className={inputClass} />
          </Field>
        </FormModal>
      )}

      {del.row && (
        <ConfirmDelete
          title="Delete hotel"
          error={del.error}
          busy={busy}
          onCancel={del.cancel}
          onConfirm={() => del.confirm((h) => deleteHotel(h.id), "Hotel deleted.")}
        >
          Delete <strong>{del.row.name}</strong>? A hotel that still has rooms or discounts cannot be deleted.
        </ConfirmDelete>
      )}
    </div>
  );
}
