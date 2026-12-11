import { money } from "../../utils/money";
import { weekdayShort } from "../../utils/dates";

function Card({ label, value, hint }) {
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
      <p className="text-xs text-stone-500">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-jungle">{value}</p>
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}

export default function PaymentSummary({ summary, isAdmin }) {
  if (!isAdmin) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <Card label="Cash you are holding" value={money(summary.myWithMe)} hint="Not handed over to the admin yet" />
        <Card label="Collected by you today" value={money(summary.myCollectedToday)} />
      </div>
    );
  }

  const max = Math.max(...summary.last7.map((d) => d.amount), 1);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card label="Collected today" value={money(summary.today)} />
        <Card label="This month" value={money(summary.month)} />
        <Card label="All time" value={money(summary.total)} />
        <Card label="Still owed by guests" value={money(summary.outstanding)} hint="Active bookings" />
        <Card
          label="Cash held by staff"
          value={money(summary.withStaff)}
          hint={summary.pendingCount ? `${summary.pendingCount} handover to count (${money(summary.pendingAmount)})` : "Nothing waiting to be counted"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 ring-1 ring-stone-200">
          <h3 className="font-display text-lg font-bold text-jungle">Last 7 days</h3>
          <div className="mt-4 flex h-36 items-end gap-3" role="img" aria-label="Cash collected on each of the last 7 days">
            {summary.last7.map((d) => (
              <div key={d.day} className="flex flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[11px] text-stone-600">{d.amount ? money(d.amount) : ""}</span>
                <div className="w-full rounded-t bg-moss" style={{ height: `${Math.max((d.amount / max) * 80, d.amount ? 4 : 1)}px` }} />
                <span className="text-[11px] text-stone-500">{weekdayShort(d.day)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="overflow-x-auto rounded-2xl bg-white p-5 ring-1 ring-stone-200">
          <h3 className="font-display text-lg font-bold text-jungle">Cash by staff member</h3>
          <table className="mt-3 w-full min-w-[24rem] text-left text-sm">
            <thead className="text-stone-500">
              <tr>
                <th className="py-2 font-medium">Person</th>
                <th className="py-2 font-medium">Collected</th>
                <th className="py-2 font-medium">Handed over</th>
                <th className="py-2 font-medium">Holding</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {summary.byStaff.map((s) => (
                <tr key={s.id}>
                  <td className="py-2 font-medium text-stone-800">{s.name}</td>
                  <td className="py-2">{money(s.collected)}</td>
                  <td className="py-2">{money(s.handedOver)}</td>
                  <td className={`py-2 ${s.withStaff > 0 ? "font-semibold text-amber-800" : ""}`}>{money(s.withStaff)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
