import { useEffect, useState } from "react";
import { getHousekeepingTasks, updateHousekeepingTask } from "../../services/housekeepingService";
import { errorMessage } from "../../utils/errors";
import StatusBadge from "../StatusBadge";

export default function Housekeeping() {
  const [tasks, setTasks] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [version, setVersion] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const [notes, setNotes] = useState({});
  const [issues, setIssues] = useState({});
  useEffect(() => {
    let active = true;
    getHousekeepingTasks().then((items) => { if (active) setTasks(items); }).catch((e) => { if (active) setError(errorMessage(e, "Could not load housekeeping tasks.")); });
    return () => { active = false; };
  }, [version]);

  const update = async (task, data, message) => {
    setBusyId(task.id); setError(""); setNotice("");
    try { await updateHousekeepingTask(task.id, data); setNotice(message); setVersion((v) => v + 1); }
    catch (e) { setError(errorMessage(e, "Could not update the task.")); }
    finally { setBusyId(null); }
  };

  const openTasks = tasks?.filter((t) => t.status !== "COMPLETED") ?? [];
  return <div>
    <h2 className="font-display text-xl font-bold text-jungle">Housekeeping tasks</h2>
    <p className="mt-1 text-sm text-stone-600">A task is created automatically when reception checks a guest out. Clean the room, report issues, and mark it ready only after inspection.</p>
    {notice && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
    {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {!tasks && !error && <p className="mt-4 text-sm text-stone-500">Loading tasks…</p>}
    {tasks && <div className="mt-5 space-y-4">
      <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-white p-4 ring-1 ring-stone-200"><p className="text-xs text-stone-500">Open tasks</p><p className="font-display text-2xl font-bold text-jungle">{openTasks.length}</p></div><div className="rounded-xl bg-white p-4 ring-1 ring-stone-200"><p className="text-xs text-stone-500">In progress</p><p className="font-display text-2xl font-bold text-jungle">{tasks.filter((t) => t.status === "IN_PROGRESS").length}</p></div><div className="rounded-xl bg-white p-4 ring-1 ring-stone-200"><p className="text-xs text-stone-500">Completed</p><p className="font-display text-2xl font-bold text-jungle">{tasks.filter((t) => t.status === "COMPLETED").length}</p></div></div>
      {tasks.map((task) => <article key={task.id} className="rounded-2xl bg-white p-5 ring-1 ring-stone-200">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-display text-lg font-bold text-jungle">{task.roomName}</p><p className="text-sm text-stone-500">Guest: {task.guestName} · Booking #{task.bookingId}</p><p className="mt-1 text-xs text-stone-400">Created {new Date(task.createdAt).toLocaleString()}</p></div><StatusBadge status={task.status} /></div>
        {task.status !== "COMPLETED" && <div className="mt-4 grid gap-3 md:grid-cols-2">
          <label className="text-sm font-medium text-stone-700">Cleaning notes<textarea rows="2" value={notes[task.id] ?? task.note ?? ""} onChange={(e) => setNotes({ ...notes, [task.id]: e.target.value })} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" placeholder="Linen changed, bathroom cleaned…" /></label>
          <label className="text-sm font-medium text-stone-700">Damage / maintenance report<textarea rows="2" value={issues[task.id] ?? task.issue ?? ""} onChange={(e) => setIssues({ ...issues, [task.id]: e.target.value })} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" placeholder="Report broken items or maintenance needed" /></label>
        </div>}
        {task.issue && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Reported issue: {task.issue}</p>}
        {task.status !== "COMPLETED" && <div className="mt-4 flex flex-wrap justify-end gap-2">
          {(task.status === "PENDING" || task.status === "MAINTENANCE") && <button disabled={busyId === task.id} onClick={() => update(task, { status: "IN_PROGRESS", note: notes[task.id] ?? task.note }, task.status === "MAINTENANCE" ? "Maintenance cleared; room returned to cleaning." : "Cleaning started.")} className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700">{task.status === "MAINTENANCE" ? "Maintenance resolved · resume cleaning" : "Start cleaning"}</button>}
          <button disabled={busyId === task.id || !(issues[task.id] ?? task.issue ?? "").trim()} onClick={() => update(task, { status: "MAINTENANCE", issue: issues[task.id] ?? task.issue, note: notes[task.id] ?? task.note }, "Issue reported. Room moved to Maintenance and is unavailable for booking.")} className="rounded-lg border border-amber-300 px-4 py-2 text-sm font-semibold text-amber-800 disabled:opacity-40">Report issue</button>
          <button disabled={busyId === task.id || task.status !== "IN_PROGRESS"} onClick={() => update(task, { status: "COMPLETED", note: notes[task.id] ?? task.note, issue: issues[task.id] ?? task.issue }, "Cleaning completed. Room status changed to Available.")} className="rounded-lg bg-jungle px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">Complete & mark ready</button>
        </div>}
        {task.status === "COMPLETED" && <p className="mt-3 text-sm font-medium text-green-700">Room inspected and marked Available.</p>}
      </article>)}
      {tasks.length === 0 && <div className="rounded-xl bg-white p-8 text-center text-sm text-stone-500 ring-1 ring-stone-200">No housekeeping tasks yet. A task will appear here after guest check-out.</div>}
    </div>}
  </div>;
}
