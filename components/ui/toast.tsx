"use client";

import { AlertCircle, Check, Info, X } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

/**
 * Avisos rápidos ("Ordem de serviço aberta.", "Não foi possível enviar…").
 * Store no módulo para poder ser chamado de qualquer lugar (mutações, cliente HTTP) sem provider:
 * `toast.sucesso("…")`, `toast.erro("…")`. O <Toaster /> fica uma vez no layout raiz.
 */
type Tom = "sucesso" | "erro" | "info";
interface Aviso {
  id: number;
  tom: Tom;
  texto: string;
}

const DURACAO: Record<Tom, number> = { sucesso: 4000, info: 5000, erro: 8000 };
const MAX_VISIVEIS = 3;

let avisos: Aviso[] = [];
let seq = 0;
const ouvintes = new Set<() => void>();
const emitir = () => ouvintes.forEach((f) => f());

function fechar(id: number) {
  avisos = avisos.filter((a) => a.id !== id);
  emitir();
}

function mostrar(tom: Tom, texto: string) {
  // Mesmo texto já na tela (ex.: duas consultas falhando juntas): não repete.
  if (avisos.some((a) => a.tom === tom && a.texto === texto)) return;
  avisos = [...avisos, { id: ++seq, tom, texto }].slice(-MAX_VISIVEIS);
  emitir();
}

export const toast = {
  sucesso: (texto: string) => mostrar("sucesso", texto),
  erro: (texto: string) => mostrar("erro", texto),
  info: (texto: string) => mostrar("info", texto),
  fechar,
};

const assinar = (f: () => void) => {
  ouvintes.add(f);
  return () => {
    ouvintes.delete(f);
  };
};
const VAZIO: Aviso[] = [];

function ItemAviso({ a }: { a: Aviso }) {
  useEffect(() => {
    const t = setTimeout(() => fechar(a.id), DURACAO[a.tom]);
    return () => clearTimeout(t);
  }, [a.id, a.tom]);

  const Icone = a.tom === "sucesso" ? Check : a.tom === "erro" ? AlertCircle : Info;
  return (
    <div
      className={cn(
        "pointer-events-auto flex w-full items-start gap-3 rounded-card border px-4 py-3 text-sm motion-safe:animate-[cc-toast-entrar_180ms_ease-out]",
        a.tom === "erro" ? "border-urgent/30 bg-surface text-ink" : "border-ink bg-ink text-on-brand",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "mt-px grid size-5 shrink-0 place-items-center rounded-full",
          a.tom === "sucesso" && "bg-accent text-ink",
          a.tom === "info" && "bg-on-brand/15 text-on-brand",
          a.tom === "erro" && "bg-urgent text-white",
        )}
      >
        <Icone className="size-3.5" strokeWidth={2.5} />
      </span>
      <p className="min-w-0 flex-1 leading-snug">{a.texto}</p>
      <button
        type="button"
        onClick={() => fechar(a.id)}
        aria-label="Fechar aviso"
        className={cn(
          "-my-1.5 -mr-2 grid size-8 shrink-0 place-items-center rounded-control",
          a.tom === "erro" ? "text-ink-soft hover:bg-brand-100" : "text-on-brand/70 hover:bg-on-brand/10",
        )}
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}

/** Regiões aria-live sempre montadas (leitores de tela só anunciam o que entra numa região existente). */
export function Toaster() {
  const lista = useSyncExternalStore(assinar, () => avisos, () => VAZIO);
  const pilha = "pointer-events-none flex flex-col gap-2";
  return (
    <>
      <style>{`@keyframes cc-toast-entrar{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}`}</style>
      {/* Celular: no topo (embaixo ficam a barra de navegação e a ação fixa). Desktop: canto inferior direito. */}
      <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.75rem)] z-50 flex justify-center px-4 md:inset-x-auto md:top-auto md:right-6 md:bottom-6 md:px-0">
        <div className="flex w-full max-w-sm flex-col gap-2">
          <div role="status" aria-live="polite" className={pilha}>
            {lista.filter((a) => a.tom !== "erro").map((a) => <ItemAviso key={a.id} a={a} />)}
          </div>
          <div role="alert" aria-live="assertive" className={pilha}>
            {lista.filter((a) => a.tom === "erro").map((a) => <ItemAviso key={a.id} a={a} />)}
          </div>
        </div>
      </div>
    </>
  );
}
