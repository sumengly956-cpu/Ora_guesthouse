const tones = {
  error: "bg-red-50 text-red-800",
  warn: "bg-amber-50 text-amber-900",
  info: "bg-stone-100 text-stone-700",
};

export default function Notice({ tone = "info", children }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`mt-4 rounded-lg p-3 text-sm ${tones[tone]}`}
    >
      {children}
    </p>
  );
}
