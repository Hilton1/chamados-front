// Dados em memória para desenvolver as telas sem a API. Reiniciam ao recarregar.
import type {
  Anexo,
  Categoria,
  Chamado,
  Condominio,
  Evento,
  PrestadorResumo,
  HistoricoPrestador,
  Me,
  Perfil,
  Proposta,
  TipoEvento,
} from "@/types";

const h = (horas: number) =>
  new Date(Date.now() + horas * 3_600_000).toISOString();

export const categorias: Categoria[] = [
  { id: "cat-eletrica", slug: "eletrica", nome: "Elétrica", interna: false },
  { id: "cat-hidraulica", slug: "hidraulica", nome: "Hidráulica", interna: false },
  { id: "cat-limpeza", slug: "limpeza", nome: "Limpeza", interna: false },
  { id: "cat-infra", slug: "infraestrutura", nome: "Infraestrutura", interna: false },
  { id: "cat-ti", slug: "ti", nome: "TI (uso interno)", interna: true },
];
const cat = (slug: string) => categorias.find((c) => c.slug === slug)!;

export const condominios: Condominio[] = [
  { id: "cond-1", nome: "Residencial Jardim das Palmeiras", endereco: "Rua Jangadeiros Alagoanos, 1200", bairro: "Ponta Verde", cidade: "Maceió", latitude: -9.6658, longitude: -35.7003 },
  { id: "cond-2", nome: "Edifício Solar do Farol", endereco: "Av. Fernandes Lima, 850", bairro: "Farol", cidade: "Maceió", latitude: -9.6498, longitude: -35.7343 },
];

export const usuariosMock: Record<Perfil, Me> = {
  ADMIN: { id: "u-admin", nome: "Yasmin Almeida", email: "yasmin@adm.com", perfil: "ADMIN", condominios },
  SINDICO: { id: "u-sindico", nome: "Carlos Mendes", email: "carlos@palmeiras.com", perfil: "SINDICO", condominios: [condominios[0]] },
  FISCAL: { id: "u-fiscal", nome: "Marta Lima", email: "marta@adm.com", perfil: "FISCAL", condominios },
  ZELADOR: { id: "u-zelador", nome: "Seu Antônio", email: "antonio@palmeiras.com", perfil: "ZELADOR", condominios: [condominios[0]] },
  PRESTADOR: {
    id: "u-forn",
    nome: "Raimundo Silva",
    email: "contato@eletrosilva.com",
    perfil: "PRESTADOR",
    condominios: [],
    prestador: { id: "f-1", status: "APROVADO", categoriaIds: ["cat-eletrica", "cat-infra"] },
  },
};

export const prestadores: Record<string, PrestadorResumo & { telefone: string }> = {
  "f-1": { id: "f-1", razaoSocial: "Eletro Silva Instalações", mediaAvaliacao: 4.7, totalAvaliacoes: 23, totalServicos: 24, emiteNotaFiscal: true, telefone: "5582999990001" },
  "f-2": { id: "f-2", razaoSocial: "Volt Serviços Elétricos", mediaAvaliacao: 4.2, totalAvaliacoes: 11, totalServicos: 12, emiteNotaFiscal: true, telefone: "5582999990002" },
  "f-3": { id: "f-3", razaoSocial: "Hidro Master", mediaAvaliacao: 4.9, totalAvaliacoes: 40, totalServicos: 43, emiteNotaFiscal: true, telefone: "5582999990003" },
  "f-4": { id: "f-4", razaoSocial: "Encanamentos Rápidos", mediaAvaliacao: 3.8, totalAvaliacoes: 0, totalServicos: 0, emiteNotaFiscal: true, telefone: "5582999990004" },
  "f-5": { id: "f-5", razaoSocial: "Limpa Tudo Serviços", mediaAvaliacao: 4.5, totalAvaliacoes: 17, totalServicos: 18, emiteNotaFiscal: true, telefone: "5582999990005" },
};

export const historicos: Record<string, HistoricoPrestador> = {
  "f-1": { media: 4.7, totalServicos: 24, porCategoria: [{ categoria: "Elétrica", total: 19 }, { categoria: "Infraestrutura", total: 5 }], prazoCumprido: { cumpridos: 22, total: 24 }, ultimoServicoEm: "2026-08-20T12:00:00Z" },
  "f-2": { media: 4.2, totalServicos: 12, porCategoria: [{ categoria: "Elétrica", total: 12 }], prazoCumprido: { cumpridos: 10, total: 12 }, ultimoServicoEm: "2026-07-30T12:00:00Z" },
  "f-3": { media: 4.9, totalServicos: 43, porCategoria: [{ categoria: "Hidráulica", total: 43 }], prazoCumprido: { cumpridos: 42, total: 43 }, ultimoServicoEm: "2026-09-10T12:00:00Z" },
  "f-4": { media: 0, totalServicos: 0, porCategoria: [], prazoCumprido: { cumpridos: 0, total: 0 } },
  "f-5": { media: 4.5, totalServicos: 18, porCategoria: [{ categoria: "Limpeza", total: 18 }], prazoCumprido: { cumpridos: 16, total: 18 }, ultimoServicoEm: "2026-09-02T12:00:00Z" },
};

let seq = 1000;
const prop = (
  chamadoId: string,
  fid: string,
  valor: number,
  disp: number,
  tempo: number,
  status: Proposta["status"] = "ENVIADA",
  obs?: string,
): Proposta => ({
  id: `p-${++seq}`,
  chamadoId,
  prestador: prestadores[fid],
  valor,
  disponivelEm: h(disp),
  tempoExecucaoHoras: tempo,
  observacao: obs,
  status,
  arquivos: [],
  createdAt: h(-3),
});

export const evento = (
  tipo: TipoEvento,
  texto: string,
  horasAtras: number,
  marco = false,
): Evento => ({ id: `e-${++seq}`, tipo, texto, em: h(-horasAtras), marco });

const anexo = (nome: string, mime: string, kb: number, por: string, horasAtras: number, tipo: Anexo["tipo"] = "COMPROVACAO"): Anexo => ({
  id: `a-${++seq}`,
  nome,
  mime,
  tamanhoBytes: kb * 1024,
  tipo,
  enviadoPor: por,
  createdAt: h(-horasAtras),
});

type Semente = Pick<Chamado, "titulo" | "descricao" | "local" | "categoria" | "urgencia" | "status" | "prazoPropostasAte"> & {
  condominio?: Condominio;
  criadoPor?: Chamado["criadoPor"];
  createdHorasAtras: number;
  propostas?: (id: string) => Proposta[];
  fotos?: number;
  formularios?: Anexo[];
  comprovacoes?: Anexo[];
  avaliacao?: Chamado["avaliacao"];
};

/** Monta a linha do tempo coerente com o estado do chamado. */
function historico(c: Chamado, horasAtras: number): Evento[] {
  const ev: Evento[] = [evento("ABERTO", `Aberto por ${c.criadoPor.nome}`, horasAtras, true)];
  const props = c.propostas;
  if (props.length > 0)
    ev.push(evento("PROPOSTA_RECEBIDA", `Primeira proposta: ${props[0].prestador.razaoSocial}`, Math.max(horasAtras - 1, 0.2)));
  if (props.length >= 3)
    ev.push(evento("PROPOSTA_RECEBIDA", "Terceira proposta recebida — mínimo atingido", Math.max(horasAtras - 3, 0.2), true));
  const transferida = props.find((p) => ["TRANSFERIDA", "ACEITA"].includes(p.status));
  if (transferida)
    ev.push(evento("TRANSFERIDA", `Administradora transferiu ao síndico a proposta de ${transferida.prestador.razaoSocial}`, Math.max(horasAtras - 5, 0.2)));
  if (c.status === "EM_EXECUCAO" || c.status === "CONCLUIDO")
    ev.push(evento("APROVADA", `Síndico aprovou ${transferida?.prestador.razaoSocial ?? "a proposta"}`, Math.max(horasAtras - 8, 0.2), true));
  c.comprovacoes.forEach((a) => ev.push(evento("COMPROVACAO_ENVIADA", `${a.enviadoPor} enviou "${a.nome}"`, Math.max(horasAtras - 20, 0.2))));
  if (c.status === "CONCLUIDO") ev.push(evento("CONCLUIDO", "Serviço concluído", Math.max(horasAtras - 30, 0.1), true));
  if (c.status === "CANCELADO") ev.push(evento("CANCELADO", "Chamado cancelado", Math.max(horasAtras - 4, 0.1), true));
  return ev;
}

function chamado(n: number, p: Semente): Chamado {
  const id = `ch-${n}`;
  const propostas = p.propostas?.(id) ?? [];
  const base: Chamado = {
    id,
    numero: 100 + n,
    condominio: p.condominio ?? condominios[0],
    categoria: p.categoria,
    criadoPor: p.criadoPor ?? { id: "u-admin", nome: "Yasmin Almeida", perfil: "ADMIN" },
    titulo: p.titulo,
    descricao: p.descricao,
    local: p.local,
    urgencia: p.urgencia,
    status: p.status,
    prazoPropostasAte: p.prazoPropostasAte,
    createdAt: h(-p.createdHorasAtras),
    fotos: Array.from({ length: p.fotos ?? 0 }, (_, i) => `mock-foto-${n}-${i}`),
    formularios: p.formularios ?? [],
    comprovacoes: p.comprovacoes ?? [],
    eventos: [],
    totalPropostas: propostas.length,
    propostas,
    avaliacao: p.avaliacao,
  };
  base.eventos = historico(base, p.createdHorasAtras);
  return base;
}

export const chamados: Chamado[] = [
  chamado(1, {
    titulo: "Cano estourado na garagem, vazando muita água",
    descricao: "Cano principal da garagem (subsolo 1) estourou e está vazando direto. O registro geral não pode ser fechado sem deixar todos os moradores sem água.",
    local: "Garagem — subsolo 1",
    categoria: cat("hidraulica"),
    urgencia: "URGENTE",
    status: "ABERTO",
    prazoPropostasAte: h(1.5),
    createdHorasAtras: 0.5,
    fotos: 2,
    propostas: (id) => [prop(id, "f-3", 1850, 1, 4, "ENVIADA", "Equipe disponível em 1 h, já com material."), prop(id, "f-4", 1400, 3, 6)],
  }),
  chamado(2, {
    titulo: "Quadro de disjuntores desarmando na torre B",
    descricao: "Disjuntor geral da torre B desarma sozinho várias vezes ao dia. Cheiro leve de queimado no quadro.",
    local: "Torre B — hall térreo",
    categoria: cat("eletrica"),
    urgencia: "URGENTE",
    status: "AGUARDANDO_APROVACAO",
    prazoPropostasAte: h(-20),
    createdHorasAtras: 26,
    fotos: 1,
    propostas: (id) => [
      prop(id, "f-1", 2300, 2, 5, "TRANSFERIDA", "Inclui troca do disjuntor e laudo."),
      prop(id, "f-2", 2100, 12, 8),
      prop(id, "f-3", 2800, 4, 4),
    ],
  }),
  chamado(3, {
    titulo: "Lâmpadas queimadas no corredor do 5º andar",
    descricao: "Três lâmpadas do corredor do 5º andar queimadas. Não é urgente, pode ser trocado em até 48 h.",
    local: "5º andar — corredor",
    categoria: cat("eletrica"),
    urgencia: "NORMAL",
    status: "ABERTO",
    prazoPropostasAte: h(30),
    createdHorasAtras: 18,
    criadoPor: { id: "u-fiscal", nome: "Marta Lima", perfil: "FISCAL" },
    propostas: (id) => [prop(id, "f-1", 180, 24, 1), prop(id, "f-2", 150, 36, 1)],
  }),
  chamado(4, {
    titulo: "Pintura do muro frontal descascando",
    descricao: "Infiltração e descascamento em cerca de 12 m do muro frontal. Precisa de tratamento e pintura.",
    local: "Fachada — muro frontal",
    categoria: cat("infraestrutura"),
    urgencia: "NORMAL",
    status: "ABERTO",
    prazoPropostasAte: h(40),
    createdHorasAtras: 8,
    fotos: 3,
    formularios: [anexo("vistoria-muro-frontal.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", 38, "Yasmin Almeida", 8, "FORMULARIO")],
  }),
  chamado(5, {
    titulo: "Troca do quadro de luz do salão de festas",
    descricao: "Quadro do salão de festas com disjuntores antigos. Substituição completa, com identificação dos circuitos.",
    local: "Salão de festas",
    categoria: cat("eletrica"),
    urgencia: "NORMAL",
    status: "EM_EXECUCAO",
    prazoPropostasAte: h(-60),
    createdHorasAtras: 96,
    criadoPor: { id: "u-sindico", nome: "Carlos Mendes", perfil: "SINDICO" },
    comprovacoes: [anexo("quadro-antes-depois.jpg", "image/jpeg", 812, "Eletro Silva Instalações", 6)],
    propostas: (id) => [prop(id, "f-1", 1650, -12, 8, "ACEITA"), prop(id, "f-2", 1720, 6, 8, "RECUSADA"), prop(id, "f-4", 1900, 24, 10, "RECUSADA")],
  }),
  chamado(6, {
    titulo: "Troca do motor do portão da garagem",
    descricao: "Motor do portão automático parou de funcionar.",
    local: "Portaria — portão da garagem",
    categoria: cat("eletrica"),
    urgencia: "NORMAL",
    status: "CONCLUIDO",
    prazoPropostasAte: h(-200),
    createdHorasAtras: 240,
    condominio: condominios[1],
    comprovacoes: [
      anexo("motor-instalado.jpg", "image/jpeg", 640, "Eletro Silva Instalações", 180),
      anexo("nota-fiscal-1873.pdf", "application/pdf", 210, "Eletro Silva Instalações", 178),
    ],
    propostas: (id) => [prop(id, "f-1", 1900, -180, 6, "ACEITA"), prop(id, "f-2", 2050, -170, 8, "RECUSADA"), prop(id, "f-3", 2400, -160, 5, "RECUSADA")],
  }),
  chamado(7, {
    titulo: "Vazamento na cobertura",
    descricao: "Infiltração em dois pontos da laje da cobertura.",
    local: "Cobertura",
    categoria: cat("infraestrutura"),
    urgencia: "NORMAL",
    status: "CANCELADO",
    prazoPropostasAte: h(-100),
    createdHorasAtras: 150,
    condominio: condominios[1],
  }),
  chamado(8, {
    titulo: "Limpeza pós-obra do salão de festas",
    descricao: "Limpeza pesada do salão de festas após a reforma do piso.",
    local: "Salão de festas",
    categoria: cat("limpeza"),
    urgencia: "NORMAL",
    status: "ABERTO",
    prazoPropostasAte: h(20),
    createdHorasAtras: 4,
    criadoPor: { id: "u-zelador", nome: "Seu Antônio", perfil: "ZELADOR" },
    propostas: (id) => [prop(id, "f-5", 650, 10, 8), prop(id, "f-2", 720, 6, 8), prop(id, "f-4", 900, 24, 10)],
  }),
];
