"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function Modal({ open, onClose, label, className, children }: {
  open: boolean; onClose: () => void; label: string; className?: string; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return <dialog ref={ref} aria-label={label} className={className}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    {open && children}
  </dialog>;
}
