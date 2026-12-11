import { useEffect, useMemo, useState } from "react";
import {
  checkInBooking,
  checkOutBooking,
  createWalkIn,
  getFrontDeskData,
} from "../../services/frontDeskService";
import { errorMessage } from "../../utils/errors";
import { formatDate, toISO } from "../../utils/dates";
import { money } from "../../utils/money";
import PaymentBadge from "../PaymentBadge";
import StatusBadge from "../StatusBadge";
import CashPaymentModal from "../payments/CashPaymentModal";
import ReceiptModal from "../payments/ReceiptModal";

const emptyWalkIn = {
  guestName: "",
  guestEmail: "",
  guestPhone: "",
  nationalId: "",
  roomId: "",
  adults: 1,
  children: 0,
  checkOut: "",
};

export default function FrontDesk() {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(emptyWalkIn);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [filter, setFilter] = useState("ARRIVALS");
  const [cashFor, setCashFor] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [earlyFor, setEarlyFor] = useState(null);
  const [earlyDate, setEarlyDate] = useState("");

  const today = toISO(new Date());

  useEffect(() => {
    let active = true;

    getFrontDeskData()
      .then((result) => {
        if (active) setData(result);
      })
      .catch((e) => {
        if (active) {
          setError(errorMessage(e, "Could not load front-desk information."));
        }
      });

    return () => {
      active = false;
    };
  }, [refresh]);

  // Walk-in guests need a room that is physically ready now.
  const availableRooms =
    data?.rooms.filter((r) => r.status === "AVAILABLE") ?? [];

  const shown = useMemo(
    () =>
      (data?.bookings ?? []).filter((b) => {
        if (filter === "ARRIVALS") {
          return (
            b.status === "CONFIRMED" &&
            b.stayStatus !== "CHECKED_IN" &&
            b.stayStatus !== "CHECKED_OUT" &&
            b.checkIn <= today
          );
        }

        if (filter === "IN_HOUSE") {
          return b.stayStatus === "CHECKED_IN";
        }

        if (filter === "CHECKED_OUT") {
          return b.stayStatus === "CHECKED_OUT";
        }

        return true;
      }),
    [data, filter, today]
  );

  const reload = () => setRefresh((v) => v + 1);

  const runAction = async (action, success) => {
    setBusy(true);
    setError("");
    setNotice("");

    try {
      await action();
      setNotice(success);
      reload();
    } catch (e) {
      setError(errorMessage(e, "The action could not be completed."));
    } finally {
      setBusy(false);
    }
  };

  const openEarlyCheckOut = (b) => {
    const defaultDate =
      today > b.checkIn && today < b.checkOut ? today : b.checkIn;

    setEarlyDate(defaultDate);
    setEarlyFor(b);
  };

  const submitWalkIn = (e) => {
    e.preventDefault();

    if (!form.guestName.trim() || !form.nationalId.trim() || !form.roomId) {
      setError("Enter the guest name and ID, then choose an available room.");
      return;
    }

    runAction(
      () => createWalkIn(form),
      "Walk-in guest registered and checked in. The room is now occupied."
    );

    setForm(emptyWalkIn);
  };

  const renderActions = (b) => (
    <div className="flex flex-wrap items-center gap-2">
      {b.stayStatus === "CHECKED_IN" && (
        <>
          {b.balance > 0 && (
            <button
              disabled={busy}
              onClick={() => setCashFor(b)}
              className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Take payment
            </button>
          )}

          <button
            disabled={busy}
            onClick={() =>
              runAction(
                () => checkOutBooking(b.id),
                b.balance > 0
                  ? `Guest checked out with ${money(
                      b.balance
                    )} outstanding. Housekeeping was notified.`
                  : "Bill settled. Guest checked out and housekeeping was notified."
              )
            }
            className="rounded-lg bg-saffron px-3 py-2 text-xs font-semibold text-jungle hover:brightness-95 disabled:opacity-50"
          >
            Check out
          </button>

          {b.checkOut > b.checkIn && (
            <button
              disabled={busy}
              onClick={() => openEarlyCheckOut(b)}
              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
            >
              Early check out
            </button>
          )}
        </>
      )}

      {b.stayStatus !== "CHECKED_IN" &&
        b.stayStatus !== "CHECKED_OUT" &&
        b.status === "CONFIRMED" && (
          <button
            disabled={busy || b.checkIn > today}
            onClick={() =>
              runAction(
                () => checkInBooking(b.id),
                "Guest checked in. Room status changed to Occupied."
              )
            }
            className="rounded-lg bg-jungle px-3 py-2 text-xs font-semibold text-white hover:bg-moss disabled:opacity-50"
          >
            Check in
          </button>
        )}

      {b.stayStatus === "CHECKED_OUT" && (
        <span className="text-xs text-stone-400">Checked out</span>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-jungle">
          Front desk
        </h2>

        <p className="mt-1 text-sm text-stone-600">
          Verify online reservations, register walk-in guests, assign rooms, and
          manage check-in and check-out.
        </p>
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-lg bg-green-50 p-3 text-sm text-green-800"
        >
          {notice}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}

      <form
        onSubmit={submitWalkIn}
        className="rounded-2xl bg-white p-4 ring-1 ring-stone-200 sm:p-5"
      >
        <h3 className="font-display text-lg font-bold text-jungle">
          Register walk-in guest
        </h3>

        <p className="mt-1 text-sm text-stone-500">
          For guests who arrive without an online reservation. A room is marked
          Occupied after registration.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
          <label className="col-span-2 text-sm font-medium sm:col-span-1">
            Guest full name
            <input
              required
              value={form.guestName}
              onChange={(e) => setForm({ ...form, guestName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
            />
          </label>

          <label className="col-span-2 text-sm font-medium sm:col-span-1">
            National ID / Passport
            <input
              required
              value={form.nationalId}
              onChange={(e) => setForm({ ...form, nationalId: e.target.value })}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
            />
          </label>

          <label className="col-span-2 text-sm font-medium sm:col-span-1">
            Phone
            <input
              value={form.guestPhone}
              onChange={(e) => setForm({ ...form, guestPhone: e.target.value })}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
            />
          </label>

          <label className="col-span-2 text-sm font-medium sm:col-span-1">
            Email (optional)
            <input
              type="email"
              value={form.guestEmail}
              onChange={(e) => setForm({ ...form, guestEmail: e.target.value })}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
            />
          </label>

          <label className="col-span-2 text-sm font-medium sm:col-span-1">
            Room to assign
            <select
              required
              value={form.roomId}
              onChange={(e) => setForm({ ...form, roomId: e.target.value })}
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2"
            >
              <option value="">Choose available room</option>

              {availableRooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} · {money(r.pricePerNight)}/night
                </option>
              ))}
            </select>
          </label>

          <label className="col-span-2 text-sm font-medium sm:col-span-1">
            Check-out date
            <input
              type="date"
              min={today}
              value={form.checkOut}
              onChange={(e) => setForm({ ...form, checkOut: e.target.value })}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
            />
          </label>

          <label className="col-span-1 text-sm font-medium">
            Adults
            <input
              type="number"
              min="1"
              value={form.adults}
              onChange={(e) => setForm({ ...form, adults: e.target.value })}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
            />
          </label>

          <label className="col-span-1 text-sm font-medium">
            Children
            <input
              type="number"
              min="0"
              value={form.children}
              onChange={(e) => setForm({ ...form, children: e.target.value })}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
            />
          </label>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            disabled={busy || availableRooms.length === 0}
            className="w-full rounded-lg bg-jungle px-5 py-2.5 text-sm font-semibold text-white hover:bg-moss disabled:opacity-50 sm:w-auto"
          >
            {busy ? "Saving…" : "Register and check in"}
          </button>
        </div>

        {data && availableRooms.length === 0 && (
          <p className="mt-2 text-right text-xs text-amber-700">
            No rooms are currently marked Available.
          </p>
        )}
      </form>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-jungle">
              Reservation and stay desk
            </h3>

            <p className="text-sm text-stone-500">
              Confirm guest details and the assigned room before check-in.
            </p>
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm sm:w-auto"
          >
            <option value="ARRIVALS">Ready for check-in</option>
            <option value="IN_HOUSE">Currently in house</option>
            <option value="CHECKED_OUT">Checked out</option>
            <option value="ALL">All reservations</option>
          </select>
        </div>

        {!data && !error && (
          <p className="mt-4 text-sm text-stone-500">Loading front desk…</p>
        )}

        {data && (
          <>
            {/* Mobile booking cards */}
            <div className="mt-4 space-y-3 md:hidden">
              {shown.map((b) => (
                <div
                  key={b.id}
                  className="space-y-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-stone-900">
                        {b.roomName}
                      </p>

                      <p className="text-sm font-medium text-stone-700">
                        {b.guestName}
                      </p>

                      <p className="text-xs text-stone-500">
                        {b.source === "WALK_IN" ? "Walk-in" : "Online"} ·{" "}
                        {b.guestPhone || b.guestEmail || "No contact"}
                      </p>

                      {b.nationalId && (
                        <p className="text-xs text-stone-500">
                          ID: {b.nationalId}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 text-right">
                      <PaymentBadge status={b.paymentStatus} />
                      <p className="mt-1 text-xs text-stone-500">
                        Balance {money(b.balance)}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-700">
                    <span className="font-medium text-stone-500">
                      Stay dates:{" "}
                    </span>
                    {formatDate(b.checkIn)} – {formatDate(b.checkOut)}
                  </div>

                  {b.billingAdjustment && (
                    <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                      Early checkout billing adjustment: original{" "}
                      {money(b.billingAdjustment.originalTotal)}, adjusted{" "}
                      {money(b.billingAdjustment.adjustedTotal)}.
                      {b.billingAdjustment.refundDue > 0
                        ? ` Refund due: ${money(
                            b.billingAdjustment.refundDue
                          )}.`
                        : b.billingAdjustment.balanceDue > 0
                        ? ` Balance due: ${money(
                            b.billingAdjustment.balanceDue
                          )}.`
                        : " No refund or extra balance due."}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap gap-1.5">
                      <StatusBadge status={b.status} />
                      <StatusBadge status={b.stayStatus || "NOT_ARRIVED"} />
                    </div>

                    {renderActions(b)}
                  </div>
                </div>
              ))}

              {shown.length === 0 && (
                <div className="rounded-xl border border-stone-200 bg-white px-4 py-8 text-center text-sm text-stone-500">
                  No reservations in this view.
                </div>
              )}
            </div>

            {/* Desktop booking table */}
            <div className="mt-4 hidden overflow-x-auto rounded-2xl bg-white ring-1 ring-stone-200 md:block">
              <table className="w-full min-w-[66rem] text-left text-sm">
                <thead className="border-b border-stone-200 text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Guest / verification</th>
                    <th className="px-4 py-3">Room</th>
                    <th className="px-4 py-3">Stay dates</th>
                    <th className="px-4 py-3">Booking</th>
                    <th className="px-4 py-3">Stay</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-stone-100">
                  {shown.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-stone-800">
                          {b.guestName}
                        </p>

                        <p className="text-xs text-stone-500">
                          {b.source === "WALK_IN"
                            ? "Walk-in"
                            : "Online reservation"}{" "}
                          · {b.guestPhone || b.guestEmail || "No contact"}
                        </p>

                        {b.nationalId && (
                          <p className="text-xs text-stone-500">
                            ID: {b.nationalId}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3 text-stone-700">{b.roomName}</td>

                      <td className="px-4 py-3 text-stone-600">
                        {formatDate(b.checkIn)} – {formatDate(b.checkOut)}
                        {b.billingAdjustment && (
                          <p className="mt-1 text-xs text-amber-700">
                            Adjusted from{" "}
                            {money(b.billingAdjustment.originalTotal)} to{" "}
                            {money(b.billingAdjustment.adjustedTotal)}
                            {b.billingAdjustment.refundDue > 0
                              ? ` · Refund due ${money(
                                  b.billingAdjustment.refundDue
                                )}`
                              : b.billingAdjustment.balanceDue > 0
                              ? ` · Balance due ${money(
                                  b.billingAdjustment.balanceDue
                                )}`
                              : " · No adjustment due"}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <StatusBadge status={b.status} />
                      </td>

                      <td className="px-4 py-3">
                        <StatusBadge status={b.stayStatus || "NOT_ARRIVED"} />
                      </td>

                      <td className="px-4 py-3">
                        <PaymentBadge status={b.paymentStatus} />
                        <p className="mt-1 text-xs text-stone-500">
                          Balance {money(b.balance)}
                        </p>
                      </td>

                      <td className="px-4 py-3">{renderActions(b)}</td>
                    </tr>
                  ))}

                  {shown.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-stone-500"
                      >
                        No reservations in this view.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {cashFor && (
          <CashPaymentModal
            booking={cashFor}
            onClose={() => setCashFor(null)}
            onSaved={(payment) => {
              setCashFor(null);
              setReceipt(payment);
              setNotice(`Cash payment of ${money(payment.amount)} saved.`);
              reload();
            }}
          />
        )}

        {receipt && (
          <ReceiptModal payment={receipt} onClose={() => setReceipt(null)} />
        )}

        {/* Early checkout dialog */}
        {earlyFor && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
            onClick={() => !busy && setEarlyFor(null)}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-display text-lg font-bold text-jungle">
                Early check-out · {earlyFor.roomName}
              </h3>

              <p className="mt-1 text-sm text-stone-600">
                Guest: <strong>{earlyFor.guestName}</strong> · Scheduled
                check-out: {formatDate(earlyFor.checkOut)}
              </p>

              <label className="mt-4 block text-sm font-medium text-stone-700">
                New check-out date
                <input
                  type="date"
                  min={earlyFor.checkIn}
                  max={today}
                  value={earlyDate}
                  onChange={(e) => setEarlyDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                />
              </label>

              <p className="mt-2 text-xs text-stone-500">
                Remaining nights are released for booking immediately, unless
                another reservation overlaps. The room must still pass
                housekeeping before the next guest can check in.
              </p>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setEarlyFor(null)}
                  className="rounded-lg px-4 py-2 text-sm font-semibold text-stone-600"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={busy || !earlyDate}
                  onClick={async () => {
                    const target = earlyFor;
                    const chosenDate = earlyDate;

                    setEarlyFor(null);

                    await runAction(
                      () =>
                        checkOutBooking(target.id, {
                          early: true,
                          checkOutDate: chosenDate,
                        }),
                      `Early check-out saved (${formatDate(
                        chosenDate
                      )}). Remaining dates released; housekeeping notified.`
                    );
                  }}
                  className="rounded-lg bg-saffron px-5 py-2 text-sm font-semibold text-jungle hover:brightness-95 disabled:opacity-50"
                >
                  Confirm early check-out
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
