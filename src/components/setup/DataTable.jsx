// One list, two layouts: a table on tablets and desktops, cards on phones.
//
// columns: [{ key, header, render?(row), primary? }]
//   primary  - the column used as the card title on phones
// Edit and Delete buttons appear when onEdit / onDelete are given.

const cell = (col, row) => (col.render ? col.render(row) : row[col.key] ?? "—");

export default function DataTable({
  columns,
  rows,
  loading,
  onEdit,
  onDelete,
  empty = "Nothing here yet.",
  extraActions,
}) {
  const primary = columns.find((c) => c.primary) ?? columns[0];
  const rest = columns.filter((c) => c !== primary);
  const hasActions = onEdit || onDelete || extraActions;

  const actions = (row) => (
    <>
      {extraActions?.(row)}
      {onEdit && (
        <button
          type="button"
          onClick={() => onEdit(row)}
          className="font-semibold text-moss hover:underline"
        >
          Edit
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={() => onDelete(row)}
          className="font-semibold text-red-700 hover:underline"
        >
          Delete
        </button>
      )}
    </>
  );

  return (
    <div className={`mt-5 transition-opacity ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
      {/* Phones */}
      <div className="space-y-3 md:hidden">
        {rows.map((row) => (
          <div key={row.id} className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
            <div className="font-semibold text-stone-900">{cell(primary, row)}</div>
            <dl className="mt-3 space-y-2 text-sm">
              {rest.map((col) => (
                <div key={col.key} className="flex items-start justify-between gap-4">
                  <dt className="shrink-0 text-stone-500">{col.header}</dt>
                  <dd className="min-w-0 text-right text-stone-800">{cell(col, row)}</dd>
                </div>
              ))}
            </dl>
            {hasActions && (
              <div className="mt-3 flex justify-end gap-4 border-t border-stone-100 pt-3 text-sm">
                {actions(row)}
              </div>
            )}
          </div>
        ))}
        {rows.length === 0 && (
          <div className="rounded-xl border border-stone-200 bg-white px-4 py-6 text-center text-sm text-stone-500">
            {empty}
          </div>
        )}
      </div>

      {/* Tablets and desktops */}
      <div className="hidden overflow-x-auto rounded-2xl bg-white ring-1 ring-stone-200 md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200 text-stone-500">
            <tr>
              {columns.map((col) => (
                <th key={col.key} className="whitespace-nowrap px-4 py-3 font-medium">
                  {col.header}
                </th>
              ))}
              {hasActions && <th className="px-4 py-3" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {rows.map((row) => (
              <tr key={row.id} className="align-top">
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3 ${col === primary ? "font-medium text-stone-800" : "text-stone-600"}`}
                  >
                    {cell(col, row)}
                  </td>
                ))}
                {hasActions && (
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="flex justify-end gap-4">{actions(row)}</div>
                  </td>
                )}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length + (hasActions ? 1 : 0)}
                  className="px-4 py-6 text-center text-stone-500"
                >
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
