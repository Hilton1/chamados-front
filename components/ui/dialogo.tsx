"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Classes comuns às janelas: bottom sheet no celular, centralizada no desktop (animação em globals.css, `dialog.janela`). */
export const JANELA =
  "janela fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none rounded-t-[20px] border-0 bg-surface p-0 text-ink md:inset-0 md:m-auto md:h-fit md:rounded-card";

/** Janela controlada (bottom sheet no celular, centralizada no desktop), sobre <dialog> nativo. */
export function Dialogo({ aberto, onFechar, titulo, children }: { aberto: boolean; onFechar: () => void; titulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  // Ao fechar, o conteúdo continua o mesmo até a animação de saída acabar (quem chama costuma zerar o
  // estado que alimenta título e formulário). Cada abertura é uma "geração" nova, que remonta o conteúdo.
  const [vista, setVista] = useState({ aberto, titulo, children, geracao: aberto ? 1 : 0 });
  if (aberto && (!vista.aberto || vista.titulo !== titulo || vista.children !== children)) {
    setVista({ aberto: true, titulo, children, geracao: vista.aberto ? vista.geracao : vista.geracao + 1 });
  } else if (!aberto && vista.aberto) {
    setVista({ ...vista, aberto: false });
  }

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
      className={`${JANELA} max-h-[90dvh] overflow-y-auto md:w-[30rem]`}
    >
      {vista.geracao > 0 && (
        <div key={vista.geracao} className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line md:hidden" aria-hidden />
          <h2 className="mb-4 text-lg">{vista.titulo}</h2>
          {vista.children}
        </div>
      )}
    </dialog>
  );
}
