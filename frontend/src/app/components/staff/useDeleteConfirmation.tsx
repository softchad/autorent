import { useRef, useState } from "react";
import ConfirmActionModal from "./ConfirmActionModal";

type PendingAction = { message: string; run: () => Promise<void> };

export function useDeleteConfirmation() {
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);

  function confirmDelete(message: string, run: () => Promise<void>) {
    setError(null);
    setPending({ message, run });
  }

  async function submit() {
    if (!pending || running.current) return;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      await pending.run();
      setPending(null);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Nepavyko ištrinti įrašo.");
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  const confirmation = pending && (
    <ConfirmActionModal title="Patvirtinkite ištrynimą" confirmLabel="Ištrinti" destructive
      busy={busy} error={error} onClose={() => setPending(null)} onConfirm={submit}>
      <p>{pending.message}</p>
    </ConfirmActionModal>
  );

  return { confirmDelete, confirmation };
}
