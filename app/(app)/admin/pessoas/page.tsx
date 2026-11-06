"use client";

import { Plus, Users } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState, PageHeader, SkeletonLinhas } from "@/components/ui/card";
import { Select } from "@/components/ui/field";
import { Busca, Linhas, Selo } from "@/components/ui/lista";
import { PERFIL_LABEL } from "@/lib/perfil";
import { ErroConsulta } from "@/components/estado-erro";
import { useCondominios, usePessoas } from "@/lib/queries";
import type { Pessoa } from "@/types";

export default function PessoasPage() {
  const consulta = usePessoas();
  const { data, isLoading } = consulta;
  const { data: condominios = [] } = useCondominios();
  const [busca, setBusca] = useState("");
  const [condominioId, setCondominioId] = useState("");
  const q = useDeferredValue(busca).trim().toLowerCase();
  const nomeCond = (id: string) => condominios.find((c) => c.id === id)?.nome ?? "—";

  const filtradas = (data ?? [])
    .filter((p) => !q || p.nome.toLowerCase().includes(q) || p.email.includes(q))
    .filter((p) => !condominioId || (condominioId === "adm" ? p.administradora : p.vinculos.some((v) => v.condominioId === condominioId)));

  const acesso = (p: Pessoa) =>
    [p.administradora && "Administradora", ...p.vinculos.map((v) => `${PERFIL_LABEL[v.perfil]} · ${nomeCond(v.condominioId)}`)].filter(Boolean).join("  ·  ");

  return (
    <>
      <PageHeader
        title="Pessoas"
        description="Síndicos, fiscais, zeladores e a equipe da administradora. Cada pessoa tem uma conta e pode ter perfis diferentes em cada condomínio."
        actions={<Link href="/admin/pessoas/nova" className={buttonVariants({ variant: "accent", size: "lg" })}><Plus className="size-5" aria-hidden /> Nova pessoa</Link>}
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_16rem]">
        <Busca valor={busca} onChange={setBusca} placeholder="Buscar por nome ou e-mail" />
        <Select aria-label="Filtrar por condomínio" value={condominioId} onChange={(e) => setCondominioId(e.target.value)}>
          <option value="">Todos os condomínios</option>
          <option value="adm">Equipe da administradora</option>
          {condominios.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </Select>
      </div>
      {isLoading ? (
        <SkeletonLinhas />
      ) : !data ? (
        <ErroConsulta consulta={consulta} titulo="Não foi possível carregar as pessoas" />
      ) : filtradas.length === 0 ? (
        <EmptyState icon={Users} title="Ninguém por aqui" description="Ajuste a busca ou cadastre uma nova pessoa." />
      ) : (
        <Linhas>
          {filtradas.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/pessoas/${p.id}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3.5 hover:bg-brand-50 sm:px-5">
                <span className="min-w-0">
                  <span className="block font-medium">{p.nome}</span>
                  <span className="block text-sm text-ink-soft">{p.email}</span>
                  <span className="block text-sm text-ink-soft">{acesso(p)}</span>
                </span>
                {!p.ativo ? <Selo tom="inativo">Inativa</Selo> : !p.contaCriada ? <Selo tom="espera">Convite pendente</Selo> : <Selo tom="ok">Ativa</Selo>}
              </Link>
            </li>
          ))}
        </Linhas>
      )}
    </>
  );
}
