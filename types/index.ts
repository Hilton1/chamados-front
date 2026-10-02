// Tipos espelham as respostas da API (repositório back). Datas chegam como ISO string.

export type Perfil = "ADMIN" | "SINDICO" | "FISCAL" | "ZELADOR" | "PRESTADOR";
export type StatusChamado =
  | "ABERTO"
  | "AGUARDANDO_APROVACAO"
  | "EM_EXECUCAO"
  | "CONCLUIDO"
  | "CANCELADO";
export type Urgencia = "NORMAL" | "URGENTE";
export type StatusProposta =
  | "ENVIADA"
  | "TRANSFERIDA"
  | "ACEITA"
  | "RECUSADA"
  | "CANCELADA";
export type StatusPrestador = "PENDENTE" | "APROVADO" | "BLOQUEADO";

export interface Categoria {
  id: string;
  slug: string;
  nome: string;
  interna: boolean;
}

export interface Condominio {
  id: string;
  nome: string;
  endereco: string;
  bairro: string;
  cidade: string;
  latitude?: number;
  longitude?: number;
}

/** Localização entregue pela API conforme quem olha: prestador só recebe a exata depois de aprovado. */
export interface Localizacao {
  precisao: "EXATA" | "APROXIMADA";
  latitude?: number;
  longitude?: number;
  endereco?: string; // só na precisão EXATA
}

/** ABERTURA: fotos de quem abriu · FORMULARIO: para o prestador preencher · PROPOSTA: devolvido com a proposta · COMPROVACAO: serviço feito. */
export type TipoAnexo = "ABERTURA" | "FORMULARIO" | "PROPOSTA" | "COMPROVACAO";

export interface Anexo {
  id: string;
  nome: string;
  mime: string;
  tamanhoBytes: number;
  tipo: TipoAnexo;
  enviadoPor: string;
  createdAt: string;
  url?: string; // URL assinada (imagem/PDF)
}

export type TipoEvento =
  | "ABERTO"
  | "PROPOSTA_RECEBIDA"
  | "TRANSFERIDA"
  | "APROVADA"
  | "REPROVADA"
  | "COMPROVACAO_ENVIADA"
  | "CONCLUIDO"
  | "CANCELADO"
  | "AVALIADO";

export interface Evento {
  id: string;
  tipo: TipoEvento;
  texto: string;
  em: string;
  marco: boolean; // marcos ganham destaque na linha do tempo
}

export interface Me {
  id: string;
  nome: string;
  email: string;
  perfil: Perfil;
  condominios: Condominio[];
  prestador?: {
    id: string;
    status: StatusPrestador;
    categoriaIds: string[];
  };
}

export interface PrestadorResumo {
  id: string;
  razaoSocial: string;
  mediaAvaliacao: number;
  totalAvaliacoes: number;
  totalServicos: number; // serviços já concluídos na plataforma
  emiteNotaFiscal: boolean;
}

/** Painel "Histórico deste prestador" (tela de avaliação e página de prestadores). */
export interface HistoricoPrestador {
  media: number;
  totalServicos: number;
  porCategoria: { categoria: string; total: number }[];
  prazoCumprido: { cumpridos: number; total: number };
  ultimoServicoEm?: string;
}

export interface Proposta {
  id: string;
  chamadoId: string;
  prestador: PrestadorResumo;
  valor: number; // a API envia Decimal como string; converter no service
  disponivelEm: string;
  tempoExecucaoHoras: number;
  observacao?: string;
  status: StatusProposta;
  motivoRecusa?: string; // quando o síndico reprova
  arquivos: Anexo[]; // enviados com a proposta (ex.: formulário preenchido)
  createdAt: string;
}

export interface Avaliacao {
  nota: number;
  comentario?: string;
}

export interface Chamado {
  id: string;
  numero: number;
  condominio: Condominio;
  categoria: Categoria;
  criadoPor: { id: string; nome: string; perfil: Perfil };
  titulo: string;
  descricao: string;
  local: string;
  urgencia: Urgencia;
  status: StatusChamado;
  prazoPropostasAte: string;
  createdAt: string;
  fotos: string[]; // URLs assinadas (fotos da abertura)
  formularios: Anexo[]; // para o prestador preencher; se houver, a proposta exige o arquivo devolvido
  comprovacoes: Anexo[]; // enviadas por quem atendeu, opcionais
  eventos: Evento[]; // linha do tempo, do mais antigo ao mais novo
  localizacao?: Localizacao;
  totalPropostas: number;
  /** A API devolve estes dois na listagem; se faltarem, a tela deriva de `propostas`. */
  menorValor?: number;
  valorContratado?: number;
  propostas: Proposta[]; // vazio para prestador (só vê a própria)
  minhaProposta?: Proposta; // preenchido para PRESTADOR
  avaliacao?: Avaliacao;
}

export interface NovoChamadoInput {
  condominioId: string;
  categoriaId: string;
  titulo: string;
  descricao: string;
  local: string;
  urgencia: Urgencia;
  prazoUrgenteHoras?: number;
  fotos: File[];
  formularios: File[];
}

export interface NovaPropostaInput {
  valor: number;
  disponivelEm: string;
  tempoExecucaoHoras: number;
  observacao?: string;
  arquivos: File[]; // formulário preenchido etc.; obrigatório se o chamado tiver formulário e a proposta ainda não tiver arquivo
}

export interface CadastroPrestadorInput {
  razaoSocial: string;
  documento: string;
  telefoneWhatsapp: string;
  emiteNotaFiscal: boolean;
  areaAtuacao: string;
  categoriaIds: string[];
}

export interface FiltroChamados {
  status?: StatusChamado;
  urgencia?: Urgencia;
  busca?: string;
}
