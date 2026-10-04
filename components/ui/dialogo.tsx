"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Janela controlada (bottom sheet no celular, centralizada no desktop), sobre <dialog> nativo. */
export function Dialogo({ aberto, onFechar, titulo, children }: { aberto: boolean; onFechar: () => void; titulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);
  return (
    <dialog
      ref={ref}
      onClose={onFechar}
      onClick={(e) => e.target === ref.current && onFechar()}
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-[20px] border-0 bg-surface p-0 text-ink backdrop:bg-ink/40 md:inset-0 md:m-auto md:h-fit md:w-[30rem] md:rounded-card"
    >
      {aberto && (
        <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line md:hidden" aria-hidden />
          <h2 className="mb-4 text-lg">{titulo}</h2>
          {children}
        </div>
      )}
    </dialog>
  );
}
