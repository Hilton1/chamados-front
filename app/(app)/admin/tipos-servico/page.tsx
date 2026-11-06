"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { ErroConsulta, ErroEnvio } from "@/components/estado-erro";
import { errosDeCampo } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { PageHeader, SkeletonLinhas } from "@/components/ui/card";
import { Dialogo } from "@/components/ui/dialogo";
import { Alternar } from "@/components/ui/escolha";
import { Field, Input } from "@/components/ui/field";
import { Linhas, Selo } from "@/components/ui/lista";
import { useTodasCategorias, useUsoCategorias } from "@/lib/queries";
import { salvarCategoria } from "@/lib/services";
import type { Categoria, CategoriaInput } from "@/types";

const VAZIO: CategoriaInput = { nome: "", interna: false, zeladorPodeAbrir: false, ativa: true };

function Editor({ categoria, onFechar }: { categoria: Categoria | null; onFechar: () => void }) {
  const qc = useQueryClient();
  const [v, setV] = useState<CategoriaInput>(categoria ? { nome: categoria.nome, interna: categoria.interna, zeladorPodeAbrir: categoria.zeladorPodeAbrir, ativa: categoria.ativa } : VAZIO);
  const [erro, setErro] = useState<string>();
  const salvar = useMutation({
    mutationFn: () => salvarCategoria(categoria?.id, v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["categorias"] });
      onFechar();
    },
    onError: (e) => {
      const campo = errosDeCampo(e).nome;
      if (campo) setErro(campo);
    },
    meta: { sucesso: categoria ? "Tipo de serviço salvo." : "Tipo de serviço cadastrado.", erroInline: true },
  });
  const set = <K extends keyof CategoriaInput>(k: K, val: CategoriaInput[K]) => setV((x) => ({ ...x, [k]: val }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (v.nome.trim().length < 3) return setErro("Dê um nome com pelo menos 3 letras.");
        setErro(undefined);
        salvar.mutate();
      }}
      noValidate
      className="space-y-3"
    >
      <ErroEnvio erro={salvar.error} />
      <Field label="Nome" htmlFor="nome" required error={erro}>
        <Input id="nome" autoFocus placeholder="Ex.: Piscina" value={v.nome} onChange={(e) => set("nome", e.target.value)} aria-invalid={!!erro} />
      </Field>
      <Alternar id="interna" rotulo="Uso interno" descricao="Só a administradora abre ordens de serviço deste tipo (ex.: TI). Não aparece para prestadores no autocadastro." valor={v.interna} onChange={(x) => set("interna", x)} />
      <Alternar id="zelador" rotulo="Zelador pode abrir" descricao="Libera este tipo para o perfil de zelador (ex.: limpeza, jardinagem)." valor={v.zeladorPodeAbrir} onChange={(x) => set("zeladorPodeAbrir", x)} />
      <Alternar id="ativa" rotulo="Ativo" descricao="Desativado some das escolhas, mas continua nas ordens de serviço e cadastros antigos." valor={v.ativa} onChange={(x) => set("ativa", x)} />
      <div className="flex flex-col gap-2 pt-2">
        <Button type="submit" size="lg" variant="accent" loading={salvar.isPending}>{categoria ? "Salvar" : "Cadastrar tipo"}</Button>
        <Button size="lg" variant="ghost" onClick={onFechar}>Voltar</Button>
      </div>
    </form>
  );
}

export default function TiposServicoPage() {
  const consulta = useTodasCategorias();
  const { data, isLoading } = consulta;
  const { data: uso = {} } = useUsoCategorias();
  const [editando, setEditando] = useState<Categoria | null | undefined>(undefined); // undefined = fechado, null = novo

  return (
    <>
      <PageHeader
        title="Tipos de serviço"
        description="Os tipos que aparecem ao abrir uma ordem de serviço e no cadastro do prestador. O mural mostra a cada prestador as ordens de serviço dos tipos que ele atende."
        actions={<Button variant="accent" size="lg" onClick={() => setEditando(null)}><Plus className="size-5" aria-hidden /> Novo tipo</Button>}
      />
      {isLoading ? (
        <SkeletonLinhas />
      ) : !data ? (
        <ErroConsulta consulta={consulta} titulo="Não foi possível carregar os tipos de serviço" />
      ) : (
        <Linhas>
          {data.map((c) => (
            <li key={c.id}>
              <button onClick={() => setEditando(c)} className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3.5 text-left hover:bg-brand-50 sm:px-5">
                <span className="min-w-0">
                  <span className="block font-medium">{c.nome}</span>
                  <span className="text-sm text-ink-soft">
                    <span className="font-num">{uso[c.id] ?? 0}</span> {(uso[c.id] ?? 0) === 1 ? "prestador atende" : "prestadores atendem"}
                    {c.interna && " · uso interno"}
                    {c.zeladorPodeAbrir && " · zelador pode abrir"}
                  </span>
                </span>
                {c.ativa ? <Selo tom="ok">Ativo</Selo> : <Selo tom="inativo">Inativo</Selo>}
              </button>
            </li>
          ))}
        </Linhas>
      )}
      <Dialogo aberto={editando !== undefined} onFechar={() => setEditando(undefined)} titulo={editando ? `Editar "${editando.nome}"` : "Novo tipo de serviço"}>
        {editando !== undefined && <Editor key={editando?.id ?? "novo"} categoria={editando} onFechar={() => setEditando(undefined)} />}
      </Dialogo>
    </>
  );
}
