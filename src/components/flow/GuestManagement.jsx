import { useMemo, useState } from "react";
import { createGuest, deleteGuest, getGuests, getReservations, updateGuest } from "../../services/flowService";
import { getUsers } from "../../services/userService";
import { useAuth } from "../../hooks/useAuth";
import { useAction, useDelete, useEditor, useResource } from "../../hooks/useCrud";
import { ID_TYPES, labelOf } from "../../data/setupEnums";
import { inputClass } from "../ui";
import Field from "../setup/Field";
import PageHeader from "../setup/PageHeader";
import DataTable from "../setup/DataTable";
import FormModal from "../setup/FormModal";
import ConfirmDelete from "../setup/ConfirmDelete";
import Notice from "../setup/Notice";

const empty = { full_name: "", email: "", phone: "", id_type: "", id_number: "", country: "", user_id: "" };

// Users are only readable by admins; staff just do not see the "linked account" field.
const loadAllFor = (isAdmin) => async () => {
  const [guests, reservations, users] = await Promise.all([
    getGuests(),
    getReservations(),
    isAdmin ? getUsers() : Promise.resolve([]),
  ]);
  return { guests, reservations, users };
};
const loadAdmin = loadAllFor(true);
const loadStaff = loadAllFor(false);

// Table "guests".
export default function GuestManagement() {
  const { isAdmin } = useAuth();
  const { data, error, loading, refresh } = useResource(isAdmin ? loadAdmin : loadStaff);
  const { run, busy } = useAction(refresh);
  const editor = useEditor(empty);
  const del = useDelete(run);
  const [search, setSearch] = useState("");

  const stays = (id) => data.reservations.filter((b) => b.guest_id === id).length;

  const shown = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.guests.filter(
      (g) =>
        !q ||
        [g.full_name, g.email, g.phone, g.id_number, g.country].some((v) => String(v ?? "").toLowerCase().includes(q))
    );
  }, [data, search]);

  const submit = async () => {
    editor.setError("");
    const result = await run(
      () => (editor.isNew ? createGuest(editor.form) : updateGuest(editor.id, editor.form)),
      editor.isNew ? "Guest added." : "Guest updated."
    );
    if (result.ok) editor.close();
    else editor.setError(result.error);
  };

  const userName = (id) => data.users.find((u) => u.id === id)?.email ?? "—";

  const columns = [
    { key: "full_name", header: "Guest", primary: true },
    { key: "contact", header: "Contact", render: (g) => [g.phone, g.email].filter(Boolean).join(" · ") || "—" },
    {
      key: "id",
      header: "ID",
      render: (g) => (g.id_number ? `${labelOf(ID_TYPES, g.id_type)} ${g.id_number}` : "—"),
    },
    { key: "country", header: "Country" },
    { key: "stays", header: "Reservations", render: (g) => stays(g.id) },
    ...(isAdmin ? [{ key: "user", header: "Account", render: (g) => (g.user_id ? userName(g.user_id) : "Walk-in") }] : []),
  ];

  return (
    <div>
      <PageHeader
        title="Guest records"
        description="Everyone who has stayed or booked. A guest can be linked to a website account or be a walk-in."
        addLabel="Add guest"
        onAdd={() => editor.openNew(empty)}
        disabled={!data}
        onRefresh={refresh}
        loading={loading}
      />
      {error && <Notice tone="error">{error}</Notice>}
      {!data && !error && <p className="mt-5 text-stone-600">Loading guests…</p>}

      {data && (
        <>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, email, ID, country"
              aria-label="Search guests"
              className={`${inputClass} mt-0 sm:max-w-sm`}
            />
            <span className="text-sm text-stone-500">{shown.length} of {data.guests.length} guests</span>
          </div>
          <DataTable
            columns={columns}
            rows={shown}
            loading={loading}
            empty={data.guests.length ? "No guests match your search." : "No guests yet."}
            onEdit={(g) => editor.openEdit(g, { ...empty, ...g, user_id: g.user_id ? String(g.user_id) : "" })}
            onDelete={isAdmin ? del.ask : undefined}
          />
        </>
      )}

      {editor.open && data && (
        <FormModal
          title={editor.isNew ? "Add guest" : "Edit guest"}
          onClose={editor.close}
          onSubmit={submit}
          busy={busy}
          error={editor.error}
        >
          <Field label="Full name" span>
            <input value={editor.form.full_name} onChange={editor.set("full_name")} className={inputClass} />
          </Field>
          <Field label="Phone">
            <input value={editor.form.phone} onChange={editor.set("phone")} className={inputClass} />
          </Field>
          <Field label="Email">
            <input type="email" value={editor.form.email} onChange={editor.set("email")} className={inputClass} />
          </Field>
          <Field label="ID type">
            <select value={editor.form.id_type} onChange={editor.set("id_type")} className={inputClass}>
              <option value="">None</option>
              {ID_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </Field>
          <Field label="ID number">
            <input value={editor.form.id_number} onChange={editor.set("id_number")} className={inputClass} />
          </Field>
          <Field label="Country" span={!isAdmin}>
            <input value={editor.form.country} onChange={editor.set("country")} className={inputClass} />
          </Field>
          {isAdmin && (
            <Field label="Linked website account" hint="Leave empty for a walk-in guest">
              <select value={editor.form.user_id} onChange={editor.set("user_id")} className={inputClass}>
                <option value="">No account</option>
                {data.users.map((u) => (
                  <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                ))}
              </select>
            </Field>
          )}
        </FormModal>
      )}

      {del.row && (
        <ConfirmDelete
          title="Delete guest"
          error={del.error}
          busy={busy}
          onCancel={del.cancel}
          onConfirm={() => del.confirm((g) => deleteGuest(g.id), "Guest deleted.")}
        >
          Delete <strong>{del.row.full_name}</strong>? A guest with reservations cannot be deleted.
        </ConfirmDelete>
      )}
    </div>
  );
}
