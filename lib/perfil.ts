import type {
  Categoria,
  Chamado,
  Me,
  Perfil,
  StatusChamado,
} from "@/types";

export const PERFIL_LABEL: Record<Perfil, string> = {
  ADMIN: "Administradora",
  SINDICO: "Síndico",
  FISCAL: "Fiscal",
  ZELADOR: "Zelador",
  PRESTADOR: "Prestador de serviço",
};

/** Perfis que abrem chamados. Zelador só na categoria limpeza; TI só ADMIN. */
export const podeAbrirChamado = (p: Perfil) => p !== "PRESTADOR";

/** Quem pode anexar formulário para o prestador preencher (o zelador só abre chamado simples de limpeza). */
export const podeAnexarFormulario = (p: Perfil) => p === "ADMIN" || p === "SINDICO" || p === "FISCAL";

export function categoriasPermitidas(p: Perfil, todas: Categoria[]) {
  if (p === "ZELADOR") return todas.filter((c) => c.slug === "limpeza");
  if (p !== "ADMIN") return todas.filter((c) => !c.interna);
  return todas;
}

export const podeGerenciarPropostas = (p: Perfil) =>
  p === "ADMIN" || p === "SINDICO";

// ── Ações no detalhe do chamado (a API é quem realmente autoriza) ──
export function acoesChamado(me: Me, c: Chamado) {
  const adminOuSindico = me.perfil === "ADMIN" || me.perfil === "SINDICO";
  const s: StatusChamado = c.status;
  return {
    transferir: me.perfil === "ADMIN" && s === "ABERTO",
    aprovar: me.perfil === "SINDICO" && s === "AGUARDANDO_APROVACAO",
    reprovar: me.perfil === "SINDICO" && s === "AGUARDANDO_APROVACAO",
    whatsapp: adminOuSindico && s === "EM_EXECUCAO",
    concluir: adminOuSindico && s === "EM_EXECUCAO",
    cancelar: adminOuSindico && s !== "CONCLUIDO" && s !== "CANCELADO",
    avaliar: adminOuSindico && s === "CONCLUIDO" && !c.avaliacao,
    verPropostas: adminOuSindico,
  };
}

// ── Navegação por perfil ──
export interface NavItem {
  href: string;
  label: string;
  icon: "painel" | "chamados" | "prestadores" | "mural" | "propostas" | "cadastros";
  perfis: Perfil[];
}

export const NAV: NavItem[] = [
  { href: "/", label: "Painel", icon: "painel", perfis: ["ADMIN", "SINDICO", "FISCAL", "ZELADOR"] },
  { href: "/chamados", label: "Chamados", icon: "chamados", perfis: ["ADMIN", "SINDICO", "FISCAL", "ZELADOR"] },
  { href: "/mural", label: "Mural", icon: "mural", perfis: ["PRESTADOR"] },
  { href: "/propostas", label: "Propostas", icon: "propostas", perfis: ["PRESTADOR"] },
  { href: "/prestadores", label: "Prestadores", icon: "prestadores", perfis: ["ADMIN", "SINDICO"] },
  { href: "/admin/usuarios", label: "Cadastros", icon: "cadastros", perfis: ["ADMIN"] },
];

export const navPara = (p: Perfil) => NAV.filter((i) => i.perfis.includes(p));

/** Rota inicial de cada perfil. */
export const homePara = (p: Perfil) => (p === "PRESTADOR" ? "/mural" : "/");

/** Regras de acesso por prefixo de rota (além de NAV). */
const ROTAS_EXTRAS: { prefixo: string; perfis: Perfil[] }[] = [
  { prefixo: "/chamados", perfis: ["ADMIN", "SINDICO", "FISCAL", "ZELADOR"] },
  { prefixo: "/admin", perfis: ["ADMIN"] },
  { prefixo: "/mural", perfis: ["PRESTADOR"] },
  { prefixo: "/propostas", perfis: ["PRESTADOR"] },
  { prefixo: "/prestadores", perfis: ["ADMIN", "SINDICO"] },
];

export function rotaPermitida(pathname: string, p: Perfil) {
  const regra = ROTAS_EXTRAS.find((r) => pathname.startsWith(r.prefixo));
  if (regra) return regra.perfis.includes(p);
  if (pathname === "/") return p !== "PRESTADOR";
  return true;
}

/** Valor mostrado na lista: o contratado (se já aprovado) ou o menor recebido. */
export function valorDestaque(c: Chamado): { rotulo: string; valor: number } | undefined {
  const aceita = c.propostas.find((p) => p.status === "ACEITA");
  const contratado = c.valorContratado ?? aceita?.valor;
  if (contratado !== undefined && (c.status === "EM_EXECUCAO" || c.status === "CONCLUIDO"))
    return { rotulo: "Valor contratado", valor: contratado };
  const ativas = c.propostas.filter((p) => p.status !== "CANCELADA" && p.status !== "RECUSADA").map((p) => p.valor);
  const menor = c.menorValor ?? (ativas.length ? Math.min(...ativas) : undefined);
  return menor !== undefined ? { rotulo: "Menor valor", valor: menor } : undefined;
}
