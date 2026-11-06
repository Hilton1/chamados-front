import { ChevronRight } from "lucide-react";
import { nomesCategorias } from "@/lib/perfil";
import Link from "next/link";
import { UrgenciaTag } from "@/components/ordem/badges";
import { formatDataHora, haQuanto, minutosDesde } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Ordem } from "@/types";

const NOVO_ATE_MIN = 6 * 60;

/** Card do mural (layout aprovado pela PO): urgência e idade em cima, título, local, e rodapé com propostas e ação. */
export function MuralItem({ ordem: c }: { ordem: Ordem }) {
  const urgente = c.urgencia === "URGENTE";
  const novo = minutosDesde(c.createdAt) < NOVO_ATE_MIN;
  const enviada = c.minhaProposta && c.minhaProposta.status !== "CANCELADA";

  return (
    <Link
      href={`/mural/${c.id}`}
      className="group entra-escalonado flex flex-col gap-3 rounded-card border border-line bg-surface p-5 transition-[border-color,background-color] duration-150 ease-out hover:border-ink/30 active:bg-brand-50"
    >
      <div className="flex items-center gap-2.5">
        {urgente ? (
          <UrgenciaTag urgencia="URGENTE" />
        ) : (
          <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-semibold leading-4 text-ink-soft">Normal</span>
        )}
        <span className="text-xs text-ink-soft">{haQuanto(c.createdAt)}</span>
        {novo && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold leading-4 text-ink">Novo</span>}
        {c.exigeNotaFiscal && <span className="rounded-full border border-ink/15 px-2 py-0.5 text-[11px] font-semibold leading-4 text-ink-soft">Exige nota fiscal</span>}
      </div>

      <div className="space-y-1.5">
        <h3 className="text-lg font-semibold leading-snug">{c.titulo}</h3>
        <p className="text-sm text-ink-soft">{nomesCategorias(c)} · {c.condominio.bairro}, {c.condominio.cidade}</p>
      </div>

      <div className="mt-1 flex items-end justify-between gap-3 border-t border-line pt-3.5">
        <div>
          <p className="text-xs text-ink-soft">
            {c.totalPropostas === 0 ? "Nenhuma proposta ainda" : <><span className="font-num font-medium text-ink">{c.totalPropostas}</span> {c.totalPropostas === 1 ? "proposta enviada" : "propostas enviadas"}</>}
          </p>
          <p className={cn("font-num mt-0.5 text-xs", urgente ? "font-medium text-urgent" : "text-ink-soft")}>Até {formatDataHora(c.prazoPropostasAte)}</p>
        </div>
        <span className="inline-flex items-center gap-1 text-sm font-semibold">
          {enviada ? "Editar proposta" : "Enviar proposta"}
          <ChevronRight className="size-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5" aria-hidden />
        </span>
      </div>
    </Link>
  );
}
