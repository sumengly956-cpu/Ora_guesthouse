import { useState } from "react";

// Shows a hidden value as dots until the person clicks "Show".
// onReveal runs once each time it is revealed (used for the activity log).
export default function PrivateField({ label, value, mask = "••••••••", onReveal }) {
  const [shown, setShown] = useState(false);
  const empty = value === undefined || value === null || value === "";

  const toggle = () => {
    if (!shown && onReveal) onReveal(label);
    setShown(!shown);
  };

  return (
    <div>
      <dt className="text-xs text-stone-500">{label}</dt>
      <dd className="mt-0.5 flex items-center gap-2 text-sm text-stone-800">
        <span className="break-all">{empty ? "Not set" : shown ? value : mask}</span>
        {!empty && (
          <button onClick={toggle} className="shrink-0 text-xs font-semibold text-moss underline">
            {shown ? "Hide" : "Show"}
          </button>
        )}
      </dd>
    </div>
  );
}
