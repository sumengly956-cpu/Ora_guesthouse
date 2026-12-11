import { useState } from "react";
import {
  createRole,
  deleteRole,
  getPermissions,
  getRolePermissions,
  getRoles,
  getUserRoles,
  setRolePermissions,
  updateRole,
} from "../../services/flowService";
import { useAction, useDelete, useEditor, useResource } from "../../hooks/useCrud";
import { inputClass } from "../ui";
import Field from "../setup/Field";
import PageHeader from "../setup/PageHeader";
import DataTable from "../setup/DataTable";
import FormModal from "../setup/FormModal";
import ConfirmDelete from "../setup/ConfirmDelete";
import Notice from "../setup/Notice";
import Chips from "../setup/Chips";

const empty = { name: "", description: "", permissionIds: [] };

const loadAll = async () => {
  const [roles, permissions, links, userRoles] = await Promise.all([
    getRoles(),
    getPermissions(),
    getRolePermissions(),
    getUserRoles(),
  ]);
  return { roles, permissions, links, userRoles };
};

const SystemTag = () => (
  <span className="ml-2 rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600">System</span>
);

// Table "roles" + "role_permissions": which permissions each role has.
export default function RoleManagement() {
  const { data, error, loading, refresh } = useResource(loadAll);
  const { run, busy } = useAction(refresh);
  const editor = useEditor(empty);
  const del = useDelete(run);
  const [editing, setEditing] = useState(null);

  const permsOf = (roleId) =>
    data.links
      .filter((l) => l.role_id === roleId)
      .map((l) => data.permissions.find((p) => p.id === l.permission_id)?.name)
      .filter(Boolean);

  const togglePermission = (pid) =>
    editor.setForm((f) => ({
      ...f,
      permissionIds: f.permissionIds.includes(pid)
        ? f.permissionIds.filter((x) => x !== pid)
        : [...f.permissionIds, pid],
    }));

  const submit = async () => {
    editor.setError("");
    const result = await run(
      async () => {
        const saved = editor.isNew
          ? await createRole(editor.form)
          : await updateRole(editor.id, editor.form);
        await setRolePermissions(saved?.id ?? editor.id, editor.form.permissionIds);
      },
      editor.isNew ? "Role created." : "Role updated."
    );
    if (result.ok) editor.close();
    else editor.setError(result.error);
  };

  const columns = [
    {
      key: "name",
      header: "Role",
      primary: true,
      render: (r) => (
        <>
          {r.name}
          {r.is_system && <SystemTag />}
        </>
      ),
    },
    { key: "description", header: "Description", render: (r) => r.description || "—" },
    { key: "permissions", header: "Permissions", render: (r) => <Chips items={permsOf(r.id)} /> },
    {
      key: "users",
      header: "Users",
      render: (r) => data.userRoles.filter((l) => l.role_id === r.id).length,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Roles"
        description="A role is a named set of permissions. System roles can change permissions but cannot be renamed or deleted."
        addLabel="Add role"
        onAdd={() => editor.openNew(empty)}
        disabled={!data}
        onRefresh={refresh}
        loading={loading}
      />

      {error && <Notice tone="error">{error}</Notice>}
      {!data && !error && <p className="mt-5 text-stone-600">Loading roles…</p>}

      {data && (
        <DataTable
          columns={columns}
          rows={data.roles}
          loading={loading}
          empty="No roles yet."
          onEdit={(r) => {
            setEditing(r);
            editor.openEdit(r, {
              name: r.name,
              description: r.description ?? "",
              permissionIds: data.links.filter((l) => l.role_id === r.id).map((l) => l.permission_id),
            });
          }}
          onDelete={(r) => del.ask(r)}
        />
      )}

      {editor.open && data && (
        <FormModal
          title={editor.isNew ? "Add role" : "Edit role"}
          onClose={editor.close}
          onSubmit={submit}
          busy={busy}
          error={editor.error}
          wide
        >
          <Field label="Role name" hint={!editor.isNew && editing?.is_system ? "System roles cannot be renamed" : "Letters, numbers, underscore"}>
            <input
              value={editor.form.name}
              onChange={editor.set("name")}
              disabled={!editor.isNew && editing?.is_system}
              className={`${inputClass} disabled:bg-stone-100`}
              placeholder="NIGHT_AUDITOR"
            />
          </Field>
          <Field label="Description">
            <input value={editor.form.description} onChange={editor.set("description")} className={inputClass} />
          </Field>
          <fieldset className="sm:col-span-2">
            <legend className="text-sm font-medium text-stone-700">
              Permissions ({editor.form.permissionIds.length} of {data.permissions.length})
            </legend>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {data.permissions.map((p) => {
                const on = editor.form.permissionIds.includes(p.id);
                return (
                  <li key={p.id}>
                    <label
                      className={`flex cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 ${
                        on ? "bg-emerald-50 ring-moss" : "bg-white ring-stone-200 hover:bg-stone-50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => togglePermission(p.id)}
                        className="mt-1 h-4 w-4 shrink-0 accent-[#2f5d50]"
                      />
                      <span className="min-w-0 text-sm">
                        <span className="block font-semibold text-stone-900">{p.name}</span>
                        <span className="block text-xs text-stone-500">{p.description || "—"}</span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        </FormModal>
      )}

      {del.row && (
        <ConfirmDelete
          title="Delete role"
          error={del.error}
          busy={busy}
          onCancel={del.cancel}
          onConfirm={() => del.confirm((r) => deleteRole(r.id), "Role deleted.")}
        >
          Delete the role <strong>{del.row.name}</strong>? A system role, or a role that users still have, cannot be deleted.
        </ConfirmDelete>
      )}
    </div>
  );
}
