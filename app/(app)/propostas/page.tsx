"use client";

import Link from "next/link";
import { nomesCategorias } from "@/lib/perfil";
import { PropostaTag } from "@/components/ordem/badges";
import { EmptyState, PageHeader, SectionLabel, Skeleton } from "@/components/ui/card";
import { formatBRL, formatDataHora } from "@/lib/format";
import { useMinhasPropostas } from "@/lib/queries";
import type { Ordem } from "@/types";

/** Aprovada ou já encerrada abre o serviço (endereço, comprovação); as demais, o mural para editar. */
const destino = (c: Ordem) =>
  c.minhaProposta?.status === "ACEITA" ? `/propostas/${c.id}` : `/mural/${c.id}`;

function Linha({ c }: { c: Ordem }) {
  const p = c.minhaProposta!;
  return (
    <Link href={destino(c)} className="flex items-start justify-between gap-4 border-b border-line px-4 py-3 last:border-b-0 hover:bg-brand-50">
      <div className="min-w-0">
        <p className="font-mono text-xs text-ink-soft">#{c.numero}</p>
        <p className="font-medium leading-snug">{c.titulo}</p>
        <p className="mt-1 text-sm text-ink-soft">{nomesCategorias(c)} · {c.condominio.bairro}</p>
      </div>
      <div className="shrink-0 space-y-1 text-right">
        <p className="font-num font-semibold">{formatBRL(p.valor)}</p>
        {c.status === "CANCELADO" ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink"><span className="size-1.5 rounded-full bg-st-cancel" aria-hidden />Ordem de serviço cancelada</span>
        ) : (
          <PropostaTag status={p.status} variant="dot" />
        )}
        <p className="text-xs text-ink-soft">
          <span className="font-num">{formatDataHora(p.createdAt)}</span>
        </p>
      </div>
    </Link>
  );
}

export default function MinhasPropostasPage() {
  const { data, isLoading } = useMinhasPropostas();
  const lista = data ?? [];

  const andamento = lista.filter((c) => c.minhaProposta?.status === "ACEITA" && c.status === "EM_EXECUCAO");
  const decisao = lista.filter((c) => ["ENVIADA", "TRANSFERIDA"].includes(c.minhaProposta!.status) && ["ABERTO", "AGUARDANDO_APROVACAO"].includes(c.status));
  const concluidos = lista.filter((c) => c.minhaProposta?.status === "ACEITA" && c.status === "CONCLUIDO");
  const encerradas = lista.filter((c) => !andamento.includes(c) && !decisao.includes(c) && !concluidos.includes(c));

  const grupos = [
    { titulo: "Serviços em andamento", itens: andamento },
    { titulo: "Aguardando decisão", itens: decisao },
    { titulo: "Serviços concluídos", itens: concluidos },
    { titulo: "Não selecionadas, canceladas ou encerradas", itens: encerradas },
  ].filter((g) => g.itens.length > 0);

  return (
    <>
      <PageHeader title="Minhas propostas" description="Acompanhe o que você enviou. Os serviços aprovados mostram o endereço e permitem enviar comprovação." />
      {isLoading ? (
        <Skeleton className="h-48" />
      ) : grupos.length === 0 ? (
        <EmptyState title="Você ainda não enviou propostas" description="Veja as ordens de serviço abertas no mural e envie a primeira." action={<Link href="/mural" className="font-medium underline underline-offset-2">Ir para o mural</Link>} />
      ) : (
        <div className="overflow-hidden rounded-card border border-line bg-surface">
          {grupos.map((g) => (
            <section key={g.titulo}>
              <SectionLabel count={g.itens.length}>{g.titulo}</SectionLabel>
              {g.itens.map((c) => <Linha key={c.id} c={c} />)}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
