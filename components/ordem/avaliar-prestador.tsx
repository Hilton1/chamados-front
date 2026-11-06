"use client";

import { useQuery } from "@tanstack/react-query";
import { Lock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMe } from "@/components/app-shell/me-gate";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState, Skeleton, SkeletonCabecalho, SkeletonFormulario } from "@/components/ui/card";
import { ErroConsulta, ErroEnvio } from "@/components/estado-erro";
import { StarsDisplay, StarsInput } from "@/components/ui/extras";
import { Textarea } from "@/components/ui/field";
import { formatBRLCompacto, formatDuracaoLonga, formatMesAno } from "@/lib/format";
import { acoesOrdem } from "@/lib/perfil";
import { useOrdem } from "@/lib/queries";
import { getHistoricoPrestador } from "@/lib/services";
import { useAcoes } from "@/lib/use-acoes";

const iniciais = (nome: string) => nome.split(" ").filter(Boolean).slice(0, 2).map((s) => s[0]).join("").toUpperCase();

/** Avaliar prestador (layout aprovado pela PO): formulário à esquerda e painel escuro com o histórico à direita. */
export function AvaliarPrestador({ id }: { id: string }) {
  const me = useMe();
  const router = useRouter();
  const consulta = useOrdem(id);
  const { data: c, isLoading } = consulta;
  const ir = useAcoes(id);
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState("");

  const proposta = c?.propostas.find((p) => p.status === "ACEITA");
  const prestadorId = proposta?.prestador.id;
  const historico = useQuery({
    queryKey: ["historico", prestadorId],
    queryFn: () => getHistoricoPrestador(prestadorId!),
    enabled: !!prestadorId,
  });

  const hist = historico.data;

  if (isLoading) return <><SkeletonCabecalho /><SkeletonFormulario campos={2} /></>;

  if (!c)
    return (
      <ErroConsulta
        consulta={consulta}
        naoEncontrado="Ordem de serviço não encontrada"
        textoNaoEncontrado="Ela pode ter sido removida ou você não tem acesso a ela com o perfil atual."
        voltar={{ href: "/ordens", rotulo: "Voltar às ordens de serviço" }}
      />
    );

  const pode = c && proposta && (acoesOrdem(me, c).avaliar || !!c.avaliacao);
  if (!c || !proposta || !pode)
    return (
      <EmptyState
        title="Avaliação indisponível"
        description="Só a administradora, o síndico ou quem aprova no condomínio avaliam, depois que o serviço é concluído."
        action={<Link href={c ? `/ordens/${c.id}` : "/ordens"} className={buttonVariants()}>Voltar à ordem de serviço</Link>}
      />
    );

  const concluido = c.eventos.find((e) => e.tipo === "CONCLUIDO");
  const f = proposta.prestador;

  return (
    <>
      <Link href={`/ordens/${c.id}`} className="mb-5 inline-flex h-9 items-center rounded-full bg-brand-100 px-3.5 text-sm font-medium text-ink hover:bg-brand-50">
        ← Voltar à ordem de serviço
      </Link>

      <header className="mb-6">
        <h1 className="text-[1.75rem] leading-tight sm:text-4xl">Serviço concluído</h1>
        <p className="mt-2 text-[15px] text-ink-soft">{c.titulo} · {c.condominio.nome}, {c.local}</p>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-[minmax(0,1fr)_16.5rem] md:items-start">
        <section className="space-y-6 rounded-card border border-line bg-surface p-5 sm:p-7">
          <div className="flex items-center gap-3.5">
            <div className="grid size-11 place-items-center rounded-control bg-brand-100 text-sm font-semibold">{iniciais(f.razaoSocial)}</div>
            <div>
              <h2 className="text-lg">{f.razaoSocial}</h2>
              <p className="text-sm text-ink-soft">
                <span className="font-num">{formatBRLCompacto(proposta.valor)}</span>
                {concluido && <> · concluído em <span className="font-num">{new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(new Date(concluido.em))}</span></>}
              </p>
            </div>
          </div>

          {c.avaliacao ? (
            <div className="space-y-2">
              <p className="text-sm font-medium">Avaliação registrada</p>
              <StarsDisplay nota={c.avaliacao.nota} />
              {c.avaliacao.comentario && <p className="text-sm text-ink-soft">“{c.avaliacao.comentario}”</p>}
            </div>
          ) : (
            <>
              <div>
                <p className="mb-2.5 text-sm font-medium">Como foi o serviço?</p>
                <StarsInput value={nota} onChange={setNota} />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="comentario" className="block text-sm font-medium">Comentário <span className="font-normal text-ink-soft">(opcional)</span></label>
                <Textarea id="comentario" rows={3} value={comentario} onChange={(e) => setComentario(e.target.value)} placeholder="O que a equipe precisa saber antes de contratar de novo?" />
              </div>

              <ErroEnvio erro={ir.avaliar.error} />

              <Button
                size="lg"
                variant="accent"
                disabled={nota === 0}
                loading={ir.avaliar.isPending}
                onClick={() => ir.avaliar.mutate({ nota, comentario: comentario.trim() || undefined }, { onSuccess: () => router.push(`/ordens/${c.id}`) })}
              >
                Salvar avaliação
              </Button>
            </>
          )}
        </section>

        <aside className="space-y-5 rounded-card bg-ink p-6 text-on-brand">
          <div className="flex items-center gap-2.5">
            <Lock className="size-4 text-on-brand/60" aria-hidden />
            <span className="text-sm font-semibold">Visível para a administradora e os síndicos</span>
          </div>
          <p className="text-sm leading-relaxed text-on-brand/70">Moradores não veem notas nem comentários. A média orienta a escolha nas próximas cotações.</p>

          <div className="space-y-4 border-t border-on-brand/15 pt-5">
            <p className="text-xs font-medium text-on-brand/60">Histórico deste prestador</p>
            {historico.isError && !hist ? (
              <p role="alert" className="text-sm text-on-brand/80">
                Não foi possível carregar o histórico.{" "}
                <button type="button" onClick={() => historico.refetch()} className="font-medium underline underline-offset-2">Tentar novamente</button>
              </p>
            ) : !hist ? (
              <Skeleton className="h-24 bg-on-brand/10" />
            ) : hist.totalServicos === 0 ? (
              <p className="text-sm text-on-brand/70">Ainda sem serviços concluídos na plataforma.</p>
            ) : (
              <>
                <div className="flex items-baseline gap-2">
                  <span className="font-num text-4xl font-semibold tracking-tight">{hist.media.toFixed(1).replace(".", ",")}</span>
                  <span className="text-sm text-on-brand/70">em {hist.totalServicos} serviços</span>
                </div>
                <dl className="space-y-2 text-sm">
                  {hist.porCategoria.map((cat) => (
                    <div key={cat.categoria} className="flex justify-between gap-3">
                      <dt className="text-on-brand/70">{cat.categoria}</dt>
                      <dd className="font-num">{cat.total} serviços</dd>
                    </div>
                  ))}
                  <div className="flex justify-between gap-3">
                    <dt className="text-on-brand/70">Prazo cumprido</dt>
                    <dd className="font-num">{hist.prazoCumprido.cumpridos} de {hist.prazoCumprido.total}</dd>
                  </div>
                  {hist.ultimoServicoEm && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-on-brand/70">Último serviço</dt>
                      <dd className="font-num">{formatMesAno(hist.ultimoServicoEm)}</dd>
                    </div>
                  )}
                </dl>
              </>
            )}
          </div>
          <p className="text-xs text-on-brand/50">Execução prevista neste serviço: <span className="font-num">{formatDuracaoLonga(proposta.tempoExecucaoHoras)}</span></p>
        </aside>
      </div>
    </>
  );
}
