// Small building blocks shared by every setup page.
//
//   useResource   load data, and reload it with refresh()
//   useAction     run a button action; on success: toast + automatic refresh()
//   useEditor     state of the add / edit form window
//   useDelete     state of the "are you sure?" window

import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "../utils/errors";
import { useToast } from "./useToast";

// `loader` must be a stable function (defined outside the component).
export function useResource(loader) {
  const [state, setState] = useState({ data: null, error: "", loading: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loader()
      .then((data) => {
        if (!cancelled) setState({ data, error: "", loading: false });
      })
      .catch((e) => {
        if (!cancelled)
          setState((s) => ({
            ...s,
            error: errorMessage(e, "Could not load the data."),
            loading: false,
          }));
      });
    return () => {
      cancelled = true;
    };
  }, [loader, version]);

  // Keeps the old rows on screen while the new ones load, so the page does not flash.
  const refresh = useCallback(() => {
    setState((s) => ({ ...s, error: "", loading: true }));
    setVersion((v) => v + 1);
  }, []);

  return { ...state, refresh };
}

// run(work, "Saved") -> { ok: true } or { ok: false, error: "..." }
// After a successful action the page is refreshed automatically.
export function useAction(refresh) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const run = useCallback(
    async (work, successMessage) => {
      setBusy(true);
      try {
        await work();
        if (successMessage) toast.success(successMessage);
        refresh();
        return { ok: true };
      } catch (e) {
        return { ok: false, error: errorMessage(e, "Something went wrong.") };
      } finally {
        setBusy(false);
      }
    },
    [refresh, toast]
  );

  return { run, busy };
}

export function useEditor(emptyForm) {
  const [target, setTarget] = useState({ open: false, id: null });
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const openNew = (values = emptyForm) => {
    setForm(values);
    setError("");
    setTarget({ open: true, id: null });
  };
  const openEdit = (row, values) => {
    setForm(values);
    setError("");
    setTarget({ open: true, id: row.id });
  };
  const close = () => setTarget({ open: false, id: null });
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return {
    open: target.open,
    id: target.id,
    isNew: target.id === null,
    form,
    setForm,
    set,
    error,
    setError,
    openNew,
    openEdit,
    close,
  };
}

export function useDelete(run) {
  const [row, setRow] = useState(null);
  const [error, setError] = useState("");

  const ask = (r) => {
    setError("");
    setRow(r);
  };
  const cancel = () => setRow(null);
  const confirm = async (remove, successMessage) => {
    const result = await run(() => remove(row), successMessage);
    if (result.ok) setRow(null);
    else setError(result.error);
  };

  return { row, error, ask, cancel, confirm };
}
