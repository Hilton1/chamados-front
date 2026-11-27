"use client";

import Link from "next/link";
import { nomesCategorias } from "@/lib/perfil";
import { PropostaTag, STATUS_LABEL } from "@/components/ordem/badges";
import { ListaArquivos } from "@/components/ordem/arquivos";
import { EnviarComprovacao } from "@/components/ordem/comprovacoes";
import { LinhaDoTempo } from "@/components/ordem/linha-do-tempo";
import { Mapa } from "@/components/mapa";
import { FotosOrdem } from "@/components/ordem/fotos-ordem";
import { ErroConsulta } from "@/components/estado-erro";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardBody, CardHeader, EmptyState, SkeletonDetalhe } from "@/components/ui/card";
import { formatBRL, formatDataHora, formatDuracao } from "@/lib/format";
import { useOrdem } from "@/lib/queries";

/** Visão do prestador sobre um serviço que ele ganhou: endereço, dados da proposta e comprovação. */
export function ServicoPrestador({ id }: { id: string }) {
  const consulta = useOrdem(id);
  const { data: c, isLoading } = consulta;

  if (isLoading) return <SkeletonDetalhe />;

  if (!c)
    return (
      <ErroConsulta
        consulta={consulta}
        naoEncontrado="Serviço não encontrado"
        textoNaoEncontrado="A ordem de serviço pode ter sido cancelada ou não estar mais disponível para você."
        voltar={{ href: "/propostas", rotulo: "Voltar às propostas" }}
      />
    );

  const p = c.minhaProposta;
  if (!p || p.status !== "ACEITA")
    return (
      <EmptyState
        title="Este serviço ainda não foi aprovado para você"
        description="O endereço completo e o envio de comprovação ficam disponíveis depois da aprovação."
        action={<Link href="/propostas" className={buttonVariants()}>Voltar às propostas</Link>}
      />
    );

  const podeComprovar = c.status === "EM_EXECUCAO" || c.status === "CONCLUIDO";

  return (
    <>
      <Link href="/propostas" className="mb-4 inline-flex h-9 items-center rounded-full bg-brand-100 px-3.5 text-sm font-medium text-ink hover:bg-brand-50">← Minhas propostas</Link>

      <header className="mb-6 border-b border-line pb-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-mono text-sm text-ink-soft">#{c.numero}</span>
          <PropostaTag status={p.status} />
          <span className="text-xs text-ink-soft">Ordem de serviço: {STATUS_LABEL[c.status].toLowerCase()}</span>
        </div>
        <h1 className="mt-3 max-w-3xl text-[1.65rem] leading-tight sm:text-4xl">{c.titulo}</h1>
        <p className="mt-2 text-sm text-ink-soft">{nomesCategorias(c)} · {c.local} · {c.condominio.nome}</p>
      </header>

      {c.status === "CANCELADO" && (
        <p role="status" className="mb-6 rounded-control border border-line bg-surface px-4 py-3 text-sm">
          <span className="font-medium">Esta ordem de serviço foi cancelada pelo condomínio.</span>{" "}
          <span className="text-ink-soft">Sua proposta tinha sido aprovada, mas o serviço não vai mais acontecer.</span>
        </p>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <aside className="order-first space-y-6 lg:order-last">
          <Card>
            <CardHeader title={c.status === "CANCELADO" ? "Sua proposta (ordem cancelada)" : "Sua proposta aprovada"} />
            <CardBody>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                <dt className="text-ink-soft">Valor</dt><dd className="font-num font-semibold">{formatBRL(p.valor)}</dd>
                <dt className="text-ink-soft">Começa em</dt><dd className="font-num">{formatDataHora(p.disponivelEm)}</dd>
                <dt className="text-ink-soft">Execução</dt><dd className="font-num">{formatDuracao(p.tempoExecucaoHoras)}</dd>
              </dl>
              <p className="mt-3 text-sm text-ink-soft">
                {c.status === "EM_EXECUCAO"
                  ? "O condomínio vai falar com você pelo WhatsApp cadastrado."
                  : c.status === "CONCLUIDO"
                    ? "Serviço concluído pelo condomínio. O comprovante de pagamento está nesta página."
                    : "O condomínio cancelou esta ordem de serviço. Não é preciso executar o serviço."}
              </p>
            </CardBody>
          </Card>
        </aside>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Onde fica" />
            <CardBody>
              {c.localizacao && <Mapa loc={c.localizacao} />}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="O que precisa ser feito" />
            <CardBody>
              <p className="whitespace-pre-line leading-relaxed">{c.descricao}</p>
              <FotosOrdem fotos={c.fotos} className="mt-4" />
            </CardBody>
          </Card>

          {podeComprovar && (
            <Card>
              <CardHeader title={c.exigeNotaFiscal ? "Nota fiscal (obrigatória)" : "Nota fiscal"} />
              <CardBody className="space-y-4">
                <p className="text-sm text-ink-soft">
                  {c.exigeNotaFiscal
                    ? "Esta ordem de serviço exige nota fiscal. O condomínio só consegue concluir e registrar o pagamento depois que você anexar."
                    : "Esta ordem de serviço não exige nota fiscal, mas você pode anexar."}
                </p>
                <ListaArquivos anexos={c.notasFiscais} vazio="Nenhuma nota anexada ainda." />
                {c.status === "EM_EXECUCAO" && <EnviarComprovacao ordemId={c.id} tipo="NOTA_FISCAL" />}
              </CardBody>
            </Card>
          )}

          {c.status === "CONCLUIDO" && (
            <Card>
              <CardHeader title="Pagamento" />
              <CardBody className="space-y-3">
                <p className="text-sm text-ink-soft">Comprovante anexado pelo condomínio ao concluir a ordem de serviço.</p>
                <ListaArquivos anexos={c.comprovantesPagamento} vazio="Nenhum comprovante anexado." />
              </CardBody>
            </Card>
          )}

          {podeComprovar && (
            <Card>
              <CardHeader title="Comprovação do serviço" />
              <CardBody className="space-y-5">
                <ListaArquivos anexos={c.comprovacoes} />
                <div className="border-t border-line pt-4">
                  <p className="mb-3 text-sm font-medium">Enviar fotos ou arquivos</p>
                  <EnviarComprovacao ordemId={c.id} />
                </div>
              </CardBody>
            </Card>
          )}

          {c.eventos.length > 0 && (
            <Card>
              <CardHeader title="Histórico" />
              <CardBody><LinhaDoTempo eventos={c.eventos} /></CardBody>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
