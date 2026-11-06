"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErroConsulta, ErroEnvio } from "@/components/estado-erro";
import { errosDeCampo } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Convite } from "@/components/ui/convite";
import { Alternar } from "@/components/ui/escolha";
import { Field, Input, Select } from "@/components/ui/field";
import { formatTelefone, telefoneParaE164 } from "@/lib/format";
import { PERFIL_LABEL, PERFIS_CONDOMINIO } from "@/lib/perfil";
import { useCondominios } from "@/lib/queries";
import { salvarPessoa } from "@/lib/services";
import type { Pessoa, PessoaInput, PerfilCondominio, Vinculo } from "@/types";

type Erros = Partial<Record<"nome" | "email" | "telefone" | "vinculos", string>>;

function validar(v: PessoaInput, telefone: string): Erros {
  const e: Erros = {};
  if (v.nome.trim().length < 3) e.nome = "Informe o nome completo.";
  if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) e.email = "Informe um e-mail válido.";
  const dig = telefone.replace(/\D/g, "");
  if (dig && ![10, 11].includes(dig.length)) e.telefone = "Celular com DDD.";
  if (!v.administradora && v.vinculos.length === 0) e.vinculos = "Vincule a pelo menos um condomínio (ou marque que é da administradora).";
  if (v.vinculos.some((x) => !x.condominioId)) e.vinculos = "Escolha o condomínio de cada vínculo.";
  const chaves = v.vinculos.map((x) => x.condominioId);
  if (new Set(chaves).size !== chaves.length) e.vinculos = "Cada condomínio entra uma vez só (um perfil por condomínio).";
  return e;
}

/**
 * Cadastro de pessoa pela administradora: síndico, fiscal, zelador ou equipe da administradora.
 * Uma pessoa = uma conta; ela pode ter um perfil diferente em cada condomínio e alterna no menu.
 */
export function PessoaForm({ pessoa, condominioInicial }: { pessoa?: Pessoa; condominioInicial?: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const consultaCondominios = useCondominios();
  const condominios = consultaCondominios.data ?? [];
  const [v, setV] = useState<PessoaInput>(() => ({
    nome: pessoa?.nome ?? "",
    email: pessoa?.email ?? "",
    telefone: pessoa?.telefone,
    administradora: pessoa?.administradora ?? false,
    vinculos: pessoa?.vinculos ?? (condominioInicial ? [{ condominioId: condominioInicial, perfil: "SINDICO" }] : []),
    ativo: pessoa?.ativo ?? true,
  }));
  const [telefone, setTelefone] = useState(pessoa?.telefone ? formatTelefone(pessoa.telefone) : "");
  const [erros, setErros] = useState<Erros>({});
  const set = <K extends keyof PessoaInput>(k: K, val: PessoaInput[K]) => setV((x) => ({ ...x, [k]: val }));
  const setVinculo = (i: number, mud: Partial<Vinculo>) => set("vinculos", v.vinculos.map((x, j) => (j === i ? { ...x, ...mud } : x)));

  const salvar = useMutation({
    mutationFn: () =>
      salvarPessoa(pessoa?.id, {
        ...v,
        nome: v.nome.trim(),
        email: v.email.trim().toLowerCase(),
        telefone: telefone.replace(/\D/g, "") ? telefoneParaE164(telefone) : undefined,
      }),
    onSuccess: (p) => {
      qc.invalidateQueries({ queryKey: ["pessoas"] });
      qc.invalidateQueries({ queryKey: ["pessoa", p.id] });
      qc.invalidateQueries({ queryKey: ["me"] });
      router.push(pessoa ? "/admin/pessoas" : `/admin/pessoas/${p.id}`);
    },
    onError: (e) => {
      setErros((atual) => ({ ...atual, ...(errosDeCampo(e) as Erros) }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    meta: { sucesso: pessoa ? "Dados da pessoa salvos." : "Pessoa cadastrada. Envie o convite para ela criar a conta.", erroInline: true },
  });

  const ativos = condominios.filter((c) => c.ativo || v.vinculos.some((x) => x.condominioId === c.id));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const er = validar(v, telefone);
        setErros(er);
        if (Object.keys(er).length === 0) salvar.mutate();
      }}
      noValidate
      className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start"
    >
      <div className="space-y-6">
        {pessoa && !pessoa.contaCriada && <Convite nome={pessoa.nome} email={pessoa.email} telefone={pessoa.telefone} />}
        <Card>
          <CardHeader title="Dados" />
          <CardBody className="space-y-4">
            <ErroEnvio erro={salvar.error} />
            <Field label="Nome completo" htmlFor="nome" required error={erros.nome}>
              <Input id="nome" value={v.nome} onChange={(e) => set("nome", e.target.value)} aria-invalid={!!erros.nome} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="E-mail" htmlFor="email" required error={erros.email} hint="A pessoa entra no sistema com este e-mail (senha ou Google).">
                <Input id="email" type="email" value={v.email} onChange={(e) => set("email", e.target.value)} aria-invalid={!!erros.email} disabled={pessoa?.contaCriada} />
              </Field>
              <Field label="WhatsApp (celular)" htmlFor="telefone" error={erros.telefone} hint="Para mandar o convite e falar com a pessoa.">
                <Input id="telefone" type="tel" inputMode="tel" placeholder="(82) 99999-9999" value={telefone} onChange={(e) => setTelefone(formatTelefone(e.target.value))} aria-invalid={!!erros.telefone} />
              </Field>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Acesso" />
          <CardBody className="space-y-4">
            {consultaCondominios.isError && <ErroConsulta compacto consulta={consultaCondominios} />}
            <Alternar
              id="administradora"
              rotulo="Faz parte da administradora"
              descricao="Vê e gerencia todos os condomínios, prestadores e cadastros."
              valor={v.administradora}
              onChange={(x) => set("administradora", x)}
            />
            <div>
              <p className="text-sm font-medium">Condomínios e perfis</p>
              <p className="mb-3 text-sm text-ink-soft">Uma pessoa pode ter um perfil diferente em cada condomínio (ex.: síndica em um, fiscal em outro). Ela troca de perfil no menu.</p>
              {v.vinculos.length > 0 && (
                <ul className="space-y-2">
                  {v.vinculos.map((x, i) => (
                    <li key={i} className="grid grid-cols-[minmax(0,1fr)_9rem_auto] items-center gap-2">
                      <Select aria-label="Condomínio" value={x.condominioId} onChange={(e) => setVinculo(i, { condominioId: e.target.value })}>
                        <option value="">Condomínio…</option>
                        {ativos.map((c) => <option key={c.id} value={c.id}>{c.nome}{c.ativo ? "" : " (inativo)"}</option>)}
                      </Select>
                      <Select aria-label="Perfil" value={x.perfil} onChange={(e) => setVinculo(i, { perfil: e.target.value as PerfilCondominio })}>
                        {PERFIS_CONDOMINIO.map((p) => <option key={p} value={p}>{PERFIL_LABEL[p]}</option>)}
                      </Select>
                      <button type="button" aria-label="Remover vínculo" onClick={() => set("vinculos", v.vinculos.filter((_, j) => j !== i))} className="grid size-11 place-items-center rounded-control text-ink-soft hover:bg-brand-50">
                        <X className="size-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <Button variant="outline" size="sm" className="mt-3" onClick={() => set("vinculos", [...v.vinculos, { condominioId: "", perfil: "SINDICO" }])}>
                <Plus className="size-4" aria-hidden /> Adicionar condomínio
              </Button>
              {erros.vinculos && <p role="alert" className="mt-2 text-sm text-urgent">{erros.vinculos}</p>}
            </div>
          </CardBody>
        </Card>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6">
        <Alternar id="ativo" rotulo="Acesso ativo" descricao="Desativar bloqueia a entrada sem apagar o histórico das ordens de serviço." valor={v.ativo} onChange={(x) => set("ativo", x)} />
        <div className="flex flex-col gap-2">
          <Button type="submit" size="lg" variant="accent" loading={salvar.isPending}>{pessoa ? "Salvar alterações" : "Cadastrar pessoa"}</Button>
          <Link href="/admin/pessoas" className="text-center text-sm text-ink-soft underline underline-offset-2">Cancelar</Link>
        </div>
        {!pessoa && <p className="text-sm text-ink-soft">Depois de cadastrar, mande o convite: a pessoa cria a conta com o mesmo e-mail e já entra com o perfil certo.</p>}
      </aside>
    </form>
  );
}
