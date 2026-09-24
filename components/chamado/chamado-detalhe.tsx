"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useMe } from "@/components/app-shell/me-gate";
import { STATUS_LABEL, StatusTag, UrgenciaTag } from "@/components/chamado/badges";
import { ListaArquivos } from "@/components/chamado/comprovacoes";
import { LinhaDoTempo } from "@/components/chamado/linha-do-tempo";
import { PropostasComparacao } from "@/components/chamado/propostas-comparacao";
import { Mapa } from "@/components/mapa";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardBody, CardHeader, EmptyState, Skeleton } from "@/components/ui/card";
import { BarraAcao, ConfirmButton, StarsDisplay, StarsInput } from "@/components/ui/extras";
import { Textarea } from "@/components/ui/field";
import { formatBRL, formatDataHora, tempoRelativo } from "@/lib/format";
import { acoesChamado } from "@/lib/perfil";
import { useChamado } from "@/lib/queries";
import {
  aprovarProposta,
  avaliarChamado,
  cancelarChamado,
  concluirChamado,
  getWhatsappUrl,
  indicarProposta,
} from "@/lib/services";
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

function AvaliarForm({ onSubmit, loading }: { onSubmit: (nota: number, comentario?: string) => void; loading: boolean }) {
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState("");
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-soft">Como foi o serviço? Sua nota ajuda outros síndicos a escolher.</p>
      <StarsInput value={nota} onChange={setNota} />
      <Textarea value={comentario} onChange={(e) => setComentario(e.target.value)} placeholder="Comentário (opcional)" className="min-h-20" />
      <Button className="w-full" disabled={nota === 0} loading={loading} onClick={() => onSubmit(nota, comentario.trim() || undefined)}>
        Enviar avaliação
      </Button>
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
              {a.indicar && " Compare abaixo e indique uma ao síndico."}
            </p>
          )}
          {c.status === "AGUARDANDO_APROVACAO" && (
            <p className="text-sm text-ink-soft">
              {a.aprovar ? "A administradora indicou uma proposta. Confira abaixo e aprove." : "A administradora indicou uma proposta. Falta o síndico aprovar."}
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
              Falar com {aceita?.fornecedor.razaoSocial ?? "o fornecedor"} no WhatsApp
            </a>
          )}
          {a.concluir && (
            <ConfirmButton
              variant="outline"
              className="w-full"
              confirmTitle="Marcar como concluído?"
              confirmText="Confirme que o serviço foi realizado. Depois você poderá avaliar o fornecedor."
              confirmLabel="Sim, concluir"
              onConfirm={() => ir.concluir.mutate()}
              loading={ir.concluir.isPending}
            >
              Marcar como concluído
            </ConfirmButton>
          )}
          {a.avaliar && <AvaliarForm loading={ir.avaliar.isPending} onSubmit={(n, t) => ir.avaliar.mutate({ nota: n, comentario: t })} />}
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
              confirmText="Os fornecedores deixam de ver o chamado e as propostas são encerradas."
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

function useAcoes(id: string) {
  const qc = useQueryClient();
  const refrescar = (novo: Chamado) => {
    qc.setQueryData(["chamado", id], novo);
    qc.invalidateQueries({ queryKey: ["chamados"] });
  };
  return {
    indicar: useMutation({ mutationFn: (pid: string) => indicarProposta(id, pid), onSuccess: refrescar }),
    aprovar: useMutation({ mutationFn: (pid: string) => aprovarProposta(id, pid), onSuccess: refrescar }),
    concluir: useMutation({ mutationFn: () => concluirChamado(id), onSuccess: refrescar }),
    cancelar: useMutation({ mutationFn: () => cancelarChamado(id), onSuccess: refrescar }),
    avaliar: useMutation({
      mutationFn: (v: { nota: number; comentario?: string }) => avaliarChamado(id, v.nota, v.comentario),
      onSuccess: refrescar,
    }),
  };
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
  const carregandoId = ir.indicar.isPending ? ir.indicar.variables : ir.aprovar.isPending ? ir.aprovar.variables : undefined;
  const erroAcao = ir.indicar.error ?? ir.aprovar.error ?? ir.concluir.error ?? ir.cancelar.error ?? ir.avaliar.error;

  const indicada = c.propostas.find((p) => p.status === "INDICADA");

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
          </Secao>

          {c.localizacao && (
            <Secao titulo="Onde fica">
              <Mapa loc={c.localizacao} />
            </Secao>
          )}

          {a.verPropostas && (
            <Secao titulo={`Propostas (${c.propostas.length})`}>
              <PropostasComparacao
                propostas={c.propostas}
                alertaPoucas={c.status === "ABERTO" && c.propostas.length < 3}
                podeIndicar={a.indicar}
                podeAprovar={a.aprovar}
                carregandoId={carregandoId}
                onIndicar={(pid) => ir.indicar.mutate(pid)}
                onAprovar={(pid) => ir.aprovar.mutate(pid)}
              />
            </Secao>
          )}

          {(c.status === "EM_EXECUCAO" || c.status === "CONCLUIDO") && (
            <Secao titulo="Comprovação do serviço">
              <p className="mb-3 text-sm text-ink-soft">Fotos e arquivos que o fornecedor enviou para mostrar que o serviço foi feito (opcional para ele).</p>
              <ListaArquivos anexos={c.comprovacoes} />
            </Secao>
          )}

          <Secao titulo="Histórico">
            <LinhaDoTempo eventos={c.eventos} />
          </Secao>
        </div>
      </div>

      {/* Ação principal fixa no celular */}
      {a.aprovar && indicada && (
        <BarraAcao>
          <ConfirmButton
            variant="accent"
            size="xl"
            className="w-full"
            loading={ir.aprovar.isPending}
            confirmTitle={`Aprovar a proposta de ${indicada.fornecedor.razaoSocial}?`}
            confirmText="As outras propostas serão recusadas e o chamado passa para execução."
            confirmLabel="Sim, aprovar"
            onConfirm={() => ir.aprovar.mutate(indicada.id)}
          >
            Aprovar · {formatBRL(indicada.valor)}
          </ConfirmButton>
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
