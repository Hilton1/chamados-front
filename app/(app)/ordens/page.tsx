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
import { useCategorias, useOrdensPaginadas } from "@/lib/queries";
import { cn } from "@/lib/utils";
import type { SituacaoOrdens as Situacao } from "@/types";

const POR_PAGINA = 5;

// Filtro, contagens e paginação são feitos na API (GET /ordens?pagina=…).
const SITUACOES: { id: Situacao; rotulo: string }[] = [
  { id: "todos", rotulo: "Todas as situações" },
  { id: "urgentes", rotulo: "Urgentes" },
  { id: "aguardando", rotulo: "Aguardando aprovação" },
  { id: "recebendo", rotulo: "Recebendo propostas" },
  { id: "execucao", rotulo: "Em execução" },
  { id: "encerrados", rotulo: "Encerradas" },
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

  // A página volta para 1 sempre que algum filtro muda (sem efeito: a página vale só para a chave atual).
  const chave = `${buscaAdiada}|${situacao}|${categoriaId ?? ""}`;
  const [pg, setPg] = useState({ chave: "", n: 1 });
  const pagina = pg.chave === chave ? pg.n : 1;

  const consulta = useOrdensPaginadas({
    busca: buscaAdiada.trim() || undefined,
    situacao,
    categoriaId,
    pagina,
    porPagina: POR_PAGINA,
  });
  const { data, isLoading, isPlaceholderData } = consulta;
  const paginaAtual = data?.itens ?? [];
  const contagens = data?.contagens;

  // Filtro removido deixou a página vazia (ex.: última ordem da página 3 mudou de situação): volta uma.
  if (data && !isPlaceholderData && pagina > 1 && data.itens.length === 0 && data.total > 0)
    setPg({ chave, n: Math.max(1, Math.ceil(data.total / POR_PAGINA)) });

  const aguardando = contagens?.recebendo ?? 0;
  const prontos = contagens?.prontas ?? 0;
  const categoriasUsadas = categorias.filter((c) => !c.interna || me.perfil === "ADMIN");

  return (
    <>
      <PageHeader
        title="Ordens de serviço"
        description={!data ? undefined : `${aguardando} aguardando propostas · ${prontos} ${prontos === 1 ? "pronta" : "prontas"} para decisão`}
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
            <option key={s.id} value={s.id}>{s.rotulo}{s.id !== "todos" && contagens ? ` (${contagens[s.id]})` : ""}</option>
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

      <Paginacao pagina={pagina} total={data?.total ?? 0} porPagina={POR_PAGINA} substantivo="ordens de serviço" onChange={(n) => setPg({ chave, n })} />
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
