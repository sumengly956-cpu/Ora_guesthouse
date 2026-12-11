import { useMemo, useState } from "react";
import {
  cancelReservation,
  checkInReservation,
  checkOutReservation,
  createReservation,
  getReservations,
} from "../../services/flowService";
import { useAction, useResource } from "../../hooks/useCrud";
import { BOOKING_SOURCES, BOOKING_STATUSES, labelOf } from "../../data/setupEnums";
import { formatDateLong, formatDateTime } from "../../utils/dates";
import { money } from "../../utils/money";
import { inputClass } from "../ui";
import StatusBadge from "../StatusBadge";
import Modal from "../setup/Modal";
import Field from "../setup/Field";
import PageHeader from "../setup/PageHeader";
import DataTable from "../setup/DataTable";
import FormModal from "../setup/FormModal";
import Notice from "../setup/Notice";
import ReservationForm from "./ReservationForm";

// Tables "bookings", "booking_rooms" and "discount_usage".
export default function ReservationManagement() {
  const { data, error, loading, refresh } = useResource(getReservations);
  const { run, busy } = useAction(refresh);
  const [filters, setFilters] = useState({ status: "", search: "" });
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");
  const [details, setDetails] = useState(null);
  const [cancel, setCancel] = useState(null); // { row, reason, error }
  const [actionError, setActionError] = useState("");

  const shown = useMemo(() => {
    if (!data) return [];
    const q = filters.search.trim().toLowerCase();
    return data
      .filter((b) => !filters.status || b.status === filters.status)
      .filter(
        (b) =>
          !q ||
          b.bookingCode.toLowerCase().includes(q) ||
          b.guestName.toLowerCase().includes(q) ||
          b.rooms.some((r) => r.roomNo.toLowerCase().includes(q))
      );
  }, [data, filters]);

  const save = async (input) => {
    setFormError("");
    const result = await run(() => createReservation(input), "Reservation created.");
    if (result.ok) setCreating(false);
    else setFormError(result.error);
  };

  const act = async (work, message) => {
    setActionError("");
    const result = await run(work, message);
    if (!result.ok) setActionError(result.error);
  };

  const doCancel = async () => {
    const result = await run(() => cancelReservation(cancel.row.id, cancel.reason), "Reservation cancelled.");
    if (result.ok) setCancel(null);
    else setCancel((c) => ({ ...c, error: result.error }));
  };

  const columns = [
    { key: "bookingCode", header: "Code", primary: true },
    { key: "guestName", header: "Guest" },
    { key: "rooms", header: "Rooms", render: (b) => b.rooms.map((r) => r.roomNo).join(", ") || "—" },
    {
      key: "stay",
      header: "Stay",
      render: (b) => `${formatDateLong(b.checkIn)} → ${formatDateLong(b.checkOut)}`,
    },
    { key: "people", header: "Guests", render: (b) => `${b.adults}${b.children ? ` + ${b.children} child` : ""}` },
    {
      key: "total",
      header: "Total",
      render: (b) => (
        <>
          {money(b.total)}
          {b.discountAmount > 0 && <span className="block text-xs text-green-800">{b.discountCode} −{money(b.discountAmount)}</span>}
        </>
      ),
    },
    { key: "status", header: "Status", render: (b) => <StatusBadge status={b.status} /> },
  ];

  const filterClass = `${inputClass} mt-0 w-full sm:w-auto`;
  const linkBtn = "font-semibold text-moss hover:underline disabled:opacity-50";

  return (
    <div>
      <PageHeader
        title="Reservations"
        description="Each reservation holds one or more rooms, priced from the rate plan for every night, with an optional discount code."
        addLabel="New reservation"
        onAdd={() => {
          setFormError("");
          setCreating(true);
        }}
        disabled={!data}
        onRefresh={refresh}
        loading={loading}
      />

      {error && <Notice tone="error">{error}</Notice>}
      {actionError && <Notice tone="error">{actionError}</Notice>}
      {!data && !error && <p className="mt-5 text-stone-600">Loading reservations…</p>}

      {data && (
        <>
          <div className="mt-5 grid gap-2 sm:flex sm:flex-wrap sm:items-center">
            <input
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search code, guest or room"
              aria-label="Search reservations"
              className={filterClass}
            />
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              aria-label="Filter by status"
              className={filterClass}
            >
              <option value="">All statuses</option>
              {BOOKING_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <span className="text-sm text-stone-500">{shown.length} of {data.length} reservations</span>
          </div>

          <DataTable
            columns={columns}
            rows={shown}
            loading={loading}
            empty={data.length ? "No reservations match these filters." : "No reservations yet."}
            extraActions={(b) => (
              <>
                <button type="button" className={linkBtn} onClick={() => setDetails(b)}>Details</button>
                {b.status === "CONFIRMED" && (
                  <button type="button" disabled={busy} className={linkBtn} onClick={() => act(() => checkInReservation(b.id), "Guest checked in.")}>
                    Check in
                  </button>
                )}
                {b.status === "CHECKED_IN" && (
                  <button type="button" disabled={busy} className={linkBtn} onClick={() => act(() => checkOutReservation(b.id), "Guest checked out. Rooms are now cleaning.")}>
                    Check out
                  </button>
                )}
                {b.status === "CONFIRMED" && (
                  <button
                    type="button"
                    className="font-semibold text-red-700 hover:underline"
                    onClick={() => setCancel({ row: b, reason: "", error: "" })}
                  >
                    Cancel
                  </button>
                )}
              </>
            )}
          />
        </>
      )}

      {creating && (
        <ReservationForm onClose={() => setCreating(false)} onSave={save} busy={busy} error={formError} />
      )}

      {cancel && (
        <FormModal
          title={`Cancel ${cancel.row.bookingCode}`}
          onClose={() => setCancel(null)}
          onSubmit={doCancel}
          busy={busy}
          error={cancel.error}
          submitLabel="Cancel reservation"
        >
          <p className="text-sm text-stone-700 sm:col-span-2">
            The rooms are released{cancel.row.discountAmount > 0 ? ` and the use of ${cancel.row.discountCode} is given back to the guest` : ""}.
          </p>
          <Field label="Reason" span>
            <input value={cancel.reason} onChange={(e) => setCancel({ ...cancel, reason: e.target.value })} className={inputClass} />
          </Field>
        </FormModal>
      )}

      {details && (
        <Modal title={details.bookingCode} onClose={() => setDetails(null)}>
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <Row k="Status" v={<StatusBadge status={details.status} />} />
            <Row k="Guest" v={details.guestName} />
            <Row k="Hotel" v={details.hotelName} />
            <Row k="Source" v={labelOf(BOOKING_SOURCES, details.source)} />
            <Row k="Check-in" v={formatDateLong(details.checkIn)} />
            <Row k="Check-out" v={formatDateLong(details.checkOut)} />
            <Row k="Guests" v={`${details.adults} adult(s), ${details.children} child(ren)`} />
            {details.checkedInAt && <Row k="Checked in at" v={formatDateTime(details.checkedInAt)} />}
            {details.checkedOutAt && <Row k="Checked out at" v={formatDateTime(details.checkedOutAt)} />}
            {details.cancelledAt && <Row k="Cancelled at" v={formatDateTime(details.cancelledAt)} />}
            {details.cancelReason && <Row k="Cancel reason" v={details.cancelReason} />}
            {details.notes && <Row k="Notes" v={details.notes} />}
          </dl>

          <h3 className="mt-5 text-sm font-semibold text-stone-800">Rooms</h3>
          <ul className="mt-2 divide-y divide-stone-100 rounded-xl ring-1 ring-stone-200">
            {details.rooms.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <span>
                  Room {r.roomNo} · {r.typeName} · {r.nights} night{r.nights === 1 ? "" : "s"}
                  {!r.active && <span className="ml-2 text-xs text-stone-500">(released)</span>}
                </span>
                <span>{money(r.lineTotal)}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-1 text-sm">
            <Row k="Subtotal" v={money(details.subtotal)} wide />
            {details.discountAmount > 0 && <Row k={`Discount ${details.discountCode}`} v={`− ${money(details.discountAmount)}`} wide />}
            <Row k={<strong>Total</strong>} v={<strong>{money(details.total)}</strong>} wide />
          </dl>
        </Modal>
      )}
    </div>
  );
}

function Row({ k, v, wide }) {
  return (
    <div className={`flex justify-between gap-4 ${wide ? "" : "sm:block"}`}>
      <dt className="text-stone-500">{k}</dt>
      <dd className="text-stone-900">{v}</dd>
    </div>
  );
}
