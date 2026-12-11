import { useState } from "react";
import { getRoles, getUserRoles, setUserRoles } from "../../services/flowService";
import { getUsers } from "../../services/userService";
import { useAction, useEditor, useResource } from "../../hooks/useCrud";
import { inputClass } from "../ui";
import Field from "../setup/Field";
import PageHeader from "../setup/PageHeader";
import DataTable from "../setup/DataTable";
import FormModal from "../setup/FormModal";
import Notice from "../setup/Notice";
import Chips from "../setup/Chips";

const loadAll = async () => {
  const [users, roles, links] = await Promise.all([getUsers(), getRoles(), getUserRoles()]);
  return { users, roles, links };
};

// Table "user_roles": which roles each account holds.
export default function UserRoles() {
  const { data, error, loading, refresh } = useResource(loadAll);
  const { run, busy } = useAction(refresh);
  const editor = useEditor({ roleIds: [] });
  const [search, setSearch] = useState("");

  const rolesOf = (uid) =>
    data.links
      .filter((l) => l.user_id === uid)
      .map((l) => data.roles.find((r) => r.id === l.role_id)?.name)
      .filter(Boolean);

  const toggle = (rid) =>
    editor.setForm((f) => ({
      roleIds: f.roleIds.includes(rid) ? f.roleIds.filter((x) => x !== rid) : [...f.roleIds, rid],
    }));

  const submit = async () => {
    editor.setError("");
    const result = await run(() => setUserRoles(editor.id, editor.form.roleIds), "Roles saved.");
    if (result.ok) editor.close();
    else editor.setError(result.error);
  };

  const q = search.trim().toLowerCase();
  const shown = data
    ? data.users.filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
    : [];
  const editingUser = data?.users.find((u) => u.id === editor.id);

  const columns = [
    { key: "name", header: "Name", primary: true },
    { key: "email", header: "Email" },
    { key: "roles", header: "Roles", render: (u) => <Chips items={rolesOf(u.id)} empty="No role" /> },
    { key: "active", header: "Account", render: (u) => (u.active ? "Active" : "Deactivated") },
  ];

  return (
    <div>
      <PageHeader
        title="User roles"
        description="Choose the roles each account holds. Staff pages follow the highest of ADMIN, STAFF and USER."
        onRefresh={refresh}
        loading={loading}
      />
      {error && <Notice tone="error">{error}</Notice>}
      {!data && !error && <p className="mt-5 text-stone-600">Loading users…</p>}
      {data && (
        <>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email"
            aria-label="Search users"
            className={`${inputClass} sm:max-w-xs`}
          />
          <DataTable
            columns={columns}
            rows={shown}
            loading={loading}
            empty="No users match."
            extraActions={(u) => (
              <button
                type="button"
                className="font-semibold text-moss hover:underline"
                onClick={() =>
                  editor.openEdit(u, {
                    roleIds: data.links.filter((l) => l.user_id === u.id).map((l) => l.role_id),
                  })
                }
              >
                Change roles
              </button>
            )}
          />
        </>
      )}

      {editor.open && data && (
        <FormModal
          title={`Roles of ${editingUser?.name ?? "user"}`}
          onClose={editor.close}
          onSubmit={submit}
          busy={busy}
          error={editor.error}
        >
          <Field label="Roles" span>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {data.roles.map((r) => {
                const on = editor.form.roleIds.includes(r.id);
                return (
                  <label
                    key={r.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 ${
                      on ? "bg-emerald-50 ring-moss" : "bg-white ring-stone-200 hover:bg-stone-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => toggle(r.id)}
                      className="mt-1 h-4 w-4 shrink-0 accent-[#2f5d50]"
                    />
                    <span className="text-sm">
                      <span className="block font-semibold text-stone-900">{r.name}</span>
                      <span className="block text-xs text-stone-500">{r.description || "—"}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </Field>
        </FormModal>
      )}
    </div>
  );
}
