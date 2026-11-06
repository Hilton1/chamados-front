"use client";

import { Building2, Plus } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState, PageHeader, SkeletonLinhas } from "@/components/ui/card";
import { Linhas, Selo } from "@/components/ui/lista";
import { ErroConsulta } from "@/components/estado-erro";
import { useCondominios, usePessoas } from "@/lib/queries";

export default function CondominiosPage() {
  const consulta = useCondominios();
  const { data, isLoading } = consulta;
  const { data: pessoas = [] } = usePessoas();
  const qtd = (id: string) => pessoas.filter((p) => p.ativo && p.vinculos.some((v) => v.condominioId === id)).length;

  return (
    <>
      <PageHeader
        title="Condomínios"
        description="Condomínios atendidos, quem aprova as propostas em cada um e quem tem acesso."
        actions={<Link href="/admin/condominios/novo" className={buttonVariants({ variant: "accent", size: "lg" })}><Plus className="size-5" aria-hidden /> Novo condomínio</Link>}
      />
      {isLoading ? (
        <SkeletonLinhas />
      ) : !data ? (
        <ErroConsulta consulta={consulta} titulo="Não foi possível carregar os condomínios" />
      ) : data.length === 0 ? (
        <EmptyState icon={Building2} title="Nenhum condomínio cadastrado" description="Cadastre o primeiro para abrir ordens de serviço." action={<Link href="/admin/condominios/novo" className={buttonVariants({ variant: "accent" })}>Cadastrar condomínio</Link>} />
      ) : (
        <Linhas>
          {data.map((c) => (
            <li key={c.id}>
              <Link href={`/admin/condominios/${c.id}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3.5 hover:bg-brand-50 sm:px-5">
                <span className="min-w-0">
                  <span className="block font-medium">{c.nome}</span>
                  <span className="text-sm text-ink-soft">
                    {c.bairro}, {c.cidade} · <span className="font-num">{qtd(c.id)}</span> {qtd(c.id) === 1 ? "pessoa" : "pessoas"} · aprova: {c.aprovador?.nome ?? "administradora"}
                  </span>
                </span>
                {c.ativo ? <Selo tom="ok">Ativo</Selo> : <Selo tom="inativo">Inativo</Selo>}
              </Link>
            </li>
          ))}
        </Linhas>
      )}
    </>
  );
}
