// Tipos espelham as respostas da API (repositório back). Datas chegam como ISO string.

export type Perfil = "ADMIN" | "SINDICO" | "FISCAL" | "ZELADOR" | "FORNECEDOR";
export type StatusChamado =
  | "ABERTO"
  | "AGUARDANDO_APROVACAO"
  | "EM_EXECUCAO"
  | "CONCLUIDO"
  | "CANCELADO";
export type Urgencia = "NORMAL" | "URGENTE";
export type StatusProposta =
  | "ENVIADA"
  | "INDICADA"
  | "ACEITA"
  | "RECUSADA"
  | "CANCELADA";
export type StatusFornecedor = "PENDENTE" | "APROVADO" | "BLOQUEADO";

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

/** Localização entregue pela API conforme quem olha: fornecedor só recebe a exata depois de aprovado. */
export interface Localizacao {
  precisao: "EXATA" | "APROXIMADA";
  latitude?: number;
  longitude?: number;
  endereco?: string; // só na precisão EXATA
}

export type TipoAnexo = "ABERTURA" | "COMPROVACAO";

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
  | "INDICADA"
  | "APROVADA"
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
  fornecedor?: {
    id: string;
    status: StatusFornecedor;
    categoriaIds: string[];
  };
}

export interface FornecedorResumo {
  id: string;
  razaoSocial: string;
  mediaAvaliacao: number;
  totalAvaliacoes: number;
  totalServicos: number; // serviços já concluídos na plataforma
  emiteNotaFiscal: boolean;
}

/** Painel "Histórico deste fornecedor" (tela de avaliação e página de fornecedores). */
export interface HistoricoFornecedor {
  media: number;
  totalServicos: number;
  porCategoria: { categoria: string; total: number }[];
  prazoCumprido: { cumpridos: number; total: number };
  ultimoServicoEm?: string;
}

export interface Proposta {
  id: string;
  chamadoId: string;
  fornecedor: FornecedorResumo;
  valor: number; // a API envia Decimal como string; converter no service
  disponivelEm: string;
  tempoExecucaoHoras: number;
  observacao?: string;
  status: StatusProposta;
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
  comprovacoes: Anexo[]; // enviadas por quem atendeu, opcionais
  eventos: Evento[]; // linha do tempo, do mais antigo ao mais novo
  localizacao?: Localizacao;
  totalPropostas: number;
  /** A API devolve estes dois na listagem; se faltarem, a tela deriva de `propostas`. */
  menorValor?: number;
  valorContratado?: number;
  propostas: Proposta[]; // vazio para fornecedor (só vê a própria)
  minhaProposta?: Proposta; // preenchido para FORNECEDOR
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
}

export interface NovaPropostaInput {
  valor: number;
  disponivelEm: string;
  tempoExecucaoHoras: number;
  observacao?: string;
}

export interface CadastroFornecedorInput {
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
