import { useState } from "react";
import {
  createPermission,
  deletePermission,
  getPermissions,
  getRolePermissions,
  getRoles,
  updatePermission,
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

const empty = { name: "", description: "" };

const loadAll = async () => {
  const [permissions, roles, links] = await Promise.all([getPermissions(), getRoles(), getRolePermissions()]);
  return { permissions, roles, links };
};

// Table "permissions".
export default function PermissionManagement() {
  const { data, error, loading, refresh } = useResource(loadAll);
  const { run, busy } = useAction(refresh);
  const editor = useEditor(empty);
  const del = useDelete(run);
  const [editing, setEditing] = useState(null);

  const rolesOf = (pid) =>
    data.links
      .filter((l) => l.permission_id === pid)
      .map((l) => data.roles.find((r) => r.id === l.role_id)?.name)
      .filter(Boolean);

  const submit = async () => {
    editor.setError("");
    const result = await run(
      () => (editor.isNew ? createPermission(editor.form) : updatePermission(editor.id, editor.form)),
      editor.isNew ? "Permission created." : "Permission updated."
    );
    if (result.ok) editor.close();
    else editor.setError(result.error);
  };

  const columns = [
    {
      key: "name",
      header: "Permission",
      primary: true,
      render: (p) => (
        <>
          {p.name}
          {p.is_system && (
            <span className="ml-2 rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600">System</span>
          )}
        </>
      ),
    },
    { key: "description", header: "What it allows", render: (p) => p.description || "—" },
    { key: "roles", header: "Given to roles", render: (p) => <Chips items={rolesOf(p.id)} empty="No role" /> },
  ];

  return (
    <div>
      <PageHeader
        title="Permissions"
        description="The individual things a role can be allowed to do. Tick them for each role in the Roles section."
        addLabel="Add permission"
        onAdd={() => editor.openNew(empty)}
        disabled={!data}
        onRefresh={refresh}
        loading={loading}
      />
      {error && <Notice tone="error">{error}</Notice>}
      {!data && !error && <p className="mt-5 text-stone-600">Loading permissions…</p>}
      {data && (
        <DataTable
          columns={columns}
          rows={data.permissions}
          loading={loading}
          empty="No permissions yet."
          onEdit={(p) => {
            setEditing(p);
            editor.openEdit(p, { name: p.name, description: p.description ?? "" });
          }}
          onDelete={del.ask}
        />
      )}

      {editor.open && (
        <FormModal
          title={editor.isNew ? "Add permission" : "Edit permission"}
          onClose={editor.close}
          onSubmit={submit}
          busy={busy}
          error={editor.error}
        >
          <Field label="Name" hint={!editor.isNew && editing?.is_system ? "System permissions cannot be renamed" : "Capital letters and underscores"}>
            <input
              value={editor.form.name}
              onChange={editor.set("name")}
              disabled={!editor.isNew && editing?.is_system}
              className={`${inputClass} disabled:bg-stone-100`}
              placeholder="EXPORT_REPORTS"
            />
          </Field>
          <Field label="Description">
            <input value={editor.form.description} onChange={editor.set("description")} className={inputClass} />
          </Field>
        </FormModal>
      )}

      {del.row && (
        <ConfirmDelete
          title="Delete permission"
          error={del.error}
          busy={busy}
          onCancel={del.cancel}
          onConfirm={() => del.confirm((p) => deletePermission(p.id), "Permission deleted.")}
        >
          Delete the permission <strong>{del.row.name}</strong>? A system permission, or one a role still has, cannot be deleted.
        </ConfirmDelete>
      )}
    </div>
  );
}
