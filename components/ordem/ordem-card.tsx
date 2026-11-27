"use client";

import Link from "next/link";
import { useMe } from "@/components/app-shell/me-gate";
import { StatusTag, UrgenciaTag } from "@/components/ordem/badges";
import { buttonVariants } from "@/components/ui/button";
import { formatBRLCompacto, haQuanto } from "@/lib/format";
import { acoesOrdem, valorDestaque, nomesCategorias } from "@/lib/perfil";
import { cn } from "@/lib/utils";
import type { Ordem } from "@/types";

/**
 * Card de ordem de serviço (layout aprovado pela PO): urgência + local, título, "aberta há … · N propostas"
 * e, à direita, o menor valor com o botão de ação. Menos ruído que tabela: uma linha de leitura por card.
 */
export function OrdemCard({ ordem: c, mostrarCondominio }: { ordem: Ordem; mostrarCondominio?: boolean }) {
  const me = useMe();
  const a = acoesOrdem(me, c);
  const v = valorDestaque(c);
  const encerrado = c.status === "CONCLUIDO" || c.status === "CANCELADO";
  const semPropostas = c.totalPropostas === 0 && c.status === "ABERTO";
  const decidindo = c.status === "ABERTO" || c.status === "AGUARDANDO_APROVACAO";
  const podeComparar = a.verPropostas && c.totalPropostas > 0 && decidindo;

  const detalhe = `/ordens/${c.id}`;
  const local = mostrarCondominio ? `${c.condominio.nome}, ${c.local}` : c.local;
  const propostas = c.totalPropostas === 0 ? "aguardando propostas" : `${c.totalPropostas} ${c.totalPropostas === 1 ? "proposta recebida" : "propostas recebidas"}`;

  // O layout responde à largura do próprio card (container query), não da tela: no painel a coluna é
  // mais estreita que na lista, e no tablet o card precisa empilhar mesmo com a tela "grande".
  return (
    <div className="@container entra-escalonado">
    <article
      className={cn(
        "relative flex flex-col gap-4 rounded-card border border-line bg-surface p-5 transition-[border-color,background-color] duration-150 ease-out hover:border-ink/30 has-[a:active]:bg-brand-50 has-[:focus-visible]:border-ink/40 @2xl:flex-row @2xl:items-center @2xl:gap-8 @2xl:p-6",
        (encerrado || semPropostas) && "opacity-75",
      )}
    >
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <div className="flex items-center gap-3">
            {c.urgencia === "URGENTE" ? (
              <UrgenciaTag urgencia="URGENTE" />
            ) : (
              <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-semibold leading-4 text-ink-soft">Normal</span>
            )}
            {c.status !== "ABERTO" && <StatusTag status={c.status} />}
          </div>
          <span className="text-sm text-ink-soft">{nomesCategorias(c)} · {local}</span>
        </div>
        {/* O link do título cobre o card inteiro; o botão da direita fica acima dele */}
        <h3 className="text-lg font-semibold leading-snug">
          <Link href={detalhe} className="after:absolute after:inset-0 after:content-['']">{c.titulo}</Link>
        </h3>
        <p className="text-sm text-ink-soft">
          Aberta {haQuanto(c.createdAt)} · {propostas}
          {c.status === "ABERTO" && c.totalPropostas > 0 && c.totalPropostas < 3 && <span className="font-medium text-st-espera"> · {3 - c.totalPropostas === 1 ? "falta 1" : `faltam ${3 - c.totalPropostas}`} para o mínimo</span>}
        </p>
      </div>

      <div className="flex items-center justify-between gap-5 border-t border-line pt-4 @2xl:shrink-0 @2xl:border-0 @2xl:pt-0">
        <div className="@2xl:text-right">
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
    </div>
  );
}
