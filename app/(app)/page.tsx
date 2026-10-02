"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useMe } from "@/components/app-shell/me-gate";
import { ChamadoCard } from "@/components/chamado/chamado-card";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader, SectionLabel, Skeleton } from "@/components/ui/card";
import { formatDataLonga, saudacao, tempoRelativo } from "@/lib/format";
import { podeAbrirChamado } from "@/lib/perfil";
import { useChamados } from "@/lib/queries";
import { cn } from "@/lib/utils";
import type { Chamado, Perfil } from "@/types";

const LIMITE_AGORA = 4;
const LIMITE_ACOMPANHANDO = 3;

const ativo = (c: Chamado) => c.status !== "CONCLUIDO" && c.status !== "CANCELADO";

interface Aviso {
  id: string;
  href: string;
  texto: string;
}

const ultimoEvento = (c: Chamado) => [...c.eventos].sort((a, b) => +new Date(b.em) - +new Date(a.em))[0];

/** Avisos sem bloquear nada: o que está parado, abaixo do mínimo de propostas ou esperando o próprio perfil. */
function avisosPara(perfil: Perfil, todos: Chamado[]): Aviso[] {
  const out: Aviso[] = [];
  const add = (c: Chamado, texto: string) => out.push({ id: c.id, href: `/chamados/${c.id}`, texto });
  for (const c of todos) {
    const reprovado = c.status === "ABERTO" && ultimoEvento(c)?.tipo === "REPROVADA";
    if (perfil === "ADMIN") {
      if (reprovado) add(c, `#${c.numero}: o síndico reprovou a proposta. Transfira outra.`);
      else if (c.status === "ABERTO" && c.totalPropostas < 3)
        add(c, `#${c.numero} tem ${c.totalPropostas} de 3 propostas. Prazo ${tempoRelativo(c.prazoPropostasAte)}.`);
      if (c.status === "AGUARDANDO_APROVACAO") add(c, `#${c.numero} espera a decisão do síndico.`);
    } else if (perfil === "SINDICO") {
      if (c.status === "AGUARDANDO_APROVACAO") add(c, `#${c.numero} espera sua decisão: aprovar ou reprovar.`);
      if (c.status === "EM_EXECUCAO") add(c, `#${c.numero} está em execução. Marque como concluído quando terminar.`);
      if (c.status === "CONCLUIDO" && !c.avaliacao) add(c, `#${c.numero} foi concluído. Avalie o prestador.`);
    } else {
      // fiscal e zelador acompanham o que abriram
      if (c.status === "ABERTO" && c.totalPropostas === 0) add(c, `#${c.numero} ainda não recebeu propostas. Prazo ${tempoRelativo(c.prazoPropostasAte)}.`);
      if (reprovado) add(c, `#${c.numero} voltou para a administradora escolher outra proposta.`);
      if (c.status === "AGUARDANDO_APROVACAO") add(c, `#${c.numero} está com o síndico para aprovação.`);
    }
  }
  return out;
}

export default function PainelPage() {
  const me = useMe();
  const router = useRouter();
  const { data, isLoading } = useChamados();

  useEffect(() => {
    if (me.perfil === "PRESTADOR") router.replace("/mural");
  }, [me.perfil, router]);

  if (me.perfil === "PRESTADOR") return null;

  const chamados = (data ?? []).filter(ativo);
  const conta = (s: Chamado["status"]) => chamados.filter((c) => c.status === s).length;
  const urgentes = chamados.filter((c) => c.urgencia === "URGENTE");

  // O que pede ação do perfil vem primeiro; o resto fica em "Acompanhando".
  const pedeAcao = (c: Chamado) =>
    me.perfil === "SINDICO"
      ? c.status === "AGUARDANDO_APROVACAO"
      : me.perfil === "ADMIN"
        ? (c.status === "ABERTO" && c.totalPropostas > 0) || c.urgencia === "URGENTE"
        : false; // fiscal e zelador só acompanham o que abriram
  const agora = chamados.filter(pedeAcao);
  const acompanhando = chamados.filter((c) => !pedeAcao(c));
  const avisos = avisosPara(me.perfil, data ?? []);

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
          podeAbrirChamado(me.perfil) && (
            <Link href="/chamados/novo" className={cn(buttonVariants({ variant: "accent", size: "lg" }), "hidden sm:inline-flex")}>
              Abrir chamado
            </Link>
          )
        }
      />

      {!isLoading && chamados.length > 0 && (
        <div className="no-scrollbar -mt-2 mb-7 -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" aria-label="Resumo">
          {resumo.map((r) => (
            <Link
              key={r.aba}
              href={`/chamados?aba=${r.aba}`}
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
        <Skeleton className="h-64" />
      ) : (
        <div className={cn("grid grid-cols-[minmax(0,1fr)] gap-8 lg:items-start", avisos.length > 0 && "lg:grid-cols-[minmax(0,1fr)_18rem]")}>
          <div className="space-y-8">
            {agora.length > 0 && (
              <section>
                <h2 className="mb-3 text-lg">{me.perfil === "SINDICO" ? "Esperando sua aprovação" : "Precisa de você agora"}</h2>
                <div className="flex flex-col gap-3">
                  {agora.slice(0, LIMITE_AGORA).map((c) => <ChamadoCard key={c.id} chamado={c} mostrarCondominio={me.condominios.length > 1} />)}
                </div>
              </section>
            )}
            {acompanhando.length > 0 && (
              <section>
                <h2 className="mb-3 text-lg">{me.perfil === "FISCAL" || me.perfil === "ZELADOR" ? "Seus chamados em andamento" : "Acompanhando"}</h2>
                <div className="flex flex-col gap-3">
                  {acompanhando.slice(0, LIMITE_ACOMPANHANDO).map((c) => <ChamadoCard key={c.id} chamado={c} mostrarCondominio={me.condominios.length > 1} />)}
                </div>
              </section>
            )}
            {(agora.length > LIMITE_AGORA || acompanhando.length > LIMITE_ACOMPANHANDO) && (
              <Link href="/chamados" className={buttonVariants({ variant: "outline" })}>Ver todos os chamados</Link>
            )}
            {agora.length === 0 && acompanhando.length === 0 && (
              <p className="rounded-card border border-dashed border-ink/20 bg-surface px-6 py-12 text-center text-ink-soft">
                Tudo em dia por aqui. Quando abrir um chamado, ele aparece nesta tela.
              </p>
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
