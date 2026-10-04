"use client";

import { useRef, type ReactNode } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ESTRELA = "★";

export function StarsDisplay({ nota }: { nota: number }) {
  return (
    <span className="text-lg leading-none tracking-wider" role="img" aria-label={`Nota ${nota} de 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= nota ? "text-st-espera" : "text-line"}>{ESTRELA}</span>
      ))}
    </span>
  );
}

const ROTULO_NOTA = ["", "Ruim", "Abaixo do esperado", "Bom", "Muito bom", "Excelente"];

/** Cinco quadrados de 48 px; as estrelas até a nota ficam cheias e a escolhida ganha borda grafite. */
export function StarsInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div>
      <div role="radiogroup" aria-label="Nota geral" className="flex gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} ${n === 1 ? "estrela" : "estrelas"}`}
            onClick={() => onChange(n)}
            className={cn(
              "grid size-12 place-items-center rounded-control bg-surface text-2xl leading-none transition-colors hover:bg-brand-50",
              value === n ? "border-2 border-ink" : "border border-ink/15",
              n <= value ? "text-st-espera" : "text-ink-soft/35",
            )}
          >
            {ESTRELA}
          </button>
        ))}
      </div>
      <p className="mt-2 h-5 text-sm text-ink-soft">{ROTULO_NOTA[value]}</p>
    </div>
  );
}

/**
 * Confirmação em bottom sheet no celular (e janela centralizada no desktop), usando <dialog> nativo:
 * já traz foco preso, Esc para fechar e fundo escurecido.
 */
export function ConfirmButton({
  children,
  confirmTitle,
  confirmText,
  confirmLabel = "Confirmar",
  onConfirm,
  extra,
  confirmDisabled,
  ...props
}: ButtonProps & {
  confirmTitle: string;
  confirmText?: string;
  confirmLabel?: string;
  onConfirm: () => void;
  /** Conteúdo entre o texto e os botões (ex.: campo de motivo). */
  extra?: ReactNode;
  /** Trava o botão de confirmar (ex.: falta anexar um arquivo no `extra`). */
  confirmDisabled?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const destrutivo = props.variant === "dangerOutline" || props.variant === "danger";

  return (
    <>
      <Button {...props} onClick={() => ref.current?.showModal()}>
        {children}
      </Button>
      <dialog
        ref={ref}
        onClick={(e) => e.target === ref.current && ref.current?.close()}
        className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none rounded-t-[20px] border-0 bg-surface p-0 text-ink backdrop:bg-ink/40 md:inset-0 md:m-auto md:h-fit md:w-[26rem] md:rounded-card"
      >
        <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line md:hidden" aria-hidden />
          <h2 className="text-lg">{confirmTitle}</h2>
          {confirmText && <p className="mt-1.5 text-sm text-ink-soft">{confirmText}</p>}
          {extra && <div className="mt-4">{extra}</div>}
          <div className="mt-5 flex flex-col gap-2">
            <Button
              size="lg"
              variant={destrutivo ? "danger" : "accent"}
              disabled={confirmDisabled}
              onClick={() => {
                ref.current?.close();
                onConfirm();
              }}
            >
              {confirmLabel}
            </Button>
            <Button size="lg" variant="ghost" onClick={() => ref.current?.close()}>
              Voltar
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}

/**
 * Ação principal fixa na borda inferior, só no celular (fica acima da barra de navegação).
 * Já reserva o espaço para o conteúdo não ficar escondido atrás dela.
 */
export function BarraAcao({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="h-20 md:hidden" aria-hidden />
      <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur md:hidden">
        {children}
      </div>
    </>
  );
}
