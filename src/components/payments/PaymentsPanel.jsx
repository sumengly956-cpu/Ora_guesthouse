import { useEffect, useState } from "react";
import {
  confirmHandover,
  createHandover,
  getCashSummary,
  getHandovers,
  getPayments,
  voidPayment,
} from "../../services/paymentService";
import { useAuth } from "../../hooks/useAuth";
import { errorMessage } from "../../utils/errors";
import { downloadCsv } from "../../utils/csv";
import { formatDateTime } from "../../utils/dates";
import { money } from "../../utils/money";
import PaymentSummary from "./PaymentSummary";
import PaymentsTable from "./PaymentsTable";
import HandoverList from "./HandoverList";
import ReceiptModal from "./ReceiptModal";
import CardPayments from "./CardPayments";
import { isCard } from "../../utils/paymentLabels";
import { accentButton } from "../ui";

const statusText = (p) => {
  if (p.voided) return "Voided";
  if (p.handoverId === 0) return "Kept by admin";
  if (p.handoverId === null) return "With staff";
  return "Handed over";
};

export default function PaymentsPanel() {
  const { isAdmin } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getPayments(), getHandovers(), getCashSummary()])
      .then(([payments, handovers, summary]) => {
        if (!cancelled) setData({ payments, handovers, summary });
      })
      .catch((e) => {
        if (!cancelled) setError(errorMessage(e, "Could not load the payments."));
      });
    return () => { cancelled = true; };
  }, [version]);

  const run = async (action, okMessage) => {
    setBusy(true);
    setError("");
    try {
      await action();
      setNotice(okMessage);
      setVersion((v) => v + 1);
    } catch (e) {
      setNotice("");
      setError(errorMessage(e, "That did not work. Try again."));
    } finally {
      setBusy(false);
    }
  };

  const handOver = () => {
    if (!window.confirm(`Hand over ${money(data.summary.myWithMe)} in cash to the admin?`)) return;
    run(() => createHandover(""), "Handover sent. The admin will count the cash.");
  };

  const voidIt = (payment) => {
    const reason = window.prompt(`Why are you voiding ${payment.receiptNo} (${money(payment.amount)})? A reason is required.`);
    if (reason === null) return;
    run(() => voidPayment(payment.id, reason), "Payment voided.");
  };

  // Card payments are not cash: they are shown in their own section and kept out of the cash table and CSV
  const cashPayments = data?.payments.filter((p) => !isCard(p)) ?? [];
  const cardPayments = data?.payments.filter(isCard) ?? [];

  const exportCsv = () => {
    const rows = [["Receipt", "Date", "Guest", "Room", "Amount (USD)", "Received by", "Cash is", "Note"]];
    cashPayments.forEach((p) =>
      rows.push([p.receiptNo, formatDateTime(p.time), p.guestName, p.roomName, p.amount.toFixed(2), p.receivedByName, statusText(p), p.note]),
    );
    downloadCsv("cash-payments.csv", rows);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold text-jungle">Cash payments</h2>
        <div className="flex gap-3">
          {isAdmin && data && (
            <button onClick={exportCsv} className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-100">
              Download CSV
            </button>
          )}
          {!isAdmin && data && (
            <button onClick={handOver} disabled={busy || data.summary.myWithMe <= 0} className={accentButton}>
              Hand over cash {data.summary.myWithMe > 0 ? `(${money(data.summary.myWithMe)})` : ""}
            </button>
          )}
        </div>
      </div>

      {notice && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {!data && !error && <p className="mt-5 text-stone-600">Loading payments…</p>}

      {data && (
        <div className="mt-6 space-y-8">
          <PaymentSummary summary={data.summary} isAdmin={isAdmin} />
          <HandoverList handovers={data.handovers} isAdmin={isAdmin} busy={busy} onConfirm={(id, counted, note) => run(() => confirmHandover(id, counted, note), "Handover recorded.")} />
          <PaymentsTable payments={cashPayments} isAdmin={isAdmin} onReceipt={setReceipt} onVoid={voidIt} />
          {isAdmin && cardPayments.length > 0 && <CardPayments payments={cardPayments} onReceipt={setReceipt} />}
        </div>
      )}

      {receipt && <ReceiptModal payment={receipt} onClose={() => setReceipt(null)} />}
    </div>
  );
}
