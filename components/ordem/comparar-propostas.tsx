"use client";

import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { useMe } from "@/components/app-shell/me-gate";
import { ListaArquivos } from "@/components/ordem/arquivos";
import { PropostaTag, UrgenciaTag } from "@/components/ordem/badges";
import { AprovarProposta, ReprovarProposta } from "@/components/ordem/decisao-aprovacao";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState, SkeletonCabecalho, SkeletonCards } from "@/components/ui/card";
import { ErroConsulta } from "@/components/estado-erro";
import { formatBRLCompacto, formatDispCurta, formatDuracaoLonga } from "@/lib/format";
import { acoesOrdem, nomeAprovador, nomesCategorias } from "@/lib/perfil";
import { useOrdem } from "@/lib/queries";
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
  const comNota = ativas.filter((p) => p.prestador.totalAvaliacoes > 0);
  return {
    "Melhor custo": menor((p) => p.valor),
    "Mais rápido": menor(termino),
    ...(comNota.length > 1 ? { "Melhor nota": comNota.reduce((a, b) => (b.prestador.mediaAvaliacao > a.prestador.mediaAvaliacao ? b : a)).id } : {}),
  } as Partial<Record<Selo, string>>;
}

const Rotulo = ({ children }: { children: string }) => <div className="text-xs text-ink-soft">{children}</div>;

/**
 * Comparar propostas (layout aprovado pela PO): uma coluna-cartão por prestador com selo, nota, valor,
 * disponibilidade e execução. No celular vira carrossel horizontal.
 */
export function CompararPropostas({ id }: { id: string }) {
  const me = useMe();
  const consulta = useOrdem(id);
  const { data: c, isLoading } = consulta;
  const ir = useAcoes(id);

  if (isLoading) return <><SkeletonCabecalho /><SkeletonCards quantidade={3} grade /></>;

  if (!c)
    return (
      <ErroConsulta
        consulta={consulta}
        naoEncontrado="Ordem de serviço não encontrada"
        textoNaoEncontrado="Ela pode ter sido removida ou você não tem acesso a ela com o perfil atual."
        voltar={{ href: "/ordens", rotulo: "Voltar às ordens de serviço" }}
      />
    );

  const a = acoesOrdem(me, c);
  if (!a.verPropostas)
    return (
      <EmptyState
        title="Comparação indisponível"
        description="Só a administradora, o síndico ou quem aprova no condomínio comparam propostas."
        action={<Link href={`/ordens/${c.id}`} className={buttonVariants()}>Voltar à ordem de serviço</Link>}
      />
    );

  const props = c.propostas;
  const ganha = vencedores(props);
  const custo = ganha["Melhor custo"];
  const destacada = props.find((p) => p.status === "TRANSFERIDA" || p.status === "ACEITA")?.id ?? custo;
  const carregando = ir.transferir.isPending ? ir.transferir.variables : undefined;

  const acao = (p: Proposta) => {
    if (a.transferir && (p.status === "ENVIADA" || p.status === "TRANSFERIDA"))
      return (
        <Button
          size="lg"
          variant={p.id === destacada ? "accent" : "outline"}
          className="w-full"
          disabled={p.status === "TRANSFERIDA"}
          loading={carregando === p.id}
          onClick={() => ir.transferir.mutate(p.id)}
        >
          {p.status === "TRANSFERIDA" ? "Em aprovação" : "Transferir para aprovação"}
        </Button>
      );
    // Condomínio em que a própria administradora aprova: escolhe e aprova direto.
    if (a.aprovar && c.status === "ABERTO" && p.status === "ENVIADA")
      return <AprovarProposta c={c} p={p} ir={ir} size="lg" variant={p.id === destacada ? "accent" : "outline"} className="w-full" />;
    if (a.aprovar && p.status === "TRANSFERIDA")
      return (
        <div className="flex flex-col gap-2">
          <AprovarProposta c={c} p={p} ir={ir} size="lg" className="w-full" />
          {a.reprovar && <ReprovarProposta c={c} p={p} ir={ir} size="lg" className="w-full" />}
        </div>
      );
    return <div className="flex h-12 items-center"><PropostaTag status={p.status} /></div>;
  };

  return (
    <>
      <Link href={`/ordens/${c.id}`} className="mb-5 inline-flex h-9 items-center rounded-full bg-brand-100 px-3.5 text-sm font-medium text-ink hover:bg-brand-50">
        ← Voltar à ordem de serviço
      </Link>

      <header className="mb-6 flex items-end justify-between gap-6">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {c.urgencia === "URGENTE" && <UrgenciaTag urgencia="URGENTE" />}
            <span className="text-sm text-ink-soft">{nomesCategorias(c)} · {c.condominio.nome}, {c.local}</span>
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
          Recomendamos <strong>pelo menos 3 propostas</strong> antes de decidir. Esta ordem de serviço tem <span className="font-num">{props.length}</span>.
        </p>
      )}
      {consulta.isError && <ErroConsulta compacto consulta={consulta} className="mb-5" />}

      {props.length === 0 ? (
        <EmptyState title="Nenhuma proposta ainda" description="Os prestadores desses tipos de serviço já veem esta ordem de serviço no mural." />
      ) : (
        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-[repeat(auto-fit,minmax(13.5rem,1fr))] md:gap-4 md:overflow-visible md:px-0">
          {props.map((p) => {
            const selos = (Object.keys(ganha) as Selo[]).filter((s) => ganha[s] === p.id);
            const semHistorico = p.prestador.totalAvaliacoes === 0;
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
                  <h2 className="text-base font-semibold">{p.prestador.razaoSocial}</h2>
                  {semHistorico ? (
                    <p className="text-sm text-ink-soft">Sem avaliações ainda</p>
                  ) : (
                    <p className="font-num text-sm text-ink-soft">
                      <span className="text-st-espera" aria-hidden>★</span> {p.prestador.mediaAvaliacao.toFixed(1).replace(".", ",")} · {p.prestador.totalServicos} serviços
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
                  {!p.prestador.emiteNotaFiscal && <p className="text-sm font-medium text-urgent">Não emite nota fiscal</p>}
                  {p.observacao && <p className="line-clamp-2 text-sm text-ink-soft">{p.observacao}</p>}
                  {p.status === "RECUSADA" && p.motivoRecusa && <p className="text-sm text-ink-soft">Reprovada na aprovação: “{p.motivoRecusa}”</p>}
                </dl>

                {(c.formularios.length > 0 || p.arquivos.length > 0) && (
                  <div className="space-y-1.5">
                    <Rotulo>{c.formularios.length > 0 ? "Formulário preenchido" : "Arquivos"}</Rotulo>
                    <ListaArquivos anexos={p.arquivos} vazio="Nenhum arquivo." />
                  </div>
                )}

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
            {a.transferir
              ? `Depois que ${nomeAprovador(c)} aprovar, o WhatsApp já vem com a mensagem de confirmação pronta`
              : "Ao aprovar, o WhatsApp já vem com a mensagem de confirmação pronta"}
          </p>
          <p className="mt-0.5 text-sm text-on-brand/70">
            {a.reprovar
              ? "Aprovar recusa as demais de uma vez. Reprovar devolve a ordem de serviço para a administradora transferir outra."
              : `Quem aprova neste condomínio: ${c.condominio.aprovador?.nome ?? "a administradora"}. A proposta aprovada segue para execução e as demais são recusadas automaticamente.`}
          </p>
        </div>
      </div>
    </>
  );
}
