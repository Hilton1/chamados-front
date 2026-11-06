"use client";

import { ClipboardList, Search, SearchX } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useDeferredValue, useState } from "react";
import { useMe } from "@/components/app-shell/me-gate";
import { OrdemCard } from "@/components/ordem/ordem-card";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState, PageHeader, SkeletonCabecalho, SkeletonCards } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/field";
import { Paginacao } from "@/components/ui/paginacao";
import { podeAbrirOrdem } from "@/lib/perfil";
import { ErroConsulta } from "@/components/estado-erro";
import { useCategorias, useOrdens } from "@/lib/queries";
import { cn } from "@/lib/utils";
import type { Ordem } from "@/types";

const POR_PAGINA = 5;

type Situacao = "todos" | "urgentes" | "aguardando" | "recebendo" | "execucao" | "encerrados";

const ativo = (c: Ordem) => c.status !== "CONCLUIDO" && c.status !== "CANCELADO";

const SITUACOES: { id: Situacao; rotulo: string; filtro: (c: Ordem) => boolean }[] = [
  { id: "todos", rotulo: "Todas as situações", filtro: () => true },
  { id: "urgentes", rotulo: "Urgentes", filtro: (c) => c.urgencia === "URGENTE" && ativo(c) },
  { id: "aguardando", rotulo: "Aguardando aprovação", filtro: (c) => c.status === "AGUARDANDO_APROVACAO" },
  { id: "recebendo", rotulo: "Recebendo propostas", filtro: (c) => c.status === "ABERTO" },
  { id: "execucao", rotulo: "Em execução", filtro: (c) => c.status === "EM_EXECUCAO" },
  { id: "encerrados", rotulo: "Encerradas", filtro: (c) => !ativo(c) },
];

function Chip({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      className={cn(
        "h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors",
        ativo ? "border-ink bg-ink text-on-brand" : "border-ink/10 bg-surface text-ink-soft hover:bg-brand-50",
      )}
    >
      {children}
    </button>
  );
}

function OrdensConteudo() {
  const me = useMe();
  const params = useSearchParams();
  const { data: categorias = [] } = useCategorias();
  const [busca, setBusca] = useState("");
  const [situacao, setSituacao] = useState<Situacao>(SITUACOES.find((s) => s.id === params.get("aba"))?.id ?? "todos");
  const [categoriaId, setCategoriaId] = useState<string>();
  const buscaAdiada = useDeferredValue(busca);
  const consulta = useOrdens({ busca: buscaAdiada });
  const { data, isLoading, isPlaceholderData } = consulta;

  // A página volta para 1 sempre que algum filtro muda (sem efeito: a página vale só para a chave atual).
  const chave = `${buscaAdiada}|${situacao}|${categoriaId ?? ""}`;
  const [pg, setPg] = useState({ chave: "", n: 1 });
  const pagina = pg.chave === chave ? pg.n : 1;

  const todos = data ?? [];
  const filtro = SITUACOES.find((s) => s.id === situacao)!.filtro;
  const visiveis = todos.filter(filtro).filter((c) => !categoriaId || c.categorias.some((x) => x.id === categoriaId));
  const paginaAtual = visiveis.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);

  const aguardando = todos.filter((c) => c.status === "ABERTO").length;
  const prontos = todos.filter((c) => (c.status === "ABERTO" && c.totalPropostas > 0) || c.status === "AGUARDANDO_APROVACAO").length;
  const categoriasUsadas = categorias.filter((c) => !c.interna || me.perfil === "ADMIN");

  return (
    <>
      <PageHeader
        title="Ordens de serviço"
        description={!data ? undefined : `${aguardando} aguardando propostas · ${prontos} prontos para decisão`}
        actions={podeAbrirOrdem(me.perfil) && <Link href="/ordens/nova" className={cn(buttonVariants({ variant: "accent", size: "lg" }), "hidden sm:inline-flex")}>Abrir ordem</Link>}
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por título, bloco ou especialidade"
            aria-label="Buscar ordens"
            type="search"
            className="h-12 rounded-full pl-11"
          />
        </div>
        <Select value={situacao} onChange={(e) => setSituacao(e.target.value as Situacao)} aria-label="Situação" className="h-12 rounded-full px-5 sm:w-56">
          {SITUACOES.map((s) => (
            <option key={s.id} value={s.id}>{s.rotulo}{s.id !== "todos" ? ` (${todos.filter(s.filtro).length})` : ""}</option>
          ))}
        </Select>
      </div>

      <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Categoria">
        <Chip ativo={!categoriaId} onClick={() => setCategoriaId(undefined)}>Todos</Chip>
        {categoriasUsadas.map((c) => (
          <Chip key={c.id} ativo={categoriaId === c.id} onClick={() => setCategoriaId(categoriaId === c.id ? undefined : c.id)}>{c.nome}</Chip>
        ))}
      </div>

      <div className={cn("mt-6 flex flex-col gap-3", isPlaceholderData && "opacity-60")}>
        {data && consulta.isError && <ErroConsulta compacto consulta={consulta} />}
        {isLoading ? (
          <SkeletonCards quantidade={3} />
        ) : !data ? (
          <ErroConsulta consulta={consulta} titulo="Não foi possível carregar as ordens de serviço" />
        ) : paginaAtual.length > 0 ? (
          paginaAtual.map((c) => <OrdemCard key={c.id} ordem={c} mostrarCondominio={me.condominios.length > 1} />)
        ) : (
          <EmptyState
            icon={busca ? SearchX : ClipboardList}
            title="Nenhuma ordem de serviço por aqui"
            description={busca ? "Tente outra palavra na busca." : "Quando algo entrar nesta situação, aparece nesta lista."}
            action={podeAbrirOrdem(me.perfil) && <Link href="/ordens/nova" className={buttonVariants({ variant: "accent" })}>Abrir ordem</Link>}
          />
        )}
      </div>

      <Paginacao pagina={pagina} total={visiveis.length} porPagina={POR_PAGINA} onChange={(n) => setPg({ chave, n })} />
    </>
  );
}

export default function OrdensPage() {
  return (
    <Suspense fallback={<><SkeletonCabecalho /><SkeletonCards quantidade={3} /></>}>
      <OrdensConteudo />
    </Suspense>
  );
}
