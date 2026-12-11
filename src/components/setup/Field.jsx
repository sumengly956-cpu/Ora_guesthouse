import { cloneElement, isValidElement, useId } from "react";

// A label above one input. `span` makes it full width in two-column forms.
// The hint is linked with aria-describedby, so it is read after the label, not as part of it.
export default function Field({ label, hint, span = false, children }) {
  const id = useId();
  const hintId = `${id}-hint`;

  const control = isValidElement(children)
    ? cloneElement(children, {
        id,
        "aria-describedby": hint ? hintId : undefined,
      })
    : children;

  return (
    <div className={span ? "sm:col-span-2" : ""}>
      <label htmlFor={id} className="block text-sm font-medium text-stone-700">
        {label}
      </label>
      {control}
      {hint && (
        <p id={hintId} className="mt-1 text-xs text-stone-500">
          {hint}
        </p>
      )}
    </div>
  );
}
