import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { loginRequest } from "../services/authService";
import { useAuth } from "../hooks/useAuth";
import { USE_MOCK } from "../config";
import { errorMessage } from "../utils/errors";
import { accentButton, inputClass } from "../components/ui";
export default function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const from = location.state?.from ?? "/";
    const submit = async () => {
        if (!email.trim() || !password) {
            setError("Enter your email and password.");
            return;
        }
        setBusy(true);
        setError("");
        try {
            login(await loginRequest(email, password));
            navigate(from, { replace: true });
        }
        catch (err) {
            setError(errorMessage(err, "Wrong email or password. Try again."));
        }
        finally {
            setBusy(false);
        }
    };
    return (<div className="mx-auto max-w-md px-4 py-16">
      <h1 className="font-display text-3xl font-bold text-jungle">Log in</h1>
      <p className="mt-2 text-sm text-stone-600">See and manage your bookings.</p>
      <div className="mt-8 space-y-4 rounded-2xl bg-white p-6 ring-1 ring-stone-200">
        <label className="block text-sm font-medium text-stone-700">
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass}/>
        </label>
        <label className="block text-sm font-medium text-stone-700">
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} className={inputClass}/>
        </label>
        {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
        <button onClick={submit} disabled={busy} className={`${accentButton} w-full`}>
          {busy ? "Logging in…" : "Log in"}
        </button>
      </div>
      {USE_MOCK && (
        <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-stone-700 ring-1 ring-amber-200">
          <p className="font-semibold text-stone-800">Demo accounts</p>
          <p className="mt-1">Guest: guest@demo.com / guest123</p>
          <p>Staff: staff@demo.com / staff123</p>
          <p>Admin: admin@demo.com / admin123</p>
        </div>
      )}
      <p className="mt-4 text-sm text-stone-600">
        No account yet? <Link to="/register" className="font-semibold text-moss underline">Sign up</Link>
      </p>
    </div>);
}
