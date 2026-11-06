// Dados em memória para desenvolver as telas sem a API. Reiniciam ao recarregar.
// Os cadastros (tipos de serviço, condomínios, pessoas, prestadores) são mutáveis: as telas da
// administradora gravam aqui pelo lib/services.ts.
import type {
  Anexo,
  Categoria,
  Condominio,
  Evento,
  HistoricoPrestador,
  Ordem,
  Pessoa,
  Prestador,
  PrestadorResumo,
  Proposta,
  TipoEvento,
} from "@/types";

const h = (horas: number) =>
  new Date(Date.now() + horas * 3_600_000).toISOString();

// ── Tipos de serviço ──
const tipo = (id: string, slug: string, nome: string, extra: Partial<Categoria> = {}): Categoria => ({
  id,
  slug,
  nome,
  interna: false,
  zeladorPodeAbrir: false,
  ativa: true,
  ...extra,
});

export const categorias: Categoria[] = [
  tipo("cat-eletrica", "eletrica", "Elétrica"),
  tipo("cat-hidraulica", "hidraulica", "Hidráulica"),
  tipo("cat-limpeza", "limpeza", "Limpeza", { zeladorPodeAbrir: true }),
  tipo("cat-infra", "infraestrutura", "Infraestrutura"),
  tipo("cat-piscina", "piscina", "Piscina"),
  tipo("cat-jardim", "jardinagem", "Jardinagem", { zeladorPodeAbrir: true }),
  tipo("cat-ti", "ti", "TI (uso interno)", { interna: true }),
  tipo("cat-dedetizacao", "dedetizacao", "Dedetização", { ativa: false }),
];
const cat = (slug: string) => categorias.find((c) => c.slug === slug)!;

// ── Pessoas (lado do condomínio e equipe da administradora) ──
export const pessoas: Pessoa[] = [
  { id: "u-admin", nome: "Yasmin Almeida", email: "yasmin@adm.com", telefone: "5582999000001", administradora: true, vinculos: [], ativo: true, contaCriada: true },
  { id: "u-sindico", nome: "Carlos Mendes", email: "carlos@palmeiras.com", telefone: "5582999000002", administradora: false, vinculos: [{ condominioId: "cond-1", perfil: "SINDICO" }], ativo: true, contaCriada: true },
  // Mesma pessoa com dois perfis: fiscal no Palmeiras e síndica no Solar do Farol.
  { id: "u-fiscal", nome: "Marta Lima", email: "marta@adm.com", telefone: "5582999000003", administradora: false, vinculos: [{ condominioId: "cond-1", perfil: "FISCAL" }, { condominioId: "cond-2", perfil: "SINDICO" }], ativo: true, contaCriada: true },
  { id: "u-zelador", nome: "Antônio Ferreira", email: "antonio@palmeiras.com", telefone: "5582999000004", administradora: false, vinculos: [{ condominioId: "cond-1", perfil: "ZELADOR" }], ativo: true, contaCriada: true },
  { id: "u-zelador2", nome: "João Batista", email: "joao@solardofarol.com", telefone: "5582999000005", administradora: false, vinculos: [{ condominioId: "cond-2", perfil: "ZELADOR" }], ativo: true, contaCriada: false },
  { id: "u-ex", nome: "Rita Souza", email: "rita@palmeiras.com", administradora: false, vinculos: [{ condominioId: "cond-1", perfil: "SINDICO" }], ativo: false, contaCriada: true },
];
const pessoa = (id: string) => pessoas.find((p) => p.id === id)!;

// ── Condomínios ──
export const condominios: Condominio[] = [
  { id: "cond-1", nome: "Residencial Jardim das Palmeiras", cnpj: "12345678000190", endereco: "Rua Jangadeiros Alagoanos, 1200", bairro: "Ponta Verde", cidade: "Maceió", uf: "AL", latitude: -9.6658, longitude: -35.7003, ativo: true, aprovador: { id: "u-sindico", nome: "Carlos Mendes" } },
  // Síndica sem tempo para o sistema: a própria administradora aprova.
  { id: "cond-2", nome: "Edifício Solar do Farol", cnpj: "98765432000110", endereco: "Av. Fernandes Lima, 850", bairro: "Farol", cidade: "Maceió", uf: "AL", latitude: -9.6498, longitude: -35.7343, ativo: true, aprovador: null },
  { id: "cond-3", nome: "Condomínio Vila Atlântica", endereco: "Rua Desportista Humberto Guimarães, 300", bairro: "Pajuçara", cidade: "Maceió", uf: "AL", ativo: false, aprovador: null },
];
export const condominio = (id: string) => condominios.find((c) => c.id === id)!;

// ── Prestadores ──
const prestador = (p: Omit<Prestador, "createdAt" | "contaCriada" | "origem"> & Partial<Prestador>): Prestador => ({
  createdAt: h(-24 * 90),
  contaCriada: true,
  origem: "AUTOCADASTRO",
  ...p,
});

export const prestadoresCadastro: Prestador[] = [
  prestador({ id: "f-1", razaoSocial: "Eletro Silva Instalações", documento: "11222333000144", nomeContato: "Raimundo Silva", email: "contato@eletrosilva.com", telefoneWhatsapp: "5582999990001", emiteNotaFiscal: true, areaAtuacao: "Maceió e região metropolitana", categoriaIds: ["cat-eletrica", "cat-infra"], status: "APROVADO", ativo: true, mediaAvaliacao: 4.7, totalAvaliacoes: 23, totalServicos: 24 }),
  prestador({ id: "f-2", razaoSocial: "Volt Serviços Elétricos", documento: "22333444000155", nomeContato: "Paulo Volt", email: "paulo@volt.com", telefoneWhatsapp: "5582999990002", emiteNotaFiscal: true, areaAtuacao: "Maceió", categoriaIds: ["cat-eletrica", "cat-limpeza"], status: "APROVADO", ativo: true, mediaAvaliacao: 4.2, totalAvaliacoes: 11, totalServicos: 12, origem: "ADMINISTRADORA" }),
  prestador({ id: "f-3", razaoSocial: "Hidro Master", documento: "33444555000166", nomeContato: "Fernanda Lopes", email: "fernanda@hidromaster.com", telefoneWhatsapp: "5582999990003", emiteNotaFiscal: true, areaAtuacao: "Maceió", categoriaIds: ["cat-hidraulica", "cat-piscina", "cat-eletrica"], status: "APROVADO", ativo: true, mediaAvaliacao: 4.9, totalAvaliacoes: 40, totalServicos: 43 }),
  prestador({ id: "f-4", razaoSocial: "Encanamentos Rápidos", documento: "12345678901", nomeContato: "Jorge Rapidão", email: "jorge@encanamentos.com", telefoneWhatsapp: "5582999990004", emiteNotaFiscal: true, areaAtuacao: "Maceió", categoriaIds: ["cat-hidraulica", "cat-infra", "cat-limpeza"], status: "APROVADO", ativo: true, mediaAvaliacao: 0, totalAvaliacoes: 0, totalServicos: 0, createdAt: h(-24 * 5) }),
  prestador({ id: "f-5", razaoSocial: "Limpa Tudo Serviços", documento: "44555666000177", nomeContato: "Sônia Prado", email: "sonia@limpatudo.com", telefoneWhatsapp: "5582999990005", emiteNotaFiscal: true, areaAtuacao: "Maceió", categoriaIds: ["cat-limpeza", "cat-jardim"], status: "APROVADO", ativo: true, mediaAvaliacao: 4.5, totalAvaliacoes: 17, totalServicos: 18, origem: "ADMINISTRADORA" }),
  prestador({ id: "f-6", razaoSocial: "Piscinas Azul Ltda", documento: "55666777000188", nomeContato: "Bruno Azevedo", email: "bruno@piscinasazul.com", telefoneWhatsapp: "5582999990006", emiteNotaFiscal: true, areaAtuacao: "Maceió e Marechal Deodoro", categoriaIds: ["cat-piscina"], status: "PENDENTE", ativo: true, mediaAvaliacao: 0, totalAvaliacoes: 0, totalServicos: 0, createdAt: h(-20) }),
  prestador({ id: "f-7", razaoSocial: "Jardins & Cia", documento: "98765432100", nomeContato: "Lúcia Flor", email: "lucia@jardins.com", telefoneWhatsapp: "5582999990007", emiteNotaFiscal: false, areaAtuacao: "Maceió", categoriaIds: ["cat-jardim"], status: "APROVADO", ativo: false, motivoInativacao: "Deixou de emitir nota fiscal.", mediaAvaliacao: 3.1, totalAvaliacoes: 6, totalServicos: 6 }),
];
export const prestadorCadastro = (id: string) => prestadoresCadastro.find((p) => p.id === id)!;

export const resumoPrestador = (id: string): PrestadorResumo => {
  const p = prestadorCadastro(id);
  return { id: p.id, razaoSocial: p.razaoSocial, mediaAvaliacao: p.mediaAvaliacao, totalAvaliacoes: p.totalAvaliacoes, totalServicos: p.totalServicos, emiteNotaFiscal: p.emiteNotaFiscal };
};

/** Pessoas do modo mock que podem ser escolhidas no menu do usuário (cada uma é uma conta). */
export const contasMock = [
  { id: "u-admin", rotulo: "Yasmin · administradora" },
  { id: "u-sindico", rotulo: "Carlos · síndico" },
  { id: "u-fiscal", rotulo: "Marta · fiscal e síndica" },
  { id: "u-zelador", rotulo: "Antônio · zelador" },
  { id: "u-forn", rotulo: "Raimundo · prestador" },
];
/** Conta do prestador f-1 (Eletro Silva). */
export const contaPrestador = { id: "u-forn", nome: "Raimundo Silva", email: "contato@eletrosilva.com", prestadorId: "f-1" };

export const historicos: Record<string, HistoricoPrestador> = {
  "f-1": { media: 4.7, totalServicos: 24, porCategoria: [{ categoria: "Elétrica", total: 19 }, { categoria: "Infraestrutura", total: 5 }], prazoCumprido: { cumpridos: 22, total: 24 }, ultimoServicoEm: "2026-08-20T12:00:00Z" },
  "f-2": { media: 4.2, totalServicos: 12, porCategoria: [{ categoria: "Elétrica", total: 12 }], prazoCumprido: { cumpridos: 10, total: 12 }, ultimoServicoEm: "2026-07-30T12:00:00Z" },
  "f-3": { media: 4.9, totalServicos: 43, porCategoria: [{ categoria: "Hidráulica", total: 38 }, { categoria: "Piscina", total: 5 }], prazoCumprido: { cumpridos: 42, total: 43 }, ultimoServicoEm: "2026-09-10T12:00:00Z" },
  "f-4": { media: 0, totalServicos: 0, porCategoria: [], prazoCumprido: { cumpridos: 0, total: 0 } },
  "f-5": { media: 4.5, totalServicos: 18, porCategoria: [{ categoria: "Limpeza", total: 18 }], prazoCumprido: { cumpridos: 16, total: 18 }, ultimoServicoEm: "2026-09-02T12:00:00Z" },
  "f-6": { media: 0, totalServicos: 0, porCategoria: [], prazoCumprido: { cumpridos: 0, total: 0 } },
  "f-7": { media: 3.1, totalServicos: 6, porCategoria: [{ categoria: "Jardinagem", total: 6 }], prazoCumprido: { cumpridos: 4, total: 6 }, ultimoServicoEm: "2026-06-12T12:00:00Z" },
};

let seq = 1000;
export const novoId = (prefixo: string) => `${prefixo}-${++seq}`;

const prop = (
  ordemId: string,
  fid: string,
  valor: number,
  disp: number,
  tempo: number,
  status: Proposta["status"] = "ENVIADA",
  obs?: string,
  extra: Partial<Pick<Proposta, "motivoRecusa" | "arquivos">> = {},
): Proposta => ({
  id: `p-${++seq}`,
  ordemId,
  prestador: resumoPrestador(fid),
  valor,
  disponivelEm: h(disp),
  tempoExecucaoHoras: tempo,
  observacao: obs,
  status,
  arquivos: [],
  createdAt: h(-3),
  ...extra,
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

type Semente = Pick<Ordem, "titulo" | "descricao" | "local" | "categorias" | "urgencia" | "status" | "prazoPropostasAte"> & {
  condominio?: Condominio;
  criadoPor?: string; // id da pessoa
  createdHorasAtras: number;
  propostas?: (id: string) => Proposta[];
  fotos?: number;
  formularios?: Anexo[];
  exigeNotaFiscal?: boolean;
  notasFiscais?: Anexo[];
  comprovantesPagamento?: Anexo[];
  comprovacoes?: Anexo[];
  avaliacao?: Ordem["avaliacao"];
};

const nomeAprovador = (c: Ordem) => c.condominio.aprovador?.nome ?? "a administradora";

/** Monta a linha do tempo coerente com o estado da ordem de serviço. */
function historico(c: Ordem, horasAtras: number): Evento[] {
  const ev: Evento[] = [evento("ABERTO", `Aberta por ${c.criadoPor.nome}`, horasAtras, true)];
  const props = c.propostas;
  if (props.length > 0)
    ev.push(evento("PROPOSTA_RECEBIDA", `Primeira proposta: ${props[0].prestador.razaoSocial}`, Math.max(horasAtras - 1, 0.2)));
  if (props.length >= 3)
    ev.push(evento("PROPOSTA_RECEBIDA", "Terceira proposta recebida — mínimo atingido", Math.max(horasAtras - 3, 0.2), true));
  // Proposta reprovada pelo aprovador: foi transferida antes e voltou.
  props
    .filter((p) => p.motivoRecusa)
    .forEach((p) => {
      ev.push(evento("TRANSFERIDA", `Administradora transferiu para aprovação de ${nomeAprovador(c)} a proposta de ${p.prestador.razaoSocial}`, Math.max(horasAtras - 4, 0.3)));
      ev.push(evento("REPROVADA", `${nomeAprovador(c)} reprovou a proposta de ${p.prestador.razaoSocial}: “${p.motivoRecusa}”`, Math.max(horasAtras - 4.5, 0.25), true));
    });
  props
    .filter((p) => p.status === "CANCELADA")
    .forEach((p) => ev.push(evento("PROPOSTA_RECEBIDA", `${p.prestador.razaoSocial} cancelou a proposta`, Math.max(horasAtras - 2, 0.2))));
  const escolhida = props.find((p) => ["TRANSFERIDA", "ACEITA"].includes(p.status));
  if (escolhida && c.condominio.aprovador)
    ev.push(evento("TRANSFERIDA", `Administradora transferiu para aprovação de ${nomeAprovador(c)} a proposta de ${escolhida.prestador.razaoSocial}`, Math.max(horasAtras - 5, 0.2)));
  if (c.status === "EM_EXECUCAO" || c.status === "CONCLUIDO")
    ev.push(evento("APROVADA", `${c.condominio.aprovador?.nome ?? "Administradora"} aprovou ${escolhida?.prestador.razaoSocial ?? "a proposta"}`, Math.max(horasAtras - 8, 0.2), true));
  c.comprovacoes.forEach((a) => ev.push(evento("COMPROVACAO_ENVIADA", `${a.enviadoPor} enviou "${a.nome}"`, Math.max(horasAtras - 20, 0.2))));
  c.notasFiscais.forEach((a) => ev.push(evento("NOTA_FISCAL_ENVIADA", `${a.enviadoPor} anexou a nota fiscal "${a.nome}"`, Math.max(horasAtras - 22, 0.2))));
  if (c.status === "CONCLUIDO") ev.push(evento("CONCLUIDO", "Serviço concluído, com comprovante de pagamento", Math.max(horasAtras - 30, 0.1), true));
  if (c.avaliacao) ev.push(evento("AVALIADO", `Prestador avaliado com nota ${c.avaliacao.nota}`, Math.max(horasAtras - 32, 0.05)));
  if (c.status === "CANCELADO") ev.push(evento("CANCELADO", "Ordem de serviço cancelada", Math.max(horasAtras - 4, 0.1), true));
  return ev;
}

function ordem(n: number, p: Semente): Ordem {
  const id = `os-${n}`;
  const propostas = p.propostas?.(id) ?? [];
  const autor = pessoa(p.criadoPor ?? "u-admin");
  const perfilAutor = autor.administradora ? "ADMIN" : (autor.vinculos.find((v) => v.condominioId === (p.condominio ?? condominios[0]).id)?.perfil ?? "SINDICO");
  const base: Ordem = {
    id,
    numero: 100 + n,
    condominio: p.condominio ?? condominios[0],
    categorias: p.categorias,
    criadoPor: { id: autor.id, nome: autor.nome, perfil: perfilAutor },
    titulo: p.titulo,
    descricao: p.descricao,
    local: p.local,
    urgencia: p.urgencia,
    status: p.status,
    prazoPropostasAte: p.prazoPropostasAte,
    createdAt: h(-p.createdHorasAtras),
    fotos: Array.from({ length: p.fotos ?? 0 }, (_, i) => `mock-foto-${n}-${i}`),
    formularios: p.formularios ?? [],
    exigeNotaFiscal: p.exigeNotaFiscal ?? false,
    notasFiscais: p.notasFiscais ?? [],
    comprovantesPagamento: p.comprovantesPagamento ?? [],
    comprovacoes: p.comprovacoes ?? [],
    eventos: [],
    totalPropostas: propostas.length,
    propostas,
    avaliacao: p.avaliacao,
  };
  base.eventos = historico(base, p.createdHorasAtras);
  return base;
}

// Catálogo para demonstração: cada pessoa do mock encontra todas as etapas em que pode atuar.
//   Palmeiras (cond-1): aprovador = Carlos (síndico). Marta é fiscal e Antônio é zelador aqui.
//   Solar do Farol (cond-2): aprovadora = a própria administradora. Marta é síndica aqui.
//   Raimundo = Eletro Silva (f-1), atende Elétrica e Infraestrutura.
// A tabela completa (ordem de serviço × etapa × quem vê o quê) está em docs/fluxo.md §4.
const solar = () => condominios[1];
const MIN = 1 / 60;
const pdf = (nome: string, por: string, horas: number, tipo: Anexo["tipo"]) => anexo(nome, "application/pdf", 180, por, horas, tipo);

export const ordens: Ordem[] = [
  // ───────── Palmeiras ─────────
  ordem(1, {
    titulo: "Cano estourado na garagem, vazando muita água",
    descricao: "Cano principal da garagem (subsolo 1) estourou e está vazando direto. O registro geral não pode ser fechado sem deixar todos os moradores sem água.",
    local: "Garagem — subsolo 1",
    categorias: [cat("hidraulica")],
    urgencia: "URGENTE",
    status: "ABERTO",
    prazoPropostasAte: h(1.5),
    createdHorasAtras: 0.5,
    fotos: 2,
    exigeNotaFiscal: true,
    propostas: (id) => [prop(id, "f-3", 1850, 1, 4, "ENVIADA", "Equipe disponível em 1 h, já com material."), prop(id, "f-4", 1400, 3, 6)],
  }),
  ordem(2, {
    titulo: "Quadro de disjuntores desarmando na torre B",
    descricao: "Disjuntor geral da torre B desarma sozinho várias vezes ao dia. Cheiro leve de queimado no quadro, e a parede atrás dele está com infiltração.",
    local: "Torre B — hall térreo",
    categorias: [cat("eletrica"), cat("infraestrutura")],
    urgencia: "URGENTE",
    status: "AGUARDANDO_APROVACAO",
    prazoPropostasAte: h(-20),
    createdHorasAtras: 26,
    fotos: 1,
    exigeNotaFiscal: true,
    propostas: (id) => [
      prop(id, "f-1", 2300, 2, 5, "TRANSFERIDA", "Inclui troca do disjuntor e laudo."),
      prop(id, "f-2", 2100, 12, 8),
      prop(id, "f-3", 2800, 4, 4),
    ],
  }),
  ordem(3, {
    titulo: "Lâmpadas queimadas no corredor do 5º andar",
    descricao: "Três lâmpadas do corredor do 5º andar queimadas. Não é urgente, pode ser trocado em até 48 h.",
    local: "5º andar — corredor",
    categorias: [cat("eletrica")],
    urgencia: "NORMAL",
    status: "ABERTO",
    prazoPropostasAte: h(30),
    createdHorasAtras: 18,
    criadoPor: "u-fiscal",
    propostas: (id) => [prop(id, "f-1", 180, 24, 1), prop(id, "f-2", 150, 36, 1)],
  }),
  ordem(4, {
    titulo: "Pintura do muro frontal descascando",
    descricao: "Infiltração e descascamento em cerca de 12 m do muro frontal. Precisa de tratamento e pintura. Preencha a ficha de vistoria anexa.",
    local: "Fachada — muro frontal",
    categorias: [cat("infraestrutura")],
    urgencia: "NORMAL",
    status: "ABERTO",
    prazoPropostasAte: h(40),
    createdHorasAtras: 3,
    fotos: 3,
    exigeNotaFiscal: true,
    formularios: [anexo("vistoria-muro-frontal.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", 38, "Yasmin Almeida", 3, "FORMULARIO")],
  }),
  ordem(5, {
    titulo: "Troca do quadro de luz do salão de festas",
    descricao: "Quadro do salão de festas com disjuntores antigos. Substituição completa, com identificação dos circuitos.",
    local: "Salão de festas",
    categorias: [cat("eletrica")],
    urgencia: "NORMAL",
    status: "EM_EXECUCAO",
    prazoPropostasAte: h(-60),
    createdHorasAtras: 96,
    criadoPor: "u-sindico",
    exigeNotaFiscal: true, // NF ainda não anexada: conclusão travada
    comprovacoes: [anexo("quadro-antes-depois.jpg", "image/jpeg", 812, "Eletro Silva Instalações", 6)],
    propostas: (id) => [prop(id, "f-1", 1650, -12, 8, "ACEITA"), prop(id, "f-2", 1720, 6, 8, "RECUSADA"), prop(id, "f-4", 1900, 24, 10, "RECUSADA")],
  }),
  ordem(10, {
    titulo: "Interfone da portaria sem áudio",
    descricao: "O interfone da portaria parou de transmitir áudio para os apartamentos dos blocos A e B.",
    local: "Portaria",
    categorias: [cat("eletrica")],
    urgencia: "NORMAL",
    status: "ABERTO",
    prazoPropostasAte: h(20),
    createdHorasAtras: 28,
    criadoPor: "u-sindico",
    exigeNotaFiscal: true,
    // Carlos reprovou a do Raimundo; volta para a administradora transferir outra.
    propostas: (id) => [
      prop(id, "f-1", 890, 50, 3, "RECUSADA", undefined, { motivoRecusa: "Só consegue começar daqui a dois dias." }),
      prop(id, "f-2", 960, 8, 3),
      prop(id, "f-3", 1100, 12, 2),
    ],
  }),
  ordem(11, {
    titulo: "Vazamento na torneira da área da piscina",
    descricao: "A torneira do chuveirão da piscina não fecha direito e pinga o dia todo.",
    local: "Área de lazer — chuveirão",
    categorias: [cat("hidraulica")],
    urgencia: "NORMAL",
    status: "EM_EXECUCAO",
    prazoPropostasAte: h(-30),
    createdHorasAtras: 60,
    criadoPor: "u-fiscal",
    exigeNotaFiscal: false, // pode concluir direto, só com o comprovante de pagamento
    propostas: (id) => [prop(id, "f-3", 240, -6, 1, "ACEITA"), prop(id, "f-4", 220, 20, 2, "RECUSADA"), prop(id, "f-1", 310, 10, 2, "RECUSADA")],
  }),
  ordem(12, {
    titulo: "Refletores da quadra apagados",
    descricao: "Os quatro refletores da quadra poliesportiva não acendem desde a última chuva.",
    local: "Quadra poliesportiva",
    categorias: [cat("eletrica")],
    urgencia: "NORMAL",
    status: "EM_EXECUCAO",
    prazoPropostasAte: h(-50),
    createdHorasAtras: 80,
    exigeNotaFiscal: true, // NF já anexada: pronta para concluir
    comprovacoes: [anexo("refletores-funcionando.jpg", "image/jpeg", 640, "Eletro Silva Instalações", 10)],
    notasFiscais: [pdf("nf-2041-eletro-silva.pdf", "Eletro Silva Instalações", 8, "NOTA_FISCAL")],
    propostas: (id) => [prop(id, "f-1", 1280, -20, 6, "ACEITA"), prop(id, "f-2", 1350, -10, 8, "RECUSADA"), prop(id, "f-3", 1500, -15, 5, "RECUSADA")],
  }),
  ordem(13, {
    titulo: "Troca das luminárias da escada do bloco A",
    descricao: "Luminárias antigas da escada do bloco A substituídas por LED com sensor de presença.",
    local: "Bloco A — escadas",
    categorias: [cat("eletrica")],
    urgencia: "NORMAL",
    status: "CONCLUIDO",
    prazoPropostasAte: h(-300),
    createdHorasAtras: 340,
    criadoPor: "u-sindico",
    exigeNotaFiscal: true,
    notasFiscais: [pdf("nf-1987-eletro-silva.pdf", "Eletro Silva Instalações", 300, "NOTA_FISCAL")],
    comprovantesPagamento: [pdf("pix-luminarias-bloco-a.pdf", "Carlos Mendes", 298, "PAGAMENTO")],
    avaliacao: { nota: 5, comentario: "Serviço limpo e no prazo. Deixou os circuitos identificados." },
    propostas: (id) => [prop(id, "f-1", 2200, -320, 10, "ACEITA"), prop(id, "f-2", 2450, -310, 12, "RECUSADA"), prop(id, "f-3", 2600, -315, 8, "RECUSADA")],
  }),
  ordem(16, {
    titulo: "Tomada do salão de jogos em curto",
    descricao: "Tomada perto da mesa de sinuca soltou faísca e escureceu. Desligamos o disjuntor do salão por segurança.",
    local: "Salão de jogos",
    categorias: [cat("eletrica")],
    urgencia: "URGENTE",
    status: "ABERTO",
    prazoPropostasAte: h(3),
    createdHorasAtras: 1,
    exigeNotaFiscal: true,
    // Raimundo enviou e cancelou (pode reenviar enquanto o prazo estiver aberto).
    propostas: (id) => [prop(id, "f-1", 320, 2, 1, "CANCELADA"), prop(id, "f-2", 290, 4, 1)],
  }),
  ordem(15, {
    titulo: "Reparo do piso da calçada interna",
    descricao: "Placas soltas na calçada entre os blocos. Cancelado: a construtora vai refazer na garantia.",
    local: "Calçada entre os blocos",
    categorias: [cat("infraestrutura")],
    urgencia: "NORMAL",
    status: "CANCELADO",
    prazoPropostasAte: h(-120),
    createdHorasAtras: 160,
    criadoPor: "u-fiscal",
    propostas: (id) => [prop(id, "f-1", 2100, -100, 16), prop(id, "f-4", 1900, -90, 20)],
  }),
  // Do zelador (Antônio): só os tipos liberados para ele (Limpeza, Jardinagem).
  ordem(8, {
    titulo: "Limpeza pós-obra do salão de festas",
    descricao: "Limpeza pesada do salão de festas após a reforma do piso.",
    local: "Salão de festas",
    categorias: [cat("limpeza")],
    urgencia: "NORMAL",
    status: "ABERTO",
    prazoPropostasAte: h(20),
    createdHorasAtras: 4,
    criadoPor: "u-zelador",
    propostas: (id) => [prop(id, "f-5", 650, 10, 8), prop(id, "f-2", 720, 6, 8), prop(id, "f-4", 900, 24, 10)],
  }),
  ordem(17, {
    titulo: "Poda das árvores do estacionamento",
    descricao: "Galhos das amendoeiras do estacionamento descoberto encostando nos carros.",
    local: "Estacionamento descoberto",
    categorias: [cat("jardinagem")],
    urgencia: "NORMAL",
    status: "ABERTO",
    prazoPropostasAte: h(44),
    createdHorasAtras: 30 * MIN,
    criadoPor: "u-zelador",
  }),
  ordem(18, {
    titulo: "Lavagem da garagem do subsolo",
    descricao: "Lavagem completa do piso da garagem, com remoção de manchas de óleo.",
    local: "Garagem — subsolo 1 e 2",
    categorias: [cat("limpeza")],
    urgencia: "NORMAL",
    status: "AGUARDANDO_APROVACAO",
    prazoPropostasAte: h(-5),
    createdHorasAtras: 50,
    criadoPor: "u-zelador",
    propostas: (id) => [prop(id, "f-5", 980, 30, 10, "TRANSFERIDA", "Com lavadora de alta pressão."), prop(id, "f-4", 1050, 24, 12), prop(id, "f-2", 1200, 40, 10)],
  }),
  ordem(19, {
    titulo: "Replantio do canteiro da entrada",
    descricao: "Troca das plantas secas do canteiro da entrada social e adubação.",
    local: "Entrada social",
    categorias: [cat("jardinagem")],
    urgencia: "NORMAL",
    status: "EM_EXECUCAO",
    prazoPropostasAte: h(-40),
    createdHorasAtras: 75,
    criadoPor: "u-zelador",
    propostas: (id) => [prop(id, "f-5", 560, -8, 6, "ACEITA")],
  }),
  ordem(14, {
    titulo: "Limpeza das caixas de gordura",
    descricao: "Limpeza semestral das caixas de gordura dos blocos A e B.",
    local: "Blocos A e B — térreo",
    categorias: [cat("limpeza")],
    urgencia: "NORMAL",
    status: "CONCLUIDO",
    prazoPropostasAte: h(-200),
    createdHorasAtras: 230,
    criadoPor: "u-zelador",
    comprovantesPagamento: [pdf("recibo-limpa-tudo.pdf", "Carlos Mendes", 190, "PAGAMENTO")],
    propostas: (id) => [prop(id, "f-5", 480, -210, 6, "ACEITA"), prop(id, "f-4", 520, -205, 8, "RECUSADA")],
  }),
  ordem(20, {
    titulo: "Limpeza dos vidros da fachada",
    descricao: "Limpeza externa dos vidros do hall. Cancelada: entrou no contrato mensal de limpeza.",
    local: "Hall de entrada",
    categorias: [cat("limpeza")],
    urgencia: "NORMAL",
    status: "CANCELADO",
    prazoPropostasAte: h(-150),
    createdHorasAtras: 170,
    criadoPor: "u-zelador",
  }),

  // ───────── Solar do Farol (a administradora aprova) ─────────
  ordem(9, {
    titulo: "Bomba da piscina fazendo barulho e perdendo pressão",
    descricao: "A bomba do filtro da piscina está fazendo barulho alto e a água não circula direito. Pode ser rolamento ou o motor.",
    local: "Área de lazer — casa de máquinas da piscina",
    categorias: [cat("piscina"), cat("eletrica")],
    urgencia: "NORMAL",
    status: "ABERTO",
    prazoPropostasAte: h(26),
    createdHorasAtras: 22,
    condominio: solar(),
    criadoPor: "u-fiscal",
    exigeNotaFiscal: true,
    propostas: (id) => [prop(id, "f-3", 980, 20, 4, "ENVIADA", "Troca do rolamento; se for o motor, orço à parte."), prop(id, "f-1", 1150, 30, 5), prop(id, "f-2", 1090, 18, 6)],
  }),
  ordem(23, {
    titulo: "Rachadura na parede da garagem",
    descricao: "Rachadura diagonal de cerca de 1,5 m na parede da garagem, perto da vaga 12. Precisa de avaliação antes do reparo.",
    local: "Garagem — vaga 12",
    categorias: [cat("infraestrutura")],
    urgencia: "URGENTE",
    status: "ABERTO",
    prazoPropostasAte: h(5),
    createdHorasAtras: 2,
    condominio: solar(),
    exigeNotaFiscal: true,
  }),
  ordem(24, {
    titulo: "Câmeras da portaria fora do ar",
    descricao: "O gravador das câmeras parou de gravar. Verificar HD e acesso remoto.",
    local: "Portaria",
    categorias: [cat("ti")],
    urgencia: "NORMAL",
    status: "ABERTO",
    prazoPropostasAte: h(40),
    createdHorasAtras: 6,
    condominio: solar(),
  }),
  ordem(21, {
    titulo: "Registro da cozinha do salão vazando",
    descricao: "O registro da pia da cozinha do salão de festas vaza quando aberto.",
    local: "Salão de festas — cozinha",
    categorias: [cat("hidraulica")],
    urgencia: "NORMAL",
    status: "EM_EXECUCAO",
    prazoPropostasAte: h(-20),
    createdHorasAtras: 48,
    condominio: solar(),
    criadoPor: "u-fiscal",
    exigeNotaFiscal: true,
    propostas: (id) => [prop(id, "f-4", 350, -4, 2, "ACEITA"), prop(id, "f-3", 420, 10, 2, "RECUSADA")],
  }),
  ordem(25, {
    titulo: "Pintura da guarita",
    descricao: "Pintura interna e externa da guarita, com tratamento das paredes úmidas.",
    local: "Guarita",
    categorias: [cat("infraestrutura")],
    urgencia: "NORMAL",
    status: "EM_EXECUCAO",
    prazoPropostasAte: h(-70),
    createdHorasAtras: 100,
    condominio: solar(),
    criadoPor: "u-fiscal",
    exigeNotaFiscal: true, // NF já anexada: a síndica ou a administradora podem concluir
    notasFiscais: [pdf("nf-312-encanamentos-rapidos.pdf", "Encanamentos Rápidos", 12, "NOTA_FISCAL")],
    comprovacoes: [anexo("guarita-pintada.jpg", "image/jpeg", 720, "Encanamentos Rápidos", 14)],
    propostas: (id) => [prop(id, "f-4", 1400, -40, 16, "ACEITA"), prop(id, "f-1", 1650, -30, 20, "RECUSADA")],
  }),
  ordem(6, {
    titulo: "Troca do motor do portão da garagem",
    descricao: "Motor do portão automático parou de funcionar.",
    local: "Portaria — portão da garagem",
    categorias: [cat("eletrica")],
    urgencia: "NORMAL",
    status: "CONCLUIDO",
    prazoPropostasAte: h(-200),
    createdHorasAtras: 240,
    condominio: solar(),
    exigeNotaFiscal: true,
    comprovacoes: [anexo("motor-instalado.jpg", "image/jpeg", 640, "Eletro Silva Instalações", 180)],
    notasFiscais: [pdf("nota-fiscal-1873.pdf", "Eletro Silva Instalações", 178, "NOTA_FISCAL")],
    comprovantesPagamento: [pdf("pix-eletro-silva.pdf", "Yasmin Almeida", 170, "PAGAMENTO")],
    propostas: (id) => [prop(id, "f-1", 1900, -180, 6, "ACEITA"), prop(id, "f-2", 2050, -170, 8, "RECUSADA"), prop(id, "f-3", 2400, -160, 5, "RECUSADA")],
  }),
  ordem(22, {
    titulo: "Tratamento da água da piscina",
    descricao: "Água verde depois do feriado. Choque de cloro e limpeza do filtro.",
    local: "Piscina",
    categorias: [cat("piscina")],
    urgencia: "NORMAL",
    status: "CONCLUIDO",
    prazoPropostasAte: h(-400),
    createdHorasAtras: 420,
    condominio: solar(),
    criadoPor: "u-fiscal",
    exigeNotaFiscal: true,
    notasFiscais: [pdf("nf-hidro-master-552.pdf", "Hidro Master", 380, "NOTA_FISCAL")],
    comprovantesPagamento: [pdf("boleto-pago-hidro-master.pdf", "Yasmin Almeida", 370, "PAGAMENTO")],
    avaliacao: { nota: 4, comentario: "Resolveu em um dia, mas precisou voltar para ajustar o pH." },
    propostas: (id) => [prop(id, "f-3", 450, -400, 6, "ACEITA")],
  }),
  ordem(7, {
    titulo: "Vazamento na cobertura",
    descricao: "Infiltração em dois pontos da laje da cobertura. Cancelado: coberto pelo seguro do condomínio.",
    local: "Cobertura",
    categorias: [cat("infraestrutura")],
    urgencia: "NORMAL",
    status: "CANCELADO",
    prazoPropostasAte: h(-100),
    createdHorasAtras: 150,
    condominio: solar(),
  }),
];
