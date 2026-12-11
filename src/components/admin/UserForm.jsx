import { useState } from "react";
import { accentButton, inputClass } from "../ui";

const blank = {
  name: "",
  email: "",
  role: "STAFF",
  position: "",
  phone: "",
  address: "",
  nationalId: "",
  dateOfBirth: "",
  salary: "",
  emergencyName: "",
  emergencyPhone: "",
  password: "",
};

// Add a person, or edit an existing one (admin only)
export default function UserForm({ initial, isNew, lockRole, lockEmail, saving, onSave, onCancel }) {
  const [form, setForm] = useState({ ...blank, ...initial });
  const [error, setError] = useState("");
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = () => {
    if (!form.name.trim()) return setError("Enter a name.");
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError("Enter a valid email.");
    if (isNew && form.password.length < 8) return setError("The password needs at least 8 characters.");
    setError("");
    onSave(form);
  };

  return (
    <div className="rounded-2xl bg-white p-5 ring-1 ring-stone-200">
      <h3 className="font-display text-lg font-bold text-jungle">{isNew ? "Add a person" : `Edit ${initial.name}`}</h3>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="text-sm font-medium text-stone-700">
          Full name
          <input value={form.name} onChange={set("name")} className={inputClass} />
        </label>
        <label className="text-sm font-medium text-stone-700">
          Email (used to log in)
          <input type="email" value={form.email} onChange={set("email")} disabled={lockEmail} className={`${inputClass} disabled:bg-stone-100`} />
        </label>
        <label className="text-sm font-medium text-stone-700">
          Role
          <select value={form.role} onChange={set("role")} disabled={lockRole} className={`${inputClass} disabled:bg-stone-100`}>
            <option value="STAFF">Staff</option>
            <option value="ADMIN">Admin</option>
            <option value="USER">Guest</option>
          </select>
        </label>
        <label className="text-sm font-medium text-stone-700">
          Job title
          <input value={form.position} onChange={set("position")} placeholder="Receptionist, Housekeeping…" className={inputClass} />
        </label>
        {isNew && (
          <label className="text-sm font-medium text-stone-700 md:col-span-2">
            Starting password (at least 8 characters)
            <input type="password" value={form.password} onChange={set("password")} autoComplete="new-password" className={inputClass} />
          </label>
        )}
      </div>

      <fieldset className="mt-6 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
        <legend className="px-2 text-sm font-semibold text-amber-900">Private information</legend>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium text-stone-700">
            Phone
            <input value={form.phone} onChange={set("phone")} className={inputClass} />
          </label>
          <label className="text-sm font-medium text-stone-700">
            Date of birth
            <input type="date" value={form.dateOfBirth} onChange={set("dateOfBirth")} className={inputClass} />
          </label>
          <label className="text-sm font-medium text-stone-700">
            National ID or passport number
            <input value={form.nationalId} onChange={set("nationalId")} className={inputClass} />
          </label>
          <label className="text-sm font-medium text-stone-700">
            Monthly salary (USD)
            <input type="number" min={0} value={form.salary} onChange={set("salary")} className={inputClass} />
          </label>
          <label className="text-sm font-medium text-stone-700 md:col-span-2">
            Home address
            <input value={form.address} onChange={set("address")} className={inputClass} />
          </label>
          <label className="text-sm font-medium text-stone-700">
            Emergency contact name
            <input value={form.emergencyName} onChange={set("emergencyName")} className={inputClass} />
          </label>
          <label className="text-sm font-medium text-stone-700">
            Emergency contact phone
            <input value={form.emergencyPhone} onChange={set("emergencyPhone")} className={inputClass} />
          </label>
        </div>
      </fieldset>

      {error && <p role="alert" className="mt-4 text-sm font-medium text-red-700">{error}</p>}
      <div className="mt-5 flex justify-end gap-3">
        <button onClick={onCancel} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-stone-600">Cancel</button>
        <button onClick={submit} disabled={saving} className={accentButton}>
          {saving ? "Saving…" : isNew ? "Add person" : "Save changes"}
        </button>
      </div>
    </div>
  );
}
