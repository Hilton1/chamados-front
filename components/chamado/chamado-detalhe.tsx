"use client";

import { useQuery } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { useMe } from "@/components/app-shell/me-gate";
import { STATUS_LABEL, StatusTag, UrgenciaTag } from "@/components/chamado/badges";
import { ListaArquivos } from "@/components/chamado/arquivos";
import { AprovarProposta, ReprovarProposta } from "@/components/chamado/decisao-sindico";
import { LinhaDoTempo } from "@/components/chamado/linha-do-tempo";
import { Mapa } from "@/components/mapa";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardBody, CardHeader, EmptyState, Skeleton } from "@/components/ui/card";
import { BarraAcao, ConfirmButton, StarsDisplay } from "@/components/ui/extras";
import { formatBRLCompacto, formatDataHora, formatDispCurta, tempoRelativo } from "@/lib/format";
import { acoesChamado, valorDestaque } from "@/lib/perfil";
import { useChamado } from "@/lib/queries";
import { getWhatsappUrl } from "@/lib/services";
import { useAcoes } from "@/lib/use-acoes";
import { cn } from "@/lib/utils";
import type { Chamado, StatusChamado } from "@/types";

const ETAPAS: StatusChamado[] = ["ABERTO", "AGUARDANDO_APROVACAO", "EM_EXECUCAO", "CONCLUIDO"];

/** Barra de 4 segmentos: mostra a etapa sem virar um passo-a-passo numerado. */
function Etapas({ status }: { status: StatusChamado }) {
  if (status === "CANCELADO") return <p className="text-sm text-ink-soft">Este chamado foi cancelado.</p>;
  const atual = status === "CONCLUIDO" ? ETAPAS.length : ETAPAS.indexOf(status) + 1;
  return (
    <div>
      <div className="flex gap-1" aria-hidden>
        {ETAPAS.map((e, i) => (
          <span key={e} className={cn("h-1.5 flex-1 rounded-full", i < atual ? (i === atual - 1 && status !== "CONCLUIDO" ? "bg-accent" : "bg-ink") : "bg-line")} />
        ))}
      </div>
      <p className="mt-2 text-sm">
        <span className="font-num text-ink-soft">Etapa {atual} de {ETAPAS.length}</span>
        <span className="font-medium"> · {STATUS_LABEL[status]}</span>
      </p>
    </div>
  );
}

function Acoes({ c, ir }: { c: Chamado; ir: ReturnType<typeof useAcoes> }) {
  const me = useMe();
  const a = acoesChamado(me, c);
  const aceita = c.propostas.find((p) => p.status === "ACEITA");
  const wa = useQuery({ queryKey: ["whatsapp", c.id], queryFn: () => getWhatsappUrl(c.id), enabled: a.whatsapp });

  return (
    <Card>
      <CardHeader title="Andamento" />
      <CardBody className="space-y-5">
        <Etapas status={c.status} />

        <div className="space-y-2.5 border-t border-line pt-4">
          {c.status === "ABERTO" && (
            <p className="text-sm text-ink-soft">
              Propostas até <strong className="font-num text-ink">{formatDataHora(c.prazoPropostasAte)}</strong> ({tempoRelativo(c.prazoPropostasAte)}).
              {a.transferir && " Compare abaixo e transfira uma ao síndico."}
            </p>
          )}
          {c.status === "AGUARDANDO_APROVACAO" && (
            <p className="text-sm text-ink-soft">
              {a.aprovar ? "A administradora transferiu uma proposta para você. Confira abaixo e aprove ou reprove." : "A administradora transferiu uma proposta. Falta o síndico decidir."}
            </p>
          )}

          {a.whatsapp && (
            <a
              href={wa.data}
              target="_blank"
              rel="noopener noreferrer"
              aria-disabled={!wa.data}
              className={cn(buttonVariants({ variant: "success" }), "hidden w-full md:inline-flex", !wa.data && "pointer-events-none opacity-50")}
            >
              <MessageCircle className="size-4" aria-hidden />
              Falar com {aceita?.prestador.razaoSocial ?? "o prestador"} no WhatsApp
            </a>
          )}
          {a.concluir && (
            <ConfirmButton
              variant="outline"
              className="w-full"
              confirmTitle="Marcar como concluído?"
              confirmText="Confirme que o serviço foi realizado. Depois você poderá avaliar o prestador."
              confirmLabel="Sim, concluir"
              onConfirm={() => ir.concluir.mutate()}
              loading={ir.concluir.isPending}
            >
              Marcar como concluído
            </ConfirmButton>
          )}
          {a.avaliar && (
            <Link href={`/chamados/${c.id}/avaliar`} className={cn(buttonVariants({ variant: "accent", size: "lg" }), "w-full")}>
              Avaliar prestador
            </Link>
          )}
          {c.avaliacao && (
            <div className="space-y-1.5">
              <p className="text-sm font-medium">Sua avaliação</p>
              <StarsDisplay nota={c.avaliacao.nota} />
              {c.avaliacao.comentario && <p className="text-sm text-ink-soft">“{c.avaliacao.comentario}”</p>}
            </div>
          )}
          {a.cancelar && (
            <ConfirmButton
              variant="dangerOutline"
              className="w-full"
              confirmTitle="Cancelar este chamado?"
              confirmText="Os prestadores deixam de ver o chamado e as propostas são encerradas."
              confirmLabel="Sim, cancelar chamado"
              onConfirm={() => ir.cancelar.mutate()}
              loading={ir.cancelar.isPending}
            >
              Cancelar chamado
            </ConfirmButton>
          )}
        </div>
      </CardBody>
    </Card>
  );
}

const Secao = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
  <Card>
    <CardHeader title={titulo} />
    <CardBody>{children}</CardBody>
  </Card>
);

export function ChamadoDetalhe({ id }: { id: string }) {
  const me = useMe();
  const { data: c, isLoading, error } = useChamado(id);
  const ir = useAcoes(id);
  const podeWhatsapp = !!c && acoesChamado(me, c).whatsapp;
  const wa = useQuery({ queryKey: ["whatsapp", id], queryFn: () => getWhatsappUrl(id), enabled: podeWhatsapp });

  if (isLoading)
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-48" />
        <Skeleton className="h-64" />
      </div>
    );

  if (error || !c)
    return (
      <EmptyState
        title="Chamado não encontrado"
        description="Ele pode ter sido removido ou você não tem acesso."
        action={<Link href="/chamados" className={buttonVariants()}>Voltar aos chamados</Link>}
      />
    );

  const a = acoesChamado(me, c);
  const erroAcao = ir.transferir.error ?? ir.aprovar.error ?? ir.reprovar.error ?? ir.concluir.error ?? ir.cancelar.error ?? ir.avaliar.error;

  const transferida = c.propostas.find((p) => p.status === "TRANSFERIDA");

  return (
    <>
      <Link href="/chamados" className="mb-4 inline-flex h-9 items-center rounded-full bg-brand-100 px-3.5 text-sm font-medium text-ink hover:bg-brand-50">
        ← Chamados
      </Link>

      <header className="mb-6 border-b border-line pb-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-mono text-sm text-ink-soft">#{c.numero}</span>
          <UrgenciaTag urgencia={c.urgencia} />
          <StatusTag status={c.status} variant="pill" />
        </div>
        <h1 className="mt-3 max-w-3xl text-[1.65rem] leading-tight sm:text-4xl">{c.titulo}</h1>
        <p className="mt-2 text-sm text-ink-soft">
          {c.categoria.nome} · {c.local} · {c.condominio.nome}
        </p>
      </header>

      {erroAcao && (
        <p role="alert" className="mb-4 rounded-control bg-urgent/10 px-3.5 py-2.5 text-sm text-urgent">{erroAcao.message}</p>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
        {/* No celular, o andamento e as ações vêm primeiro */}
        <aside className="order-first lg:sticky lg:top-6 lg:order-last">
          <Acoes c={c} ir={ir} />
        </aside>

        <div className="space-y-6">
          <Secao titulo="O que aconteceu">
            <p className="whitespace-pre-line leading-relaxed">{c.descricao}</p>
            <p className="mt-3 text-sm text-ink-soft">
              Aberto por {c.criadoPor.nome}, {tempoRelativo(c.createdAt)}.
            </p>
            {c.fotos.length > 0 && (
              <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {c.fotos.map((f, i) => (
                  <li
                    key={f}
                    className="grid aspect-square place-items-center rounded-control border border-line bg-[repeating-linear-gradient(135deg,var(--line)_0_1px,transparent_1px_7px)] text-[11px] text-ink-soft"
                  >
                    foto {i + 1}
                  </li>
                ))}
              </ul>
            )}
            {c.formularios.length > 0 && (
              <div className="mt-5 space-y-2">
                <p className="text-sm font-medium">Formulário para o prestador</p>
                <p className="text-sm text-ink-soft">O prestador precisa devolver preenchido junto da proposta.</p>
                <ListaArquivos anexos={c.formularios} />
              </div>
            )}
          </Secao>

          {c.localizacao && (
            <Secao titulo="Onde fica">
              <Mapa loc={c.localizacao} />
            </Secao>
          )}

          {a.verPropostas && (
            <Secao titulo={`Propostas (${c.propostas.length})`}>
              {c.propostas.length === 0 ? (
                <p className="text-sm text-ink-soft">Nenhuma proposta ainda. Os prestadores da categoria já veem este chamado no mural.</p>
              ) : (
                <div className="space-y-4">
                  {c.status === "ABERTO" && c.propostas.length < 3 && (
                    <p role="status" className="rounded-control bg-st-espera/10 px-3.5 py-2.5 text-sm text-st-espera">
                      Recomendamos <strong>pelo menos 3 propostas</strong> antes de decidir. Este chamado tem <span className="font-num">{c.propostas.length}</span>.
                    </p>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex gap-8">
                      {(() => {
                        const v = valorDestaque(c);
                        const cedo = [...c.propostas].filter((p) => p.status !== "CANCELADA" && p.status !== "RECUSADA").sort((x, y) => +new Date(x.disponivelEm) - +new Date(y.disponivelEm))[0];
                        return (
                          <>
                            {v && <div><p className="text-xs text-ink-soft">{v.rotulo}</p><p className="font-num text-2xl font-semibold tracking-tight">{formatBRLCompacto(v.valor)}</p></div>}
                            {cedo && <div><p className="text-xs text-ink-soft">Disponível mais cedo</p><p className="font-num text-2xl font-semibold tracking-tight">{formatDispCurta(cedo.disponivelEm)}</p></div>}
                          </>
                        );
                      })()}
                    </div>
                    <Link href={`/chamados/${c.id}/comparar`} className={buttonVariants({ variant: "accent", size: "lg" })}>
                      {a.aprovar ? "Revisar proposta" : "Comparar propostas"}
                    </Link>
                  </div>
                </div>
              )}
            </Secao>
          )}

          {(c.status === "EM_EXECUCAO" || c.status === "CONCLUIDO") && (
            <Secao titulo="Comprovação do serviço">
              <p className="mb-3 text-sm text-ink-soft">Fotos e arquivos que o prestador enviou para mostrar que o serviço foi feito (opcional para ele).</p>
              <ListaArquivos anexos={c.comprovacoes} />
            </Secao>
          )}

          <Secao titulo="Histórico">
            <LinhaDoTempo eventos={c.eventos} />
          </Secao>
        </div>
      </div>

      {/* Ação principal fixa no celular */}
      {a.aprovar && transferida && (
        <BarraAcao>
          <div className="flex gap-2">
            {a.reprovar && <ReprovarProposta c={c} p={transferida} ir={ir} size="xl" />}
            <AprovarProposta c={c} p={transferida} ir={ir} size="xl" className="flex-1">
              Aprovar · {formatBRLCompacto(transferida.valor)}
            </AprovarProposta>
          </div>
        </BarraAcao>
      )}
      {a.avaliar && (
        <BarraAcao>
          <Link href={`/chamados/${c.id}/avaliar`} className={cn(buttonVariants({ variant: "accent", size: "xl" }), "w-full")}>
            Avaliar prestador
          </Link>
        </BarraAcao>
      )}
      {a.whatsapp && (
        <BarraAcao>
          <a
            href={wa.data}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={!wa.data}
            className={cn(buttonVariants({ variant: "success", size: "xl" }), "w-full", !wa.data && "pointer-events-none opacity-50")}
          >
            <MessageCircle className="size-5" aria-hidden />
            Falar no WhatsApp
          </a>
        </BarraAcao>
      )}
    </>
  );
}
