import { cn } from "@/lib/utils";
import type { StatusChamado, StatusProposta, Urgencia } from "@/types";

export const STATUS_LABEL: Record<StatusChamado, string> = {
  ABERTO: "Recebendo propostas",
  AGUARDANDO_APROVACAO: "Aguardando aprovação",
  EM_EXECUCAO: "Em execução",
  CONCLUIDO: "Concluído",
  CANCELADO: "Cancelado",
};

// Classes escritas por extenso para o Tailwind enxergá-las.
const TEXTO: Record<StatusChamado, string> = {
  ABERTO: "text-st-aberto bg-st-aberto/10",
  AGUARDANDO_APROVACAO: "text-st-espera bg-st-espera/10",
  EM_EXECUCAO: "text-st-exec bg-st-exec/10",
  CONCLUIDO: "text-st-ok bg-st-ok/10",
  CANCELADO: "text-st-cancel bg-st-cancel/10",
};
const PONTO: Record<StatusChamado, string> = {
  ABERTO: "bg-st-aberto",
  AGUARDANDO_APROVACAO: "bg-st-espera",
  EM_EXECUCAO: "bg-st-exec",
  CONCLUIDO: "bg-st-ok",
  CANCELADO: "bg-st-cancel",
};

/**
 * Situação do chamado. `dot` (ponto + texto) nas listas densas; `pill` (fundo translúcido) em cabeçalhos e detalhes.
 * Sempre texto junto da cor.
 */
export function StatusTag({ status, variant = "dot", className }: { status: StatusChamado; variant?: "dot" | "pill"; className?: string }) {
  const ponto = <span className={cn("size-1.5 shrink-0 rounded-full", PONTO[status])} aria-hidden />;
  if (variant === "pill")
    return (
      <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium", TEXTO[status], className)}>
        {ponto}
        {STATUS_LABEL[status]}
      </span>
    );
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-ink", className)}>
      {ponto}
      {STATUS_LABEL[status]}
    </span>
  );
}

/** A única peça em cor de alerta sólida no sistema inteiro. */
export function UrgenciaTag({ urgencia }: { urgencia: Urgencia }) {
  if (urgencia === "NORMAL") return null;
  return (
    <span className="inline-flex items-center rounded-full bg-urgent px-2 py-0.5 text-[11px] font-semibold leading-4 text-white">
      Urgente
    </span>
  );
}

const PROPOSTA: Record<StatusProposta, { label: string; texto: string; ponto: string }> = {
  ENVIADA: { label: "Enviada", texto: "text-st-aberto bg-st-aberto/10", ponto: "bg-st-aberto" },
  TRANSFERIDA: { label: "Transferida ao síndico", texto: "text-st-espera bg-st-espera/10", ponto: "bg-st-espera" },
  ACEITA: { label: "Aprovada", texto: "text-st-ok bg-st-ok/10", ponto: "bg-st-ok" },
  RECUSADA: { label: "Não selecionada", texto: "text-st-cancel bg-st-cancel/10", ponto: "bg-st-cancel" },
  CANCELADA: { label: "Cancelada", texto: "text-st-cancel bg-st-cancel/10", ponto: "bg-st-cancel" },
};

export function PropostaTag({ status, variant = "pill" }: { status: StatusProposta; variant?: "dot" | "pill" }) {
  const p = PROPOSTA[status];
  const ponto = <span className={cn("size-1.5 shrink-0 rounded-full", p.ponto)} aria-hidden />;
  if (variant === "dot")
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-ink">
        {ponto}
        {p.label}
      </span>
    );
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium", p.texto)}>
      {ponto}
      {p.label}
    </span>
  );
}

const fmtNota = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function Nota({ media, total }: { media: number; total: number }) {
  return (
    <span className="font-num text-sm text-ink">
      <span className="text-st-espera" aria-hidden>★</span> {fmtNota.format(media)}
      <span className="text-ink-soft"> · {total} {total === 1 ? "avaliação" : "avaliações"}</span>
    </span>
  );
}
