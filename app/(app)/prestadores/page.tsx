"use client";

import { Plus, SearchX } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useDeferredValue, useState } from "react";
import { useMe } from "@/components/app-shell/me-gate";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState, PageHeader, SkeletonLinhas } from "@/components/ui/card";
import { Select } from "@/components/ui/field";
import { Busca, Chip, Linhas } from "@/components/ui/lista";
import { SeloPrestador } from "@/components/prestador/selo-prestador";
import { formatTelefone } from "@/lib/format";
import { ErroConsulta } from "@/components/estado-erro";
import { usePrestadores, useTodasCategorias } from "@/lib/queries";
import type { FiltroPrestadores } from "@/types";

const SITUACOES: { id: FiltroPrestadores["situacao"]; rotulo: string }[] = [
  { id: undefined, rotulo: "Todos" },
  { id: "PENDENTE", rotulo: "Aguardando aprovação" },
  { id: "ATIVO", rotulo: "Ativos" },
  { id: "INATIVO", rotulo: "Inativos" },
];

export default function PrestadoresPage() {
  return (
    <Suspense fallback={<SkeletonLinhas quantidade={5} />}>
      <PrestadoresConteudo />
    </Suspense>
  );
}

function PrestadoresConteudo() {
  const me = useMe();
  const admin = me.perfil === "ADMIN";
  const params = useSearchParams();
  const [busca, setBusca] = useState("");
  // ?situacao=PENDENTE vem do aviso do painel ("prestador aguardando aprovação").
  const daUrl = SITUACOES.find((s) => s.id && s.id === params.get("situacao"))?.id;
  const [situacao, setSituacao] = useState<FiltroPrestadores["situacao"]>(admin ? daUrl : "ATIVO");
  const [categoriaId, setCategoriaId] = useState("");
  const { data: categorias = [] } = useTodasCategorias();
  const consulta = usePrestadores({ busca: useDeferredValue(busca), situacao, categoriaId: categoriaId || undefined });
  const { data, isLoading } = consulta;
  const nomes = (ids: string[]) => ids.map((id) => categorias.find((c) => c.id === id)?.nome).filter(Boolean).join(" · ");

  return (
    <>
      <PageHeader
        title="Prestadores de serviço"
        description={admin ? "Aprove autocadastros, cadastre prestadores e desative quem não atende mais." : "Prestadores aprovados pela administradora, com nota e histórico de serviços."}
        actions={admin && <Link href="/prestadores/novo" className={buttonVariants({ variant: "accent", size: "lg" })}><Plus className="size-5" aria-hidden /> Cadastrar prestador</Link>}
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_16rem]">
        <Busca valor={busca} onChange={setBusca} placeholder="Buscar por nome ou CPF/CNPJ" />
        <Select aria-label="Tipo de serviço" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
          <option value="">Todos os tipos de serviço</option>
          {categorias.filter((c) => admin || (c.ativa && !c.interna)).map((c) => <option key={c.id} value={c.id}>{c.nome}{c.ativa ? "" : " (inativo)"}</option>)}
        </Select>
      </div>
      {admin && (
        <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {SITUACOES.map((s) => <Chip key={s.rotulo} ativo={situacao === s.id} onClick={() => setSituacao(s.id)}>{s.rotulo}</Chip>)}
        </div>
      )}
      {data && consulta.isError && <ErroConsulta compacto consulta={consulta} className="mb-4" />}
      {isLoading ? (
        <SkeletonLinhas />
      ) : !data ? (
        <ErroConsulta consulta={consulta} titulo="Não foi possível carregar os prestadores" />
      ) : data.length === 0 ? (
        <EmptyState icon={SearchX} title="Nenhum prestador encontrado" description="Ajuste os filtros da busca." />
      ) : (
        <Linhas>
          {data.map((p) => (
            <li key={p.id}>
              <Link href={`/prestadores/${p.id}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3.5 hover:bg-brand-50 sm:px-5">
                <span className="min-w-0">
                  <span className="block font-medium">{p.razaoSocial}</span>
                  <span className="block text-sm text-ink-soft">{nomes(p.categoriaIds)}</span>
                  <span className="block text-sm text-ink-soft">
                    {p.totalAvaliacoes > 0 ? <><span className="text-st-espera">★</span> <span className="font-num">{p.mediaAvaliacao.toFixed(1).replace(".", ",")}</span> · </> : "Sem avaliações · "}
                    <span className="font-num">{formatTelefone(p.telefoneWhatsapp)}</span>
                  </span>
                </span>
                <SeloPrestador p={p} />
              </Link>
            </li>
          ))}
        </Linhas>
      )}
    </>
  );
}
