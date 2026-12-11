import { accentButton } from "../ui";

export default function PageHeader({ title, description, onAdd, addLabel, onRefresh, loading, disabled }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-display text-xl font-bold text-jungle">{title}</h2>
        {description && <p className="mt-1 max-w-2xl text-sm text-stone-600">{description}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="rounded-lg px-3 py-2 text-sm font-semibold text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100 disabled:opacity-60"
          >
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        )}
        {onAdd && (
          <button type="button" onClick={onAdd} disabled={disabled} className={accentButton}>
            {addLabel}
          </button>
        )}
      </div>
    </div>
  );
}
