import { useEffect, useState } from "react";
import { changeMyPassword, getMyProfile, updateMyProfile } from "../services/userService";
import { useAuth } from "../hooks/useAuth";
import { errorMessage } from "../utils/errors";
import { maskId } from "../utils/permissions";
import RoleBadge from "../components/RoleBadge";
import PrivateField from "../components/PrivateField";
import { accentButton, inputClass, primaryButton } from "../components/ui";

function ProfileForm({ profile, isStaffRole, onSaved }) {
  const { refreshUser } = useAuth();
  const [form, setForm] = useState({
    name: profile.name,
    phone: profile.phone ?? "",
    address: profile.address ?? "",
    emergencyName: profile.emergencyName ?? "",
    emergencyPhone: profile.emergencyPhone ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const save = async () => {
    setSaving(true);
    setMessage({ type: "", text: "" });
    try {
      const updated = await updateMyProfile(form);
      refreshUser({ name: updated.name });
      setMessage({ type: "ok", text: "Your details were saved." });
      onSaved?.();
    } catch (e) {
      setMessage({ type: "error", text: errorMessage(e, "Your details could not be saved.") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-2xl bg-white p-6 ring-1 ring-stone-200">
      <h2 className="font-display text-xl font-bold text-jungle">Your details</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="text-sm font-medium text-stone-700">
          Full name
          <input value={form.name} onChange={set("name")} className={inputClass} />
        </label>
        <label className="text-sm font-medium text-stone-700">
          Phone
          <input value={form.phone} onChange={set("phone")} className={inputClass} />
        </label>
        <label className="text-sm font-medium text-stone-700">
          Email
          <input value={profile.email} disabled className={`${inputClass} bg-stone-100`} />
        </label>
        {isStaffRole && (
          <label className="text-sm font-medium text-stone-700">
            Job title
            <input value={profile.position || "Not set"} disabled className={`${inputClass} bg-stone-100`} />
          </label>
        )}
        {isStaffRole && (
          <>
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
          </>
        )}
      </div>
      {message.text && (
        <p role={message.type === "error" ? "alert" : "status"} className={`mt-4 text-sm font-medium ${message.type === "error" ? "text-red-700" : "text-green-700"}`}>
          {message.text}
        </p>
      )}
      <button onClick={save} disabled={saving} className={`${accentButton} mt-5`}>
        {saving ? "Saving…" : "Save details"}
      </button>
    </section>
  );
}

function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const save = async () => {
    setSaving(true);
    setMessage({ type: "", text: "" });
    try {
      await changeMyPassword(current, next);
      setCurrent("");
      setNext("");
      setMessage({ type: "ok", text: "Your password was changed." });
    } catch (e) {
      setMessage({ type: "error", text: errorMessage(e, "The password could not be changed.") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-2xl bg-white p-6 ring-1 ring-stone-200">
      <h2 className="font-display text-xl font-bold text-jungle">Change password</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="text-sm font-medium text-stone-700">
          Current password
          <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" className={inputClass} />
        </label>
        <label className="text-sm font-medium text-stone-700">
          New password (at least 8 characters)
          <input type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" className={inputClass} />
        </label>
      </div>
      {message.text && (
        <p role={message.type === "error" ? "alert" : "status"} className={`mt-4 text-sm font-medium ${message.type === "error" ? "text-red-700" : "text-green-700"}`}>
          {message.text}
        </p>
      )}
      <button onClick={save} disabled={saving || !current || !next} className={`${primaryButton} mt-5`}>
        {saving ? "Saving…" : "Change password"}
      </button>
    </section>
  );
}

export default function Profile() {
  const { canManage } = useAuth();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getMyProfile()
      .then((data) => { if (!cancelled) setProfile(data); })
      .catch((e) => { if (!cancelled) setError(errorMessage(e, "Could not load your profile.")); });
    return () => { cancelled = true; };
  }, [version]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-bold text-jungle">My profile</h1>
        {profile && <RoleBadge role={profile.role} />}
      </div>

      {error && <p role="alert" className="mt-6 rounded-lg bg-red-50 p-4 text-red-800">{error}</p>}
      {!profile && !error && <p className="mt-6 text-stone-600">Loading your profile…</p>}

      {profile && (
        <div className="mt-8 space-y-6">
          <ProfileForm profile={profile} isStaffRole={canManage} onSaved={() => setVersion((v) => v + 1)} />

          {canManage && (
            <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-6">
              <h2 className="font-display text-xl font-bold text-amber-900">Private records</h2>
              <p className="mt-1 text-sm text-stone-600">Only you and an administrator can see these. Only an administrator can change them.</p>
              <dl className="mt-4 grid gap-4 sm:grid-cols-3">
                <PrivateField label="National ID" value={profile.nationalId} mask={maskId(profile.nationalId)} />
                <PrivateField label="Date of birth" value={profile.dateOfBirth} />
                <PrivateField label="Salary" value={profile.salary === "" ? "" : `$${profile.salary} per month`} />
              </dl>
            </section>
          )}

          <PasswordForm />
        </div>
      )}
    </div>
  );
}
