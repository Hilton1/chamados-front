"use client";

import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { useMe } from "@/components/app-shell/me-gate";
import { Nota, PropostaTag, UrgenciaTag } from "@/components/chamado/badges";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState, Skeleton } from "@/components/ui/card";
import { ConfirmButton } from "@/components/ui/extras";
import { formatBRLCompacto, formatDispCurta, formatDuracaoLonga } from "@/lib/format";
import { acoesChamado } from "@/lib/perfil";
import { useChamado } from "@/lib/queries";
import { useAcoes } from "@/lib/use-acoes";
import { cn } from "@/lib/utils";
import type { Proposta } from "@/types";

type Selo = "Melhor custo" | "Mais rápido" | "Melhor nota";

/** Quem ganha em cada critério entre as propostas ainda em disputa. */
function vencedores(ps: Proposta[]) {
  const ativas = ps.filter((p) => p.status !== "CANCELADA" && p.status !== "RECUSADA");
  if (ativas.length < 2) return {} as Partial<Record<Selo, string>>;
  const termino = (p: Proposta) => +new Date(p.disponivelEm) + p.tempoExecucaoHoras * 3_600_000;
  const menor = (fn: (p: Proposta) => number) => ativas.reduce((a, b) => (fn(b) < fn(a) ? b : a)).id;
  const comNota = ativas.filter((p) => p.fornecedor.totalAvaliacoes > 0);
  return {
    "Melhor custo": menor((p) => p.valor),
    "Mais rápido": menor(termino),
    ...(comNota.length > 1 ? { "Melhor nota": comNota.reduce((a, b) => (b.fornecedor.mediaAvaliacao > a.fornecedor.mediaAvaliacao ? b : a)).id } : {}),
  } as Partial<Record<Selo, string>>;
}

const Rotulo = ({ children }: { children: string }) => <div className="text-xs text-ink-soft">{children}</div>;

/**
 * Comparar propostas (layout aprovado pela PO): uma coluna-cartão por fornecedor com selo, nota, valor,
 * disponibilidade e execução. No celular vira carrossel horizontal.
 */
export function CompararPropostas({ id }: { id: string }) {
  const me = useMe();
  const { data: c, isLoading } = useChamado(id);
  const ir = useAcoes(id);

  if (isLoading) return <Skeleton className="h-96" />;

  const a = c ? acoesChamado(me, c) : undefined;
  if (!c || !a?.verPropostas)
    return (
      <EmptyState
        title="Comparação indisponível"
        description="Só a administradora e o síndico do condomínio comparam propostas."
        action={<Link href="/chamados" className={buttonVariants()}>Voltar aos chamados</Link>}
      />
    );

  const props = c.propostas;
  const ganha = vencedores(props);
  const custo = ganha["Melhor custo"];
  const destacada = props.find((p) => p.status === "INDICADA" || p.status === "ACEITA")?.id ?? custo;
  const carregando = ir.indicar.isPending ? ir.indicar.variables : ir.aprovar.isPending ? ir.aprovar.variables : undefined;
  const erro = ir.indicar.error ?? ir.aprovar.error;

  const acao = (p: Proposta) => {
    if (a.indicar && (p.status === "ENVIADA" || p.status === "INDICADA"))
      return (
        <Button
          size="lg"
          variant={p.id === destacada ? "accent" : "outline"}
          className="w-full"
          disabled={p.status === "INDICADA"}
          loading={carregando === p.id}
          onClick={() => ir.indicar.mutate(p.id)}
        >
          {p.status === "INDICADA" ? "Indicada ao síndico" : "Indicar ao síndico"}
        </Button>
      );
    if (a.aprovar && p.status === "INDICADA")
      return (
        <ConfirmButton
          size="lg"
          variant="accent"
          className="w-full"
          loading={carregando === p.id}
          confirmTitle={`Aprovar a proposta de ${p.fornecedor.razaoSocial}?`}
          confirmText="As outras propostas serão recusadas e o chamado passa para execução."
          confirmLabel="Sim, aprovar"
          onConfirm={() => ir.aprovar.mutate(p.id)}
        >
          Aprovar proposta
        </ConfirmButton>
      );
    return <div className="flex h-12 items-center"><PropostaTag status={p.status} /></div>;
  };

  return (
    <>
      <Link href={`/chamados/${c.id}`} className="mb-5 inline-flex h-9 items-center rounded-full bg-brand-100 px-3.5 text-sm font-medium text-ink hover:bg-brand-50">
        ← Voltar ao chamado
      </Link>

      <header className="mb-6 flex items-end justify-between gap-6">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {c.urgencia === "URGENTE" && <UrgenciaTag urgencia="URGENTE" />}
            <span className="text-sm text-ink-soft">{c.categoria.nome} · {c.condominio.nome}, {c.local}</span>
          </div>
          <h1 className="text-[1.65rem] leading-tight sm:text-4xl">{c.titulo}</h1>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-xs text-ink-soft">Propostas recebidas</div>
          <div className="font-num text-4xl font-semibold leading-none sm:text-5xl">{props.length}</div>
        </div>
      </header>

      {c.status === "ABERTO" && props.length < 3 && (
        <p role="status" className="mb-5 rounded-control bg-st-espera/10 px-4 py-3 text-sm text-st-espera">
          Recomendamos <strong>pelo menos 3 propostas</strong> antes de decidir. Este chamado tem <span className="font-num">{props.length}</span>.
        </p>
      )}
      {erro && <p role="alert" className="mb-5 rounded-control bg-urgent/10 px-4 py-3 text-sm text-urgent">{erro.message}</p>}

      {props.length === 0 ? (
        <EmptyState title="Nenhuma proposta ainda" description="Os fornecedores da categoria já veem este chamado no mural." />
      ) : (
        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] md:gap-4 md:overflow-visible md:px-0">
          {props.map((p) => {
            const selos = (Object.keys(ganha) as Selo[]).filter((s) => ganha[s] === p.id);
            const semHistorico = p.fornecedor.totalAvaliacoes === 0;
            const inativa = p.status === "RECUSADA" || p.status === "CANCELADA";
            return (
              <article
                key={p.id}
                className={cn(
                  "flex w-[85%] shrink-0 snap-center flex-col gap-5 rounded-card border bg-surface p-5 md:w-auto",
                  p.id === destacada ? "border-2 border-ink" : "border-line",
                  inativa && "opacity-60",
                )}
              >
                <div className="flex min-h-6 flex-wrap gap-1.5">
                  {selos.map((s, i) => (
                    <span key={s} className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none", i === 0 && s === "Melhor custo" ? "bg-accent text-ink" : "bg-brand-100 text-ink-soft")}>{s}</span>
                  ))}
                  {semHistorico && <span className="rounded-full border border-ink/15 px-2.5 py-1 text-[11px] font-semibold leading-none text-ink-soft">Sem histórico</span>}
                </div>

                <div className="space-y-1">
                  <h2 className="text-base font-semibold">{p.fornecedor.razaoSocial}</h2>
                  {semHistorico ? (
                    <p className="text-sm text-ink-soft">Sem avaliações ainda</p>
                  ) : (
                    <p className="font-num text-sm text-ink-soft">
                      <span className="text-st-espera" aria-hidden>★</span> {p.fornecedor.mediaAvaliacao.toFixed(1).replace(".", ",")} · {p.fornecedor.totalServicos} serviços
                    </p>
                  )}
                </div>

                <dl className="space-y-3.5 border-t border-line pt-4">
                  <div>
                    <Rotulo>Valor</Rotulo>
                    <dd className="font-num text-3xl font-semibold tracking-tight">{formatBRLCompacto(p.valor)}</dd>
                  </div>
                  <div>
                    <Rotulo>Disponível</Rotulo>
                    <dd className="font-num text-[15px]">{formatDispCurta(p.disponivelEm)}</dd>
                  </div>
                  <div>
                    <Rotulo>Execução</Rotulo>
                    <dd className="font-num text-[15px]">{formatDuracaoLonga(p.tempoExecucaoHoras)}</dd>
                  </div>
                  {!p.fornecedor.emiteNotaFiscal && <p className="text-sm font-medium text-urgent">Não emite nota fiscal</p>}
                  {p.observacao && <p className="line-clamp-2 text-sm text-ink-soft">{p.observacao}</p>}
                </dl>

                <div className="mt-auto">{acao(p)}</div>
              </article>
            );
          })}
        </div>
      )}
      {props.length > 1 && <p className="mt-3 text-center text-xs text-ink-soft md:hidden">Deslize para comparar</p>}

      <div className="mt-6 flex items-center gap-4 rounded-card bg-ink p-5 text-on-brand">
        <span className="grid size-10 shrink-0 place-items-center rounded-control bg-[#25D366] text-ink"><MessageCircle className="size-5" aria-hidden /></span>
        <div>
          <p className="font-semibold">
            {a.indicar ? "Depois que o síndico aprovar, o WhatsApp já vem com a mensagem de confirmação pronta" : "Ao aprovar, o WhatsApp já vem com a mensagem de confirmação pronta"}
          </p>
          <p className="mt-0.5 text-sm text-on-brand/70">A proposta escolhida é marcada como aprovada e as demais são recusadas automaticamente.</p>
        </div>
      </div>
    </>
  );
}
