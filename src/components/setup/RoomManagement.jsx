import { useMemo, useState } from "react";
import {
  createHotelRoom,
  deleteHotelRoom,
  getHotelRooms,
  getHotels,
  getRoomTypes,
  updateHotelRoom,
} from "../../services/hotelSetupService";
import { useAction, useDelete, useEditor, useResource } from "../../hooks/useCrud";
import { ROOM_STATUSES } from "../../data/setupEnums";
import { inputClass } from "../ui";
import StatusBadge from "../StatusBadge";
import Field from "./Field";
import PageHeader from "./PageHeader";
import DataTable from "./DataTable";
import FormModal from "./FormModal";
import ConfirmDelete from "./ConfirmDelete";
import Notice from "./Notice";

const empty = { hotel_id: "", room_type_id: "", roomNo: "", floor: 1, status: "AVAILABLE" };

const loadAll = async () => {
  const [rooms, hotels, roomTypes] = await Promise.all([getHotelRooms(), getHotels(), getRoomTypes()]);
  return { rooms, hotels, roomTypes };
};

export default function RoomManagement() {
  const { data, error, loading, refresh } = useResource(loadAll);
  const { run, busy } = useAction(refresh);
  const editor = useEditor(empty);
  const del = useDelete(run);
  const [filters, setFilters] = useState({ hotel: "", status: "", search: "" });

  const hotelName = (id) => data.hotels.find((h) => h.id === id)?.name ?? "—";
  const typeName = (id) => data.roomTypes.find((t) => t.id === id)?.name ?? "—";

  const shown = useMemo(() => {
    if (!data) return [];
    const q = filters.search.trim().toLowerCase();
    return data.rooms
      .filter((r) => !filters.hotel || String(r.hotel_id) === filters.hotel)
      .filter((r) => !filters.status || r.status === filters.status)
      .filter((r) => !q || r.roomNo.toLowerCase().includes(q))
      .sort((a, b) => a.roomNo.localeCompare(b.roomNo, undefined, { numeric: true }));
  }, [data, filters]);

  const missingParents = data && (data.hotels.length === 0 || data.roomTypes.length === 0);

  const startNew = () =>
    editor.openNew({
      ...empty,
      hotel_id: data.hotels.length === 1 ? String(data.hotels[0].id) : "",
    });

  const submit = async () => {
    editor.setError("");
    const result = await run(
      () => (editor.isNew ? createHotelRoom(editor.form) : updateHotelRoom(editor.id, editor.form)),
      editor.isNew ? "Room created." : "Room updated."
    );
    if (result.ok) editor.close();
    else editor.setError(result.error);
  };

  const columns = [
    { key: "roomNo", header: "Room", primary: true, render: (r) => `Room ${r.roomNo}` },
    { key: "hotel", header: "Hotel", render: (r) => hotelName(r.hotel_id) },
    { key: "type", header: "Room type", render: (r) => typeName(r.room_type_id) },
    { key: "floor", header: "Floor" },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ];

  const filterClass = `${inputClass} mt-0 w-full sm:w-auto`;

  return (
    <div>
      <PageHeader
        title="Room management"
        description="Physical rooms: room number, floor, hotel, room type and current condition."
        addLabel="Add room"
        onAdd={startNew}
        disabled={!data || missingParents}
        onRefresh={refresh}
        loading={loading}
      />

      {error && <Notice tone="error">{error}</Notice>}
      {missingParents && (
        <Notice tone="warn">Add at least one hotel and one room type before adding rooms.</Notice>
      )}
      {!data && !error && <p className="mt-5 text-stone-600">Loading rooms…</p>}

      {data && (
        <>
          <div className="mt-5 grid gap-2 sm:flex sm:flex-wrap sm:items-center">
            <input
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search room number"
              aria-label="Search room number"
              className={filterClass}
            />
            <select
              value={filters.hotel}
              onChange={(e) => setFilters({ ...filters, hotel: e.target.value })}
              aria-label="Filter by hotel"
              className={filterClass}
            >
              <option value="">All hotels</option>
              {data.hotels.map((h) => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </select>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              aria-label="Filter by status"
              className={filterClass}
            >
              <option value="">All statuses</option>
              {ROOM_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <span className="text-sm text-stone-500">
              {shown.length} of {data.rooms.length} rooms
            </span>
          </div>

          <DataTable
            columns={columns}
            rows={shown}
            loading={loading}
            empty={data.rooms.length ? "No rooms match these filters." : "No rooms yet. Add your first room."}
            onEdit={(r) => {
              const { id, ...rest } = r;
              void id;
              editor.openEdit(r, { ...rest, hotel_id: String(r.hotel_id), room_type_id: String(r.room_type_id) });
            }}
            onDelete={del.ask}
          />
        </>
      )}

      {editor.open && data && (
        <FormModal
          title={editor.isNew ? "Add room" : "Edit room"}
          onClose={editor.close}
          onSubmit={submit}
          busy={busy}
          error={editor.error}
        >
          <Field label="Hotel">
            <select value={editor.form.hotel_id} onChange={editor.set("hotel_id")} className={inputClass}>
              <option value="">Choose a hotel</option>
              {data.hotels.map((h) => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Room type">
            <select value={editor.form.room_type_id} onChange={editor.set("room_type_id")} className={inputClass}>
              <option value="">Choose a room type</option>
              {data.roomTypes.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Room number">
            <input value={editor.form.roomNo} onChange={editor.set("roomNo")} className={inputClass} placeholder="101" />
          </Field>
          <Field label="Floor" hint="0 is the ground floor">
            <input type="number" min={0} step={1} value={editor.form.floor} onChange={editor.set("floor")} className={inputClass} />
          </Field>
          <Field label="Status" span>
            <select value={editor.form.status} onChange={editor.set("status")} className={inputClass}>
              {ROOM_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </Field>
        </FormModal>
      )}

      {del.row && (
        <ConfirmDelete
          title="Delete room"
          error={del.error}
          busy={busy}
          onCancel={del.cancel}
          onConfirm={() => del.confirm((r) => deleteHotelRoom(r.id), "Room deleted.")}
        >
          Delete <strong>room {del.row.roomNo}</strong>? An occupied room cannot be deleted.
        </ConfirmDelete>
      )}
    </div>
  );
}
