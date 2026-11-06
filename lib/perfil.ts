// Regras de interface por perfil ativo. A API é quem realmente autoriza; aqui é só para mostrar
// as ações certas para cada pessoa.
import type { Categoria, Me, Ordem, Perfil, PerfilCondominio, StatusOrdem } from "@/types";

export const PERFIL_LABEL: Record<Perfil, string> = {
  ADMIN: "Administradora",
  SINDICO: "Síndico",
  FISCAL: "Fiscal",
  ZELADOR: "Zelador",
  PRESTADOR: "Prestador de serviço",
};

export const PERFIS_CONDOMINIO: PerfilCondominio[] = ["SINDICO", "FISCAL", "ZELADOR"];

/** "Síndico · Residencial X" (ou "Síndico em 2 condomínios"), para o seletor de perfil. */
export function descreverPerfil(me: Pick<Me, "vinculos" | "administradora">, p: Perfil) {
  if (p === "ADMIN") return "Administradora";
  if (p === "PRESTADOR") return "Prestador de serviço";
  const conds = me.vinculos.filter((v) => v.perfil === p).map((v) => v.condominio.nome);
  return `${PERFIL_LABEL[p]} · ${conds.length === 1 ? conds[0] : `${conds.length} condomínios`}`;
}

/** Perfis que abrem ordens de serviço. */
export const podeAbrirOrdem = (p: Perfil) => p !== "PRESTADOR";

/** Quem pode anexar formulário para o prestador preencher (o zelador só abre ordens de serviço simples). */
export const podeAnexarFormulario = (p: Perfil) => p === "ADMIN" || p === "SINDICO" || p === "FISCAL";

/** Tipo de serviço que o perfil pode escolher ao abrir uma ordem de serviço. */
export function podeAbrirCategoria(p: Perfil, c: Categoria) {
  if (!c.ativa) return false;
  if (p === "ADMIN") return true;
  if (c.interna) return false;
  if (p === "ZELADOR") return c.zeladorPodeAbrir;
  return true;
}

export const categoriasPermitidas = (p: Perfil, todas: Categoria[]) => todas.filter((c) => podeAbrirCategoria(p, c));

/** Quem aprova a ordem de serviço: a pessoa definida no condomínio ou, se não houver, qualquer pessoa da administradora. */
export const ehAprovador = (me: Me, o: Ordem) =>
  o.condominio.aprovador ? o.condominio.aprovador.id === me.id : me.perfil === "ADMIN";

/** Nome de quem aprova, para os textos ("Enviar para aprovação de Carlos Mendes"). */
export const nomeAprovador = (o: Ordem) => o.condominio.aprovador?.nome ?? "administradora";

// ── Ações no detalhe da ordem de serviço ──
export function acoesOrdem(me: Me, o: Ordem) {
  const s: StatusOrdem = o.status;
  const aprovador = ehAprovador(me, o);
  const administradoraAprova = !o.condominio.aprovador;
  // Gestor da ordem de serviço: administradora, síndico do condomínio ou quem aprova ali.
  const gestor = me.perfil === "ADMIN" || me.perfil === "SINDICO" || aprovador;
  const notaPendente = o.exigeNotaFiscal && o.notasFiscais.length === 0;
  return {
    /** Administradora escolhe a proposta e transfere para quem aprova (se não for ela mesma). */
    transferir: me.perfil === "ADMIN" && s === "ABERTO" && !administradoraAprova,
    aprovar:
      aprovador &&
      (s === "AGUARDANDO_APROVACAO" || (s === "ABERTO" && administradoraAprova && o.propostas.some((p) => p.status === "ENVIADA"))),
    reprovar: aprovador && s === "AGUARDANDO_APROVACAO",
    whatsapp: gestor && s === "EM_EXECUCAO",
    concluir: gestor && s === "EM_EXECUCAO",
    /** Concluir depende da NF do prestador quando a ordem de serviço exige. */
    notaPendente,
    cancelar: gestor && s !== "CONCLUIDO" && s !== "CANCELADO",
    avaliar: gestor && s === "CONCLUIDO" && !o.avaliacao,
    verPropostas: gestor,
  };
}

// ── Navegação por perfil ──
export interface NavItem {
  href: string;
  label: string;
  curto?: string; // na barra inferior do celular
  icon: "painel" | "ordens" | "prestadores" | "mural" | "propostas" | "cadastros" | "conta";
  perfis: Perfil[];
}

const INTERNOS: Perfil[] = ["ADMIN", "SINDICO", "FISCAL", "ZELADOR"];

export const NAV: NavItem[] = [
  { href: "/", label: "Painel", icon: "painel", perfis: INTERNOS },
  { href: "/ordens", label: "Ordens de serviço", curto: "Ordens", icon: "ordens", perfis: INTERNOS },
  { href: "/mural", label: "Mural", icon: "mural", perfis: ["PRESTADOR"] },
  { href: "/propostas", label: "Propostas", icon: "propostas", perfis: ["PRESTADOR"] },
  { href: "/meu-cadastro", label: "Meu cadastro", curto: "Cadastro", icon: "conta", perfis: ["PRESTADOR"] },
  { href: "/prestadores", label: "Prestadores", icon: "prestadores", perfis: ["ADMIN", "SINDICO"] },
  { href: "/admin", label: "Cadastros", icon: "cadastros", perfis: ["ADMIN"] },
];

export const navPara = (p: Perfil) => NAV.filter((i) => i.perfis.includes(p));

/** Rota inicial de cada perfil. */
export const homePara = (p: Perfil) => (p === "PRESTADOR" ? "/mural" : "/");

/** Regras de acesso por prefixo de rota (o mais específico primeiro). */
const ROTAS: { prefixo: string; perfis: Perfil[] }[] = [
  { prefixo: "/prestadores/novo", perfis: ["ADMIN"] },
  { prefixo: "/prestadores", perfis: ["ADMIN", "SINDICO"] },
  { prefixo: "/ordens", perfis: INTERNOS },
  { prefixo: "/admin", perfis: ["ADMIN"] },
  { prefixo: "/mural", perfis: ["PRESTADOR"] },
  { prefixo: "/propostas", perfis: ["PRESTADOR"] },
  { prefixo: "/meu-cadastro", perfis: ["PRESTADOR"] },
];

export function rotaPermitida(pathname: string, p: Perfil) {
  const regra = ROTAS.find((r) => pathname.startsWith(r.prefixo));
  if (regra) return regra.perfis.includes(p);
  if (/^\/prestadores\/[^/]+\/editar/.test(pathname)) return p === "ADMIN";
  if (pathname === "/") return p !== "PRESTADOR";
  return true;
}

/** Valor mostrado na lista: o contratado (se já aprovado) ou o menor recebido. */
export function valorDestaque(o: Ordem): { rotulo: string; valor: number } | undefined {
  const aceita = o.propostas.find((p) => p.status === "ACEITA");
  const contratado = o.valorContratado ?? aceita?.valor;
  if (contratado !== undefined && (o.status === "EM_EXECUCAO" || o.status === "CONCLUIDO"))
    return { rotulo: "Valor contratado", valor: contratado };
  const ativas = o.propostas.filter((p) => p.status !== "CANCELADA" && p.status !== "RECUSADA").map((p) => p.valor);
  const menor = o.menorValor ?? (ativas.length ? Math.min(...ativas) : undefined);
  return menor !== undefined ? { rotulo: "Menor valor", valor: menor } : undefined;
}

/** "Elétrica · Infraestrutura" */
export const nomesCategorias = (o: Pick<Ordem, "categorias">) => o.categorias.map((c) => c.nome).join(" · ");
