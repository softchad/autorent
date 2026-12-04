"use client";

import type { ReactNode } from "react";
import BaseModal from "@/app/components/BaseModal";

type Props = {
  title: string;
  confirmLabel: string;
  children: ReactNode;
  onClose: () => void;
  onConfirm: () => void;
  busy: boolean;
  disabled?: boolean;
  error?: string | null;
  destructive?: boolean;
};

export default function ConfirmActionModal({
  title, confirmLabel, children, onClose, onConfirm, busy,
  disabled = false, error, destructive = false,
}: Props) {
  const confirmStyle = destructive ? "bg-rose-700 hover:bg-rose-800" : "bg-[#0F597B] hover:bg-[#0C4A66]";

  return (
    <BaseModal
      title={title}
      isOpen
      onClose={() => { if (!busy) onClose(); }}
      actions={
        <>
          <button type="button" onClick={onClose} disabled={busy} className="rounded-lg border border-[#1C2B3A] px-3 py-2 text-[#F7F7F7] disabled:opacity-50">
            Grįžti
          </button>
          <button type="button" onClick={onConfirm} disabled={busy || disabled} className={`rounded-lg px-4 py-2 font-medium text-white disabled:opacity-50 ${confirmStyle}`}>
            {busy ? "Vykdoma…" : confirmLabel}
          </button>
        </>
      }
    >
      {children}
      {error && <p role="alert" className="mt-3 whitespace-pre-wrap text-red-400">{error}</p>}
    </BaseModal>
  );
}
