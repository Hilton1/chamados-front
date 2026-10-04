// Perfil ativo: uma conta por pessoa, que alterna entre os perfis que tem (administradora, síndica no
// condomínio A, fiscal no B…). A escolha fica no navegador e vai para a API no cabeçalho `X-Perfil`,
// que define o escopo das listagens. A autorização de cada ação continua sendo da API.
import type { Me, MeApi, Perfil, PerfilCondominio } from "@/types";

export const PERFIL_ATIVO_KEY = "condocheck:perfil";

export function lerPerfilAtivo(): Perfil | null {
  try {
    return (localStorage.getItem(PERFIL_ATIVO_KEY) as Perfil | null) ?? null;
  } catch {
    return null;
  }
}

export function gravarPerfilAtivo(p: Perfil) {
  try {
    localStorage.setItem(PERFIL_ATIVO_KEY, p);
  } catch {
    // sem storage (aba anônima restrita): o perfil volta ao padrão no próximo carregamento
  }
}

const ORDEM_PERFIS: PerfilCondominio[] = ["SINDICO", "FISCAL", "ZELADOR"];

export function perfisDe(me: MeApi): Perfil[] {
  const out: Perfil[] = [];
  if (me.administradora) out.push("ADMIN");
  for (const p of ORDEM_PERFIS) if (me.vinculos.some((v) => v.perfil === p)) out.push(p);
  if (me.prestador) out.push("PRESTADOR");
  return out;
}

/** Resolve o perfil ativo (o preferido, se a pessoa ainda o tiver) e os condomínios em que ela atua com ele. */
export function resolverMe(me: MeApi, preferido: Perfil | null): Me {
  const perfisDisponiveis = perfisDe(me);
  const perfil = preferido && perfisDisponiveis.includes(preferido) ? preferido : perfisDisponiveis[0];
  const condominios =
    perfil === "ADMIN"
      ? (me.condominiosAdministrados ?? [])
      : me.vinculos.filter((v) => v.perfil === perfil).map((v) => v.condominio);
  return { ...me, perfil, perfisDisponiveis, condominios };
}
