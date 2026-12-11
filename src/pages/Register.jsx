import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerRequest } from "../services/authService";
import { accentButton, inputClass } from "../components/ui";
export default function Register() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const navigate = useNavigate();
    const submit = async () => {
        if (!name.trim() || !email.trim())
            return setError("Enter your name and email.");
        if (password.length < 6)
            return setError("Use a password with at least 6 characters.");
        setBusy(true);
        setError("");
        try {
            await registerRequest(name, email, password);
            navigate("/login");
        }
        catch {
            setError("We could not create the account. The email may already be in use.");
        }
        finally {
            setBusy(false);
        }
    };
    return (<div className="mx-auto max-w-md px-4 py-16">
      <h1 className="font-display text-3xl font-bold text-jungle">Create an account</h1>
      <p className="mt-2 text-sm text-stone-600">Book faster and keep track of your stays.</p>
      <div className="mt-8 space-y-4 rounded-2xl bg-white p-6 ring-1 ring-stone-200">
        <label className="block text-sm font-medium text-stone-700">
          Full name
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass}/>
        </label>
        <label className="block text-sm font-medium text-stone-700">
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass}/>
        </label>
        <label className="block text-sm font-medium text-stone-700">
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass}/>
        </label>
        {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
        <button onClick={submit} disabled={busy} className={`${accentButton} w-full`}>
          {busy ? "Creating…" : "Sign up"}
        </button>
      </div>
      <p className="mt-4 text-sm text-stone-600">
        Already have an account? <Link to="/login" className="font-semibold text-moss underline">Log in</Link>
      </p>
    </div>);
}
