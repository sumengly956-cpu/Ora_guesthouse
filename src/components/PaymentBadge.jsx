const styles = {
  PAID: "bg-green-100 text-green-800",
  PARTIAL: "bg-amber-100 text-amber-800",
  UNPAID: "bg-stone-200 text-stone-700",
};
const labels = { PAID: "Paid", PARTIAL: "Part paid", UNPAID: "Not paid" };

export default function PaymentBadge({ status }) {
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${styles[status] ?? styles.UNPAID}`}>
      {labels[status] ?? status}
    </span>
  );
}
