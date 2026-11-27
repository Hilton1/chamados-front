"use client";

import { FotosOrdem } from "@/components/ordem/fotos-ordem";
import { useQuery } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { useMe } from "@/components/app-shell/me-gate";
import { STATUS_LABEL, StatusTag, UrgenciaTag } from "@/components/ordem/badges";
import { ListaArquivos } from "@/components/ordem/arquivos";
import { ConcluirOrdem } from "@/components/ordem/concluir-ordem";
import { AprovarProposta, ReprovarProposta } from "@/components/ordem/decisao-aprovacao";
import { LinhaDoTempo } from "@/components/ordem/linha-do-tempo";
import { Mapa } from "@/components/mapa";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardBody, CardHeader, SkeletonDetalhe } from "@/components/ui/card";
import { ErroConsulta } from "@/components/estado-erro";
import { BarraAcao, ConfirmButton, StarsDisplay } from "@/components/ui/extras";
import { formatBRLCompacto, formatDataHora, formatDispCurta, tempoRelativo } from "@/lib/format";
import { acoesOrdem, nomeAprovador, nomesCategorias, valorDestaque } from "@/lib/perfil";
import { useOrdem } from "@/lib/queries";
import { getWhatsappUrl } from "@/lib/services";
import { useAcoes } from "@/lib/use-acoes";
import { cn } from "@/lib/utils";
import type { Ordem, StatusOrdem } from "@/types";

const ETAPAS: StatusOrdem[] = ["ABERTO", "AGUARDANDO_APROVACAO", "EM_EXECUCAO", "CONCLUIDO"];

/** Barra de 4 segmentos: mostra a etapa sem virar um passo-a-passo numerado. */
function Etapas({ status }: { status: StatusOrdem }) {
  if (status === "CANCELADO") return <p className="text-sm text-ink-soft">Esta ordem de serviço foi cancelada.</p>;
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

function Acoes({ c, ir }: { c: Ordem; ir: ReturnType<typeof useAcoes> }) {
  const me = useMe();
  const a = acoesOrdem(me, c);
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
              {a.transferir && ` Compare as propostas e transfira uma para aprovação de ${nomeAprovador(c)}.`}
              {a.aprovar && " Quem aprova neste condomínio é a administradora: compare e aprove direto."}
            </p>
          )}
          {c.status === "AGUARDANDO_APROVACAO" && (
            <p className="text-sm text-ink-soft">
              {a.aprovar
                ? "A administradora transferiu uma proposta para você. Confira e aprove ou reprove."
                : `A administradora transferiu uma proposta. Falta ${nomeAprovador(c)} decidir.`}
            </p>
          )}
          <p className="text-xs text-ink-soft">
            Aprovação neste condomínio: <span className="font-medium text-ink">{c.condominio.aprovador?.nome ?? "administradora"}</span>
            {c.exigeNotaFiscal && " · nota fiscal obrigatória"}
          </p>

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
          {a.whatsapp && wa.isError && (
            <p role="alert" className="text-sm text-urgent">
              Não foi possível gerar o link do WhatsApp.{" "}
              <button type="button" onClick={() => wa.refetch()} className="font-medium underline underline-offset-2">Tentar novamente</button>
            </p>
          )}
          {a.concluir && <ConcluirOrdem o={c} ir={ir} notaPendente={a.notaPendente} variant="outline" className="w-full" />}
          {a.avaliar && (
            <Link href={`/ordens/${c.id}/avaliar`} className={cn(buttonVariants({ variant: "accent", size: "lg" }), "w-full")}>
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
              confirmTitle="Cancelar esta ordem de serviço?"
              confirmText={
                c.status === "EM_EXECUCAO"
                  ? `O serviço já foi aprovado${aceita ? ` para ${aceita.prestador.razaoSocial}` : ""}. O prestador vai ver a ordem de serviço como cancelada; avise também pelo WhatsApp.`
                  : "Os prestadores deixam de ver a ordem de serviço no mural e as propostas enviadas são encerradas."
              }
              confirmLabel="Sim, cancelar ordem de serviço"
              onConfirm={() => ir.cancelar.mutate()}
              loading={ir.cancelar.isPending}
            >
              Cancelar ordem de serviço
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

export function OrdemDetalhe({ id }: { id: string }) {
  const me = useMe();
  const consulta = useOrdem(id);
  const { data: c, isLoading } = consulta;
  const ir = useAcoes(id);
  const podeWhatsapp = !!c && acoesOrdem(me, c).whatsapp;
  const wa = useQuery({ queryKey: ["whatsapp", id], queryFn: () => getWhatsappUrl(id), enabled: podeWhatsapp });

  if (isLoading) return <SkeletonDetalhe />;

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

  const transferida = c.propostas.find((p) => p.status === "TRANSFERIDA");

  return (
    <>
      <Link href="/ordens" className="mb-4 inline-flex h-9 items-center rounded-full bg-brand-100 px-3.5 text-sm font-medium text-ink hover:bg-brand-50">
        ← Ordens de serviço
      </Link>

      <header className="mb-6 border-b border-line pb-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-mono text-sm text-ink-soft">#{c.numero}</span>
          <UrgenciaTag urgencia={c.urgencia} />
          <StatusTag status={c.status} variant="pill" />
        </div>
        <h1 className="mt-3 max-w-3xl text-[1.65rem] leading-tight sm:text-4xl">{c.titulo}</h1>
        <p className="mt-2 text-sm text-ink-soft">
          {nomesCategorias(c)} · {c.local} · {c.condominio.nome}
        </p>
      </header>

      {/* Dados antigos na tela e a atualização falhou: avisa sem esconder o que já carregou. */}
      {consulta.isError && <ErroConsulta compacto consulta={consulta} className="mb-4" />}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
        {/* No celular, o andamento e as ações vêm primeiro */}
        <aside className="order-first lg:sticky lg:top-6 lg:order-last">
          <Acoes c={c} ir={ir} />
        </aside>

        <div className="space-y-6">
          <Secao titulo="O que aconteceu">
            <p className="whitespace-pre-line leading-relaxed">{c.descricao}</p>
            <p className="mt-3 text-sm text-ink-soft">
              Aberta por {c.criadoPor.nome}, {tempoRelativo(c.createdAt)}.
            </p>
            <FotosOrdem fotos={c.fotos} className="mt-4" />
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
                <p className="text-sm text-ink-soft">Nenhuma proposta ainda. Os prestadores desses tipos de serviço já veem esta ordem de serviço no mural.</p>
              ) : (
                <div className="space-y-4">
                  {(() => {
                    // Conta só as que ainda estão na disputa (reprovadas e canceladas não ajudam a decidir).
                    const emDisputa = c.propostas.filter((p) => p.status === "ENVIADA" || p.status === "TRANSFERIDA").length;
                    return c.status === "ABERTO" && emDisputa < 3 ? (
                      <p role="status" className="rounded-control bg-st-espera/10 px-3.5 py-2.5 text-sm text-st-espera">
                        Recomendamos <strong>pelo menos 3 propostas</strong> antes de decidir. Esta ordem de serviço tem <span className="font-num">{emDisputa}</span> em disputa.
                      </p>
                    ) : null;
                  })()}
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
                    <Link href={`/ordens/${c.id}/comparar`} className={buttonVariants({ variant: "accent", size: "lg" })}>
                      {a.aprovar && c.status === "AGUARDANDO_APROVACAO" ? "Revisar proposta" : "Comparar propostas"}
                    </Link>
                  </div>
                </div>
              )}
            </Secao>
          )}

          {(c.status === "EM_EXECUCAO" || c.status === "CONCLUIDO") && (
            <Secao titulo={c.exigeNotaFiscal ? "Nota fiscal (obrigatória)" : "Nota fiscal"}>
              <p className="mb-3 text-sm text-ink-soft">
                {c.exigeNotaFiscal
                  ? "O prestador anexa a nota fiscal do serviço. A ordem de serviço só pode ser concluída depois disso."
                  : "Esta ordem de serviço não exige nota fiscal, mas o prestador pode anexar."}
              </p>
              <ListaArquivos anexos={c.notasFiscais} vazio="O prestador ainda não anexou a nota fiscal." />
            </Secao>
          )}

          {c.status === "CONCLUIDO" && (
            <Secao titulo="Pagamento">
              <p className="mb-3 text-sm text-ink-soft">Comprovante anexado por quem concluiu a ordem de serviço.</p>
              <ListaArquivos anexos={c.comprovantesPagamento} vazio="Nenhum comprovante anexado." />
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
          <Link href={`/ordens/${c.id}/avaliar`} className={cn(buttonVariants({ variant: "accent", size: "xl" }), "w-full")}>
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
