import Modal from "./Modal";

// "Are you sure?" window. A blocked delete (record still in use) shows the reason here.
export default function ConfirmDelete({ title, children, error, busy, onConfirm, onCancel }) {
  return (
    <Modal title={title} onClose={onCancel}>
      <div className="text-sm text-stone-700">{children}</div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}

      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-4 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-100"
        >
          {error ? "Close" : "Cancel"}
        </button>
        {!error && (
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="rounded-lg bg-red-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
          >
            {busy ? "Deleting…" : "Delete"}
          </button>
        )}
      </div>
    </Modal>
  );
}
