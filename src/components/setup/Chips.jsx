// Small tags, for example the amenities of a room type.
export default function Chips({ items, empty = "—", className = "" }) {
  if (!items?.length) return <span className="text-stone-400">{empty}</span>;
  return (
    <span className={`flex flex-wrap gap-1.5 ${className}`}>
      {items.map((item) => (
        <span
          key={item}
          className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-700"
        >
          {item}
        </span>
      ))}
    </span>
  );
}
