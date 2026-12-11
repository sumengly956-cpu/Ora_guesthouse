import Modal from "./Modal";
import { accentButton } from "../ui";

// Add / edit window: the page supplies the fields as children.
export default function FormModal({
  title,
  onClose,
  onSubmit,
  busy,
  error,
  submitLabel = "Save",
  wide,
  children,
}) {
  return (
    <Modal title={title} onClose={onClose} wide={wide}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) onSubmit();
        }}
        noValidate
      >
        <div className="grid gap-4 sm:grid-cols-2">{children}</div>

        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
            {error}
          </p>
        )}

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-100"
          >
            Cancel
          </button>
          <button type="submit" disabled={busy} className={accentButton}>
            {busy ? "Saving…" : submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
