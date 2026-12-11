import { useEffect, useState } from "react";
import {
  createRoom,
  deleteRoom,
  getRooms,
  updateRoom,
} from "../../services/roomService";
import { accentButton, inputClass } from "../ui";
import StatusBadge from "../StatusBadge";

const emptyRoom = {
  name: "",
  type: "",
  pricePerNight: 0,
  available: true,
  capacity: 2,
  description: "",
  imageUrl: "",
};

export default function AdminRooms() {
  const [rooms, setRooms] = useState(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyRoom);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getRooms()
      .then((data) => {
        if (!cancelled) setRooms(data);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load rooms.");
      });
    return () => {
      cancelled = true;
    };
  }, [version]);

  const startNew = () => {
    setForm(emptyRoom);
    setEditingId("new");
  };
  const startEdit = (room) => {
    const { id, ...rest } = room;
    void id;
    setForm({ ...emptyRoom, ...rest });
    setEditingId(room.id);
  };

  const save = async () => {
    if (!form.name.trim() || form.pricePerNight <= 0) {
      setError("Enter a room name and a price above 0.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const nextStatus = form.available
        ? "AVAILABLE"
        : form.status === "OCCUPIED" || form.status === "CLEANING"
        ? "MAINTENANCE"
        : form.status || "MAINTENANCE";

      const payload = { ...form, status: nextStatus };
      if (editingId === "new") await createRoom(payload);
      else if (editingId !== null) await updateRoom(editingId, payload);
      setEditingId(null);
      setVersion((v) => v + 1);
    } catch {
      setError("The room could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (room) => {
    if (!window.confirm(`Delete ${room.name}?`)) return;
    try {
      await deleteRoom(room.id);
      setVersion((v) => v + 1);
    } catch {
      setError("The room could not be deleted. It may have bookings.");
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-bold text-jungle">Rooms</h2>
        <button onClick={startNew} className={accentButton}>
          Add room
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}

      {editingId !== null && (
        <div className="mt-5 grid gap-4 rounded-2xl bg-white p-5 ring-1 ring-stone-200 md:grid-cols-2">
          <label className="text-sm font-medium text-stone-700">
            Name
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputClass}
            />
          </label>
          <label className="text-sm font-medium text-stone-700">
            Type
            <input
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className={inputClass}
              placeholder="Double, Twin, Family…"
            />
          </label>
          <label className="text-sm font-medium text-stone-700">
            Price per night (USD)
            <input
              type="number"
              min={0}
              value={form.pricePerNight}
              onChange={(e) =>
                setForm({ ...form, pricePerNight: Number(e.target.value) })
              }
              className={inputClass}
            />
          </label>
          <label className="text-sm font-medium text-stone-700">
            Sleeps
            <input
              type="number"
              min={1}
              value={form.capacity ?? 2}
              onChange={(e) =>
                setForm({ ...form, capacity: Number(e.target.value) })
              }
              className={inputClass}
            />
          </label>
          <label className="text-sm font-medium text-stone-700 md:col-span-2">
            Image URL
            <input
              value={form.imageUrl ?? ""}
              placeholder="/assets/photo_6_2026-12-11_11-41-43.jpg"
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              className={inputClass}
            />
          </label>
          <label className="text-sm font-medium text-stone-700 md:col-span-2">
            Description
            <textarea
              rows={3}
              value={form.description ?? ""}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className={inputClass}
            />
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-stone-700">
            <input
              type="checkbox"
              checked={form.available}
              onChange={(e) =>
                setForm({ ...form, available: e.target.checked })
              }
            />
            Available for booking
          </label>
          <div className="flex justify-end gap-3 md:col-span-2">
            <button
              onClick={() => setEditingId(null)}
              className="rounded-lg px-4 py-2.5 text-sm font-semibold text-stone-600"
            >
              Cancel
            </button>
            <button onClick={save} disabled={saving} className={accentButton}>
              {saving ? "Saving…" : "Save room"}
            </button>
          </div>
        </div>
      )}

      {!rooms && !error && (
        <p className="mt-5 text-stone-600">Loading rooms…</p>
      )}

      {rooms && (
        <>
          <div className="mt-5 space-y-3 md:hidden">
            {rooms.map((r) => (
              <div
                key={r.id}
                className="space-y-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-stone-900">{r.name}</p>
                    <p className="text-xs text-stone-500">
                      {r.type} · ${r.pricePerNight}/night
                    </p>
                  </div>
                  <StatusBadge
                    status={
                      r.status || (r.available ? "AVAILABLE" : "MAINTENANCE")
                    }
                  />
                </div>
                <div className="flex justify-end gap-4 border-t border-stone-100 pt-2 text-xs">
                  <button
                    onClick={() => startEdit(r)}
                    className="font-semibold text-moss"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => remove(r)}
                    className="font-semibold text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
            {rooms.length === 0 && (
              <div className="rounded-xl border border-stone-200 bg-white px-4 py-6 text-center text-sm text-stone-500">
                No rooms yet. Add your first room.
              </div>
            )}
          </div>

          <div className="mt-5 hidden overflow-x-auto rounded-2xl bg-white ring-1 ring-stone-200 md:block">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="border-b border-stone-200 text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {rooms.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-medium text-stone-800">
                      {r.name}
                    </td>
                    <td className="px-4 py-3 text-stone-600">{r.type}</td>
                    <td className="px-4 py-3 text-stone-600">
                      ${r.pricePerNight}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        status={
                          r.status ||
                          (r.available ? "AVAILABLE" : "MAINTENANCE")
                        }
                      />
                    </td>
                    <td className="space-x-3 px-4 py-3 text-right">
                      <button
                        onClick={() => startEdit(r)}
                        className="font-semibold text-moss"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => remove(r)}
                        className="font-semibold text-red-700"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {rooms.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-6 text-center text-stone-500"
                    >
                      No rooms yet. Add your first room.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
