"use client";

import Link from "next/link";
import { useMe } from "@/components/app-shell/me-gate";
import { StatusTag, UrgenciaTag } from "@/components/chamado/badges";
import { buttonVariants } from "@/components/ui/button";
import { formatBRLCompacto, haQuanto } from "@/lib/format";
import { acoesChamado, valorDestaque } from "@/lib/perfil";
import { cn } from "@/lib/utils";
import type { Chamado } from "@/types";

/**
 * Card de chamado (layout aprovado pela PO): urgência + local, título, "aberto há … · N propostas"
 * e, à direita, o menor valor com o botão de ação. Menos ruído que tabela: uma linha de leitura por card.
 */
export function ChamadoCard({ chamado: c, mostrarCondominio }: { chamado: Chamado; mostrarCondominio?: boolean }) {
  const me = useMe();
  const a = acoesChamado(me, c);
  const v = valorDestaque(c);
  const encerrado = c.status === "CONCLUIDO" || c.status === "CANCELADO";
  const semPropostas = c.totalPropostas === 0 && c.status === "ABERTO";
  const decidindo = c.status === "ABERTO" || c.status === "AGUARDANDO_APROVACAO";
  const podeComparar = a.verPropostas && c.totalPropostas > 0 && decidindo;

  const detalhe = `/chamados/${c.id}`;
  const local = mostrarCondominio ? `${c.condominio.nome}, ${c.local}` : c.local;
  const propostas = c.totalPropostas === 0 ? "aguardando propostas" : `${c.totalPropostas} ${c.totalPropostas === 1 ? "proposta recebida" : "propostas recebidas"}`;

  return (
    <article
      className={cn(
        "relative flex flex-col gap-4 rounded-card border border-line bg-surface p-5 transition-colors hover:border-ink/30 md:flex-row md:items-center md:gap-8 md:p-6",
        (encerrado || semPropostas) && "opacity-75",
      )}
    >
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {c.urgencia === "URGENTE" ? (
            <UrgenciaTag urgencia="URGENTE" />
          ) : (
            <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-semibold leading-4 text-ink-soft">Normal</span>
          )}
          <span className="text-sm text-ink-soft">{c.categoria.nome} · {local}</span>
          {c.status !== "ABERTO" && <StatusTag status={c.status} />}
        </div>
        {/* O link do título cobre o card inteiro; o botão da direita fica acima dele */}
        <h3 className="text-lg font-semibold leading-snug">
          <Link href={detalhe} className="after:absolute after:inset-0 after:content-['']">{c.titulo}</Link>
        </h3>
        <p className="text-sm text-ink-soft">
          Aberto {haQuanto(c.createdAt)} · {propostas}
          {c.status === "ABERTO" && c.totalPropostas > 0 && c.totalPropostas < 3 && <span className="font-medium text-st-espera"> · faltam {3 - c.totalPropostas} para o mínimo</span>}
        </p>
      </div>

      <div className="flex items-center justify-between gap-5 border-t border-line pt-4 md:shrink-0 md:border-0 md:pt-0">
        <div className="md:text-right">
          <p className="text-xs text-ink-soft">{v?.rotulo ?? "Menor valor"}</p>
          <p className={cn("font-num text-2xl font-semibold tracking-tight", !v && "text-ink-soft")}>{v ? formatBRLCompacto(v.valor) : "—"}</p>
        </div>
        {podeComparar ? (
          <Link href={`${detalhe}/comparar`} className={cn(buttonVariants({ variant: "accent" }), "relative z-10 min-w-[7.5rem]")}>
            {me.perfil === "SINDICO" && c.status === "AGUARDANDO_APROVACAO" ? "Revisar" : "Comparar"}
          </Link>
        ) : (
          <span className={cn(buttonVariants({ variant: "outline" }), "min-w-[7.5rem] text-ink-soft")}>{semPropostas ? "Sem propostas" : "Ver detalhes"}</span>
        )}
      </div>
    </article>
  );
}
