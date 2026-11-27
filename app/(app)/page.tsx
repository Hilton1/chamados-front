"use client";

import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { useMe } from "@/components/app-shell/me-gate";
import { OrdemCard } from "@/components/ordem/ordem-card";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState, PageHeader, SectionLabel, SkeletonCards } from "@/components/ui/card";
import { formatDataLonga, saudacao, textoPrazo } from "@/lib/format";
import { acoesOrdem, nomeAprovador, podeAbrirOrdem } from "@/lib/perfil";
import { ErroConsulta } from "@/components/estado-erro";
import { useOrdens, usePrestadores } from "@/lib/queries";
import { cn } from "@/lib/utils";
import type { Me, Ordem } from "@/types";

const LIMITE_AGORA = 4;
const LIMITE_ACOMPANHANDO = 3;

const ativo = (c: Ordem) => c.status !== "CONCLUIDO" && c.status !== "CANCELADO";

interface Aviso {
  id: string;
  href: string;
  texto: string;
}

const ultimoEvento = (c: Ordem) => [...c.eventos].sort((a, b) => +new Date(b.em) - +new Date(a.em))[0];

/** Avisos sem bloquear nada: o que está parado, abaixo do mínimo de propostas ou esperando quem está logado. */
function avisosPara(me: Me, todos: Ordem[]): Aviso[] {
  const out: Aviso[] = [];
  const add = (c: Ordem, texto: string) => out.push({ id: c.id, href: `/ordens/${c.id}`, texto });
  for (const c of todos) {
    const a = acoesOrdem(me, c);
    const reprovado = c.status === "ABERTO" && ultimoEvento(c)?.tipo === "REPROVADA";
    // Decisão pendente de quem está logado vem primeiro, para qualquer perfil.
    if (a.reprovar) add(c, `#${c.numero} espera sua decisão: aprovar ou reprovar.`);
    else if (a.aprovar) add(c, `#${c.numero} tem propostas e você aprova direto neste condomínio.`);
    if (me.perfil === "ADMIN") {
      if (reprovado) add(c, `#${c.numero}: ${nomeAprovador(c)} reprovou a proposta. Transfira outra.`);
      else if (c.status === "ABERTO" && c.totalPropostas < 3)
        add(c, `#${c.numero} tem ${c.totalPropostas} de 3 propostas. ${textoPrazo(c.prazoPropostasAte)}.`);
      if (c.status === "AGUARDANDO_APROVACAO" && !a.reprovar) add(c, `#${c.numero} espera a decisão de ${nomeAprovador(c)}.`);
    } else if (me.perfil === "SINDICO") {
      if (c.status === "AGUARDANDO_APROVACAO" && !a.reprovar) add(c, `#${c.numero} está com ${nomeAprovador(c)} para aprovação.`);
    } else {
      // fiscal e zelador acompanham o que abriram
      if (c.status === "ABERTO" && c.totalPropostas === 0) add(c, `#${c.numero} ainda não recebeu propostas. ${textoPrazo(c.prazoPropostasAte)}.`);
      if (reprovado) add(c, `#${c.numero} voltou para a administradora escolher outra proposta.`);
      if (c.status === "AGUARDANDO_APROVACAO" && !a.reprovar) add(c, `#${c.numero} está com ${nomeAprovador(c)} para aprovação.`);
    }
    if (a.concluir && a.notaPendente) add(c, `#${c.numero} em execução, aguardando a nota fiscal do prestador.`);
    else if (a.concluir) add(c, `#${c.numero} em execução. Ao terminar, conclua com o comprovante de pagamento.`);
    if (a.avaliar) add(c, `#${c.numero} foi concluída. Avalie o prestador.`);
  }
  return out;
}

export default function PainelPage() {
  const me = useMe();
  const consulta = useOrdens();
  const { data, isLoading } = consulta;

  const ordens = (data ?? []).filter(ativo);
  const conta = (s: Ordem["status"]) => ordens.filter((c) => c.status === s).length;
  const urgentes = ordens.filter((c) => c.urgencia === "URGENTE");

  // O que pede ação do perfil vem primeiro; o resto fica em "Acompanhando".
  const pedeAcao = (c: Ordem) => {
    const a = acoesOrdem(me, c);
    if (a.reprovar || a.aprovar) return true; // decisão de quem aprova (qualquer perfil)
    if (me.perfil === "ADMIN") return (c.status === "ABERTO" && c.totalPropostas > 0) || c.urgencia === "URGENTE";
    return false; // os demais acompanham
  };
  const agora = ordens.filter(pedeAcao);
  const acompanhando = ordens.filter((c) => !pedeAcao(c));
  // Autocadastros esperando a administradora (só ela vê e aprova).
  const pendentes = usePrestadores({ situacao: "PENDENTE" }, { enabled: me.perfil === "ADMIN" }).data ?? [];
  const avisos = [
    ...(me.perfil === "ADMIN" && pendentes.length > 0
      ? [{
          id: "prestadores-pendentes",
          href: "/prestadores?situacao=PENDENTE",
          texto: pendentes.length === 1
            ? `${pendentes[0].razaoSocial} pediu cadastro como prestador. Confira e aprove.`
            : `${pendentes.length} prestadores aguardam a aprovação do cadastro.`,
        }]
      : []),
    ...avisosPara(me, data ?? []),
  ];

  // Resumo clicável: cada chip leva à lista já filtrada.
  const resumo = [
    { n: urgentes.length, rotulo: urgentes.length === 1 ? "urgente" : "urgentes", aba: "urgentes", alerta: true },
    { n: conta("AGUARDANDO_APROVACAO"), rotulo: "aguardando aprovação", aba: "aguardando" },
    { n: conta("ABERTO"), rotulo: "recebendo propostas", aba: "recebendo" },
    { n: conta("EM_EXECUCAO"), rotulo: "em execução", aba: "execucao" },
  ];

  return (
    <>
      <PageHeader
        eyebrow={formatDataLonga()}
        title={`${saudacao()}, ${me.nome.split(" ")[0]}`}
        actions={
          podeAbrirOrdem(me.perfil) && (
            <Link href="/ordens/nova" className={cn(buttonVariants({ variant: "accent", size: "lg" }), "hidden sm:inline-flex")}>
              Abrir ordem de serviço
            </Link>
          )
        }
      />

      {!isLoading && ordens.length > 0 && (
        <div className="no-scrollbar -mt-2 mb-7 -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" aria-label="Resumo">
          {resumo.map((r) => (
            <Link
              key={r.aba}
              href={`/ordens?aba=${r.aba}`}
              className={cn(
                "flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm transition-colors",
                r.alerta && r.n > 0 ? "border-urgent/30 bg-urgent/5 text-urgent hover:bg-urgent/10" : "border-ink/10 bg-surface text-ink-soft hover:bg-brand-50",
              )}
            >
              <span className={cn("font-num text-base font-semibold", !(r.alerta && r.n > 0) && "text-ink")}>{r.n}</span>
              {r.rotulo}
            </Link>
          ))}
        </div>
      )}

      {isLoading ? (
        <SkeletonCards quantidade={3} />
      ) : !data ? (
        <ErroConsulta consulta={consulta} titulo="Não foi possível carregar o painel" />
      ) : (
        <div className={cn("grid grid-cols-[minmax(0,1fr)] gap-8 lg:items-start", avisos.length > 0 && "lg:grid-cols-[minmax(0,1fr)_18rem]")}>
          <div className="space-y-8">
            {agora.length > 0 && (
              <section>
                <h2 className="mb-3 text-lg">{me.perfil === "ADMIN" ? "Precisa de você agora" : "Esperando sua aprovação"}</h2>
                <div className="flex flex-col gap-3">
                  {agora.slice(0, LIMITE_AGORA).map((c) => <OrdemCard key={c.id} ordem={c} mostrarCondominio={me.condominios.length > 1} />)}
                </div>
              </section>
            )}
            {acompanhando.length > 0 && (
              <section>
                <h2 className="mb-3 text-lg">{me.perfil === "FISCAL" || me.perfil === "ZELADOR" ? "Suas ordens de serviço em andamento" : "Acompanhando"}</h2>
                <div className="flex flex-col gap-3">
                  {acompanhando.slice(0, LIMITE_ACOMPANHANDO).map((c) => <OrdemCard key={c.id} ordem={c} mostrarCondominio={me.condominios.length > 1} />)}
                </div>
              </section>
            )}
            {(agora.length > LIMITE_AGORA || acompanhando.length > LIMITE_ACOMPANHANDO) && (
              <Link href="/ordens" className={buttonVariants({ variant: "outline" })}>Ver todas as ordens de serviço</Link>
            )}
            {agora.length === 0 && acompanhando.length === 0 && (
              <EmptyState
                icon={CircleCheck}
                title="Tudo em dia por aqui"
                description="Quando abrir uma ordem de serviço, ela aparece nesta tela."
                action={podeAbrirOrdem(me.perfil) && <Link href="/ordens/nova" className={buttonVariants({ variant: "accent" })}>Abrir ordem de serviço</Link>}
              />
            )}
          </div>

          {avisos.length > 0 && (
            <aside className="overflow-hidden rounded-card border border-line bg-surface">
              <SectionLabel count={avisos.length}>Atenção</SectionLabel>
              <ul>
                {avisos.map((a) => (
                  <li key={a.id + a.texto} className="border-b border-line last:border-b-0">
                    <Link href={a.href} className="flex gap-2.5 px-4 py-3 text-sm leading-snug hover:bg-brand-50">
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-st-espera" aria-hidden />
                      {a.texto}
                    </Link>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </div>
      )}
    </>
  );
}
