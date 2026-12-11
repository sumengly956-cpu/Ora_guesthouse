const styles = {
  ADMIN: "bg-jungle text-white",
  STAFF: "bg-saffron/25 text-amber-900",
  USER: "bg-stone-200 text-stone-700",
};

const labels = { ADMIN: "Admin", STAFF: "Staff", USER: "Guest" };

export default function RoleBadge({ role }) {
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${styles[role] ?? styles.USER}`}>
      {labels[role] ?? role}
    </span>
  );
}
