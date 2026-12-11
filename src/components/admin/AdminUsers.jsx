import { useEffect, useState } from "react";
import {
  createUser,
  getAuditLog,
  getUsers,
  resetPassword,
  revealPrivate,
  setUserActive,
  updateUser,
} from "../../services/userService";
import { getCashSummary } from "../../services/paymentService";
import { useAuth } from "../../hooks/useAuth";
import { money } from "../../utils/money";
import { errorMessage } from "../../utils/errors";
import { maskId } from "../../utils/permissions";
import RoleBadge from "../RoleBadge";
import PrivateField from "../PrivateField";
import UserForm from "./UserForm";
import { accentButton, inputClass } from "../ui";

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState(null);
  const [audit, setAudit] = useState([]);
  const [cash, setCash] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [version, setVersion] = useState(0);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [viewingId, setViewingId] = useState(null);
  const [mode, setMode] = useState(null); // "new", "edit" or null
  const [saving, setSaving] = useState(false);
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([getUsers(), getAuditLog(), getCashSummary()])
      .then(([list, log, summary]) => {
        if (cancelled) return;
        setUsers(list);
        setAudit(log);
        setCash(summary);
      })
      .catch((e) => {
        if (!cancelled) setError(errorMessage(e, "Could not load the user list."));
      });
    return () => { cancelled = true; };
  }, [version]);

  const viewing = users?.find((u) => u.id === viewingId) ?? null;
  const isMe = viewing?.email.toLowerCase() === me.email.toLowerCase();
  const cashRow = viewing ? cash?.byStaff?.find((row) => row.id === viewing.id) : null;

  const run = async (action, okMessage) => {
    setSaving(true);
    setError("");
    try {
      await action();
      setNotice(okMessage);
      setVersion((v) => v + 1);
      return true;
    } catch (e) {
      setNotice("");
      setError(errorMessage(e, "That did not work. Try again."));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const saveForm = async (data) => {
    const ok = await run(
      () => (mode === "new" ? createUser(data) : updateUser(viewing.id, data)),
      mode === "new" ? "Person added." : "Details saved.",
    );
    if (ok) setMode(null);
  };

  const toggleActive = () => {
    if (viewing.active && !window.confirm(`Deactivate ${viewing.name}? They will not be able to log in.`)) return;
    run(() => setUserActive(viewing.id, !viewing.active), viewing.active ? "Account deactivated." : "Account activated.");
  };

  const doReset = async () => {
    if (newPassword.length < 8) {
      setError("The password needs at least 8 characters.");
      return;
    }
    const ok = await run(() => resetPassword(viewing.id, newPassword), "Password reset. Give it to the person privately.");
    if (ok) setNewPassword("");
  };

  const reveal = (label) => {
    revealPrivate(viewing.id, label)
      .then(() => setVersion((v) => v + 1))
      .catch(() => {});
  };

  const shown = users?.filter((u) => {
    const matchesRole = roleFilter === "ALL" || u.role === roleFilter;
    const text = `${u.name} ${u.email} ${u.position}`.toLowerCase();
    return matchesRole && text.includes(search.toLowerCase());
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold text-jungle">Staff and users</h2>
        <button onClick={() => { setMode("new"); setViewingId(null); setNotice(""); }} className={accentButton}>
          Add person
        </button>
      </div>

      {notice && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      {mode === "new" && (
        <div className="mt-5">
          <UserForm key="new" isNew saving={saving} onSave={saveForm} onCancel={() => setMode(null)} />
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email or job"
          aria-label="Search people"
          className="min-w-64 flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
        />
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          aria-label="Filter by role"
          className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
        >
          <option value="ALL">All roles</option>
          <option value="ADMIN">Admin</option>
          <option value="STAFF">Staff</option>
          <option value="USER">Guests</option>
        </select>
      </div>

      {!users && !error && <p className="mt-5 text-stone-600">Loading people…</p>}

      {shown && (
        <div className="mt-5 grid gap-6 lg:grid-cols-[3fr_2fr]">
          <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-stone-200">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead className="border-b border-stone-200 text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {shown.map((u) => (
                  <tr key={u.id} className={u.id === viewingId ? "bg-stone-50" : ""}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-stone-800">{u.name}</p>
                      <p className="text-xs text-stone-500">{u.position ? `${u.position} · ` : ""}{u.email}</p>
                    </td>
                    <td className="px-4 py-3"><RoleBadge role={u.role} /></td>
                    <td className="px-4 py-3">
                      <span className={u.active ? "text-green-700" : "text-stone-500"}>{u.active ? "Active" : "Deactivated"}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => { setViewingId(u.id); setMode(null); setNotice(""); setNewPassword(""); }}
                        className="font-semibold text-moss"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
                {shown.length === 0 && (
                  <tr><td colSpan={4} className="px-4 py-6 text-center text-stone-500">No one matches your search.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <aside aria-label="Person details">
            {!viewing && mode !== "new" && (
              <p className="rounded-2xl bg-white p-6 text-sm text-stone-600 ring-1 ring-stone-200">
                Choose View on a row to see a person's details.
              </p>
            )}

            {viewing && mode === "edit" && (
              <UserForm
                key={`edit-${viewing.id}`}
                initial={viewing}
                lockRole={isMe}
                lockEmail={isMe}
                saving={saving}
                onSave={saveForm}
                onCancel={() => setMode(null)}
              />
            )}

            {viewing && mode !== "edit" && (
              <div className="rounded-2xl bg-white p-5 ring-1 ring-stone-200">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-jungle">{viewing.name}</h3>
                    <p className="text-sm text-stone-600">{viewing.position || "No job title"} · {viewing.email}</p>
                  </div>
                  <RoleBadge role={viewing.role} />
                </div>

                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                  <p className="text-sm font-semibold text-amber-900">Private information</p>
                  <p className="mt-1 text-xs text-stone-600">Each time you click Show, it is written to the activity log.</p>
                  <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                    <PrivateField label="Phone" value={viewing.phone} onReveal={reveal} />
                    <PrivateField label="Date of birth" value={viewing.dateOfBirth} onReveal={reveal} />
                    <PrivateField label="National ID" value={viewing.nationalId} mask={maskId(viewing.nationalId)} onReveal={reveal} />
                    <PrivateField label="Salary" value={viewing.salary === "" ? "" : `$${viewing.salary} per month`} onReveal={reveal} />
                    <div className="sm:col-span-2">
                      <PrivateField label="Home address" value={viewing.address} onReveal={reveal} />
                    </div>
                    <PrivateField label="Emergency contact" value={viewing.emergencyName} onReveal={reveal} />
                    <PrivateField label="Emergency phone" value={viewing.emergencyPhone} onReveal={reveal} />
                  </dl>
                </div>

                {cashRow && viewing.role !== "USER" && (
                  <div className="mt-5 rounded-xl bg-stone-50 p-4 text-sm">
                    <p className="font-semibold text-stone-800">Cash handling</p>
                    <p className="mt-1 text-stone-600">
                      Collected {money(cashRow.collected)} · Handed over {money(cashRow.handedOver)} · Holding{" "}
                      <span className={cashRow.withStaff > 0 ? "font-semibold text-amber-800" : ""}>{money(cashRow.withStaff)}</span>
                    </p>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap gap-3">
                  <button onClick={() => setMode("edit")} className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-100">
                    Edit
                  </button>
                  {!isMe && (
                    <button
                      onClick={toggleActive}
                      disabled={saving}
                      className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-100"
                    >
                      {viewing.active ? "Deactivate" : "Activate"}
                    </button>
                  )}
                </div>

                <div className="mt-5 border-t border-stone-200 pt-4">
                  <label className="text-sm font-medium text-stone-700">
                    Set a new password
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
                      className={inputClass}
                    />
                  </label>
                  <button onClick={doReset} disabled={saving} className="mt-3 rounded-lg bg-jungle px-4 py-2 text-sm font-semibold text-white hover:bg-moss disabled:opacity-60">
                    Reset password
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      <section className="mt-10" aria-label="Activity log">
        <h3 className="font-display text-lg font-bold text-jungle">Activity log</h3>
        <p className="mt-1 text-sm text-stone-600">Who changed or looked at private information. Newest first.</p>
        <ul className="mt-4 divide-y divide-stone-100 rounded-2xl bg-white text-sm ring-1 ring-stone-200">
          {audit.slice(0, 10).map((a) => (
            <li key={a.id} className="flex flex-wrap justify-between gap-2 px-4 py-3">
              <span className="text-stone-800"><strong>{a.actor}</strong> {a.text}</span>
              <time dateTime={a.time} className="text-stone-500">{new Date(a.time).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</time>
            </li>
          ))}
          {audit.length === 0 && <li className="px-4 py-4 text-stone-500">Nothing recorded yet.</li>}
        </ul>
      </section>
    </div>
  );
}
