"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErroConsulta, ErroEnvio } from "@/components/estado-erro";
import { errosDeCampo } from "@/lib/api";
import { Mapa } from "@/components/mapa";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alternar } from "@/components/ui/escolha";
import { Field, Input, Select } from "@/components/ui/field";
import { Selo } from "@/components/ui/lista";
import { formatDocumento } from "@/lib/format";
import { PERFIL_LABEL } from "@/lib/perfil";
import { usePessoas } from "@/lib/queries";
import { geocodificar, salvarCondominio } from "@/lib/services";
import type { Condominio, CondominioInput } from "@/types";

const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");

const inicialDe = (c?: Condominio): CondominioInput => ({
  nome: c?.nome ?? "",
  cnpj: c?.cnpj,
  endereco: c?.endereco ?? "",
  bairro: c?.bairro ?? "",
  cidade: c?.cidade ?? "",
  uf: c?.uf ?? "AL",
  latitude: c?.latitude,
  longitude: c?.longitude,
  ativo: c?.ativo ?? true,
  aprovadorId: c?.aprovador?.id ?? null,
});

type Erros = Partial<Record<keyof CondominioInput, string>>;

function validar(v: CondominioInput): Erros {
  const e: Erros = {};
  if (v.nome.trim().length < 3) e.nome = "Informe o nome do condomínio.";
  if (v.cnpj && v.cnpj.length !== 14) e.cnpj = "CNPJ incompleto.";
  if (v.endereco.trim().length < 5) e.endereco = "Informe rua e número.";
  if (v.bairro.trim().length < 2) e.bairro = "Informe o bairro.";
  if (v.cidade.trim().length < 2) e.cidade = "Informe a cidade.";
  return e;
}

/** Cadastro e edição do condomínio. Na edição, define quem aprova as propostas e mostra as pessoas vinculadas. */
export function CondominioForm({ condominio }: { condominio?: Condominio }) {
  const router = useRouter();
  const qc = useQueryClient();
  const consultaPessoas = usePessoas();
  const pessoas = consultaPessoas.data ?? [];
  const [v, setV] = useState<CondominioInput>(() => inicialDe(condominio));
  const [erros, setErros] = useState<Erros>({});
  const [buscando, setBuscando] = useState(false);
  const [avisoMapa, setAvisoMapa] = useState<string>();
  const set = <K extends keyof CondominioInput>(k: K, val: CondominioInput[K]) => setV((x) => ({ ...x, [k]: val }));

  const vinculadas = condominio
    ? pessoas.flatMap((p) => p.vinculos.filter((x) => x.condominioId === condominio.id).map((x) => ({ pessoa: p, perfil: x.perfil })))
    : [];
  const podemAprovar = vinculadas.filter((x) => x.pessoa.ativo);

  const salvar = useMutation({
    mutationFn: () => salvarCondominio(condominio?.id, { ...v, nome: v.nome.trim() }),
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: ["condominios"] });
      qc.invalidateQueries({ queryKey: ["condominio", c.id] });
      qc.invalidateQueries({ queryKey: ["me"] });
      router.push(condominio ? "/admin/condominios" : `/admin/condominios/${c.id}`);
    },
    onError: (e) => {
      setErros((atual) => ({ ...atual, ...(errosDeCampo(e) as Erros) }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    meta: { sucesso: condominio ? "Condomínio salvo." : "Condomínio cadastrado.", erroInline: true },
  });

  async function localizar() {
    setBuscando(true);
    setAvisoMapa(undefined);
    try {
      const r = await geocodificar(`${v.endereco}, ${v.bairro}, ${v.cidade} - ${v.uf}`);
      if (r) setV((x) => ({ ...x, ...r }));
      else setAvisoMapa("Endereço não encontrado no mapa. Confira os dados ou preencha as coordenadas à mão.");
    } catch {
      setAvisoMapa("Não foi possível consultar o mapa agora. Preencha as coordenadas à mão, se quiser.");
    } finally {
      setBuscando(false);
    }
  }

  const numero = (s: string) => (s.trim() === "" ? undefined : Number(s.replace(",", ".")));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const er = validar(v);
        setErros(er);
        if (Object.keys(er).length === 0) salvar.mutate();
      }}
      noValidate
      className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start"
    >
      <div className="space-y-6">
        <Card>
          <CardHeader title="Dados do condomínio" />
          <CardBody className="space-y-4">
            <ErroEnvio erro={salvar.error} />
            <Field label="Nome" htmlFor="nome" required error={erros.nome}>
              <Input id="nome" value={v.nome} onChange={(e) => set("nome", e.target.value)} aria-invalid={!!erros.nome} />
            </Field>
            <Field label="CNPJ" htmlFor="cnpj" error={erros.cnpj}>
              <Input id="cnpj" inputMode="numeric" value={v.cnpj ? formatDocumento(v.cnpj) : ""} onChange={(e) => set("cnpj", e.target.value.replace(/\D/g, "").slice(0, 14) || undefined)} aria-invalid={!!erros.cnpj} />
            </Field>
            <Field label="Endereço" htmlFor="endereco" required error={erros.endereco}>
              <Input id="endereco" placeholder="Rua e número" value={v.endereco} onChange={(e) => set("endereco", e.target.value)} aria-invalid={!!erros.endereco} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-[1fr_1fr_6rem]">
              <Field label="Bairro" htmlFor="bairro" required error={erros.bairro}>
                <Input id="bairro" value={v.bairro} onChange={(e) => set("bairro", e.target.value)} aria-invalid={!!erros.bairro} />
              </Field>
              <Field label="Cidade" htmlFor="cidade" required error={erros.cidade}>
                <Input id="cidade" value={v.cidade} onChange={(e) => set("cidade", e.target.value)} aria-invalid={!!erros.cidade} />
              </Field>
              <Field label="UF" htmlFor="uf" required>
                <Select id="uf" value={v.uf} onChange={(e) => set("uf", e.target.value)}>
                  {UFS.map((u) => <option key={u}>{u}</option>)}
                </Select>
              </Field>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Localização no mapa" />
          <CardBody className="space-y-4">
            <p className="text-sm text-ink-soft">Aparece na ordem de serviço. O prestador só vê a região aproximada até ser aprovado.</p>
            <Button variant="outline" onClick={localizar} loading={buscando} disabled={!v.endereco || !v.cidade}>
              <MapPin className="size-4" aria-hidden /> Localizar pelo endereço
            </Button>
            {avisoMapa && <p className="text-sm text-st-espera">{avisoMapa}</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Latitude" htmlFor="lat">
                <Input id="lat" inputMode="decimal" className="font-num" value={v.latitude ?? ""} onChange={(e) => set("latitude", numero(e.target.value))} />
              </Field>
              <Field label="Longitude" htmlFor="lng">
                <Input id="lng" inputMode="decimal" className="font-num" value={v.longitude ?? ""} onChange={(e) => set("longitude", numero(e.target.value))} />
              </Field>
            </div>
            {v.latitude !== undefined && v.longitude !== undefined && (
              <Mapa semAcoes loc={{ precisao: "EXATA", latitude: v.latitude, longitude: v.longitude, endereco: `${v.endereco} — ${v.bairro}, ${v.cidade}` }} />
            )}
          </CardBody>
        </Card>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-6">
        <Card>
          <CardHeader title="Aprovação das propostas" />
          <CardBody className="space-y-3">
            {consultaPessoas.isError && <ErroConsulta compacto consulta={consultaPessoas} />}
            <p className="text-sm text-ink-soft">
              Quem aprova ou reprova a proposta escolhida. Pode ser o síndico, outra pessoa do condomínio ou a própria administradora.
            </p>
            {condominio ? (
              <Field label="Quem aprova" htmlFor="aprovador">
                <Select id="aprovador" value={v.aprovadorId ?? ""} onChange={(e) => set("aprovadorId", e.target.value || null)}>
                  <option value="">A própria administradora</option>
                  {podemAprovar.map(({ pessoa, perfil }) => (
                    <option key={pessoa.id} value={pessoa.id}>{pessoa.nome} ({PERFIL_LABEL[perfil].toLowerCase()})</option>
                  ))}
                </Select>
              </Field>
            ) : (
              <p className="rounded-control bg-brand-100 px-3.5 py-2.5 text-sm">
                Começa com a administradora aprovando. Depois de vincular as pessoas, escolha quem aprova.
              </p>
            )}
          </CardBody>
        </Card>

        <Alternar id="ativo" rotulo="Condomínio ativo" descricao="Inativo não aparece para abrir ordens de serviço. O histórico continua." valor={v.ativo} onChange={(x) => set("ativo", x)} />

        <div className="flex flex-col gap-2">
          <Button type="submit" size="lg" variant="accent" loading={salvar.isPending}>{condominio ? "Salvar alterações" : "Cadastrar condomínio"}</Button>
          <Link href="/admin/condominios" className="text-center text-sm text-ink-soft underline underline-offset-2">Cancelar</Link>
        </div>

        {condominio && (
          <Card>
            <CardHeader
              title={`Pessoas vinculadas (${vinculadas.length})`}
              action={<Link href={`/admin/pessoas/nova?condominio=${condominio.id}`} className="text-sm font-medium underline underline-offset-2">Vincular pessoa</Link>}
            />
            {vinculadas.length === 0 ? (
              <CardBody><p className="text-sm text-ink-soft">Ninguém vinculado ainda.</p></CardBody>
            ) : (
              <ul className="divide-y divide-line">
                {vinculadas.map(({ pessoa, perfil }) => (
                  <li key={pessoa.id + perfil}>
                    <Link href={`/admin/pessoas/${pessoa.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-brand-50 sm:px-5">
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{pessoa.nome}</span>
                        <span className="text-xs text-ink-soft">{PERFIL_LABEL[perfil]}{v.aprovadorId === pessoa.id && " · aprova as propostas"}</span>
                      </span>
                      {!pessoa.ativo && <Selo tom="inativo">Inativa</Selo>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
      </aside>
    </form>
  );
}
