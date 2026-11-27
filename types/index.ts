// Tipos espelham as respostas da API (repositório back). Datas chegam como ISO string.

export type Perfil = "ADMIN" | "SINDICO" | "FISCAL" | "ZELADOR" | "PRESTADOR";
/** Perfis que dependem de condomínio: a mesma pessoa pode ter um em cada condomínio (ex.: síndica no A, fiscal no B). */
export type PerfilCondominio = "SINDICO" | "FISCAL" | "ZELADOR";
export type StatusOrdem =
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
/** PENDENTE = autocadastro esperando a administradora. Desativar é à parte (`ativo`), sem apagar nada. */
export type StatusPrestador = "PENDENTE" | "APROVADO";

/** Tipo de serviço (Elétrica, Piscina…). Cadastrado pela administradora; na tela é "tipo de serviço". */
export interface Categoria {
  id: string;
  slug: string;
  nome: string;
  interna: boolean; // só a administradora abre ordens de serviço deste tipo (ex.: TI)
  zeladorPodeAbrir: boolean;
  ativa: boolean; // inativa some das escolhas, mas continua nas ordens de serviço antigas
}

export interface CategoriaInput {
  nome: string;
  interna: boolean;
  zeladorPodeAbrir: boolean;
  ativa: boolean;
}

/** Pessoa resumida (para aprovador, autor etc.). */
export interface PessoaResumo {
  id: string;
  nome: string;
}

export interface Condominio {
  id: string;
  nome: string;
  cnpj?: string;
  endereco: string;
  bairro: string;
  cidade: string;
  uf: string;
  latitude?: number;
  longitude?: number;
  ativo: boolean;
  /** Quem aprova/reprova as propostas. `null` = a própria administradora. */
  aprovador: PessoaResumo | null;
}

export interface CondominioInput {
  nome: string;
  cnpj?: string;
  endereco: string;
  bairro: string;
  cidade: string;
  uf: string;
  latitude?: number;
  longitude?: number;
  ativo: boolean;
  aprovadorId: string | null;
}

/** Ligação pessoa ↔ condomínio, com o perfil que ela tem ali. */
export interface Vinculo {
  condominioId: string;
  perfil: PerfilCondominio;
}

/** Pessoa que acessa o sistema pelo lado do condomínio/administradora (cadastro feito pela administradora). */
export interface Pessoa {
  id: string;
  nome: string;
  email: string;
  telefone?: string; // E.164; usado no convite por WhatsApp
  administradora: boolean; // faz parte da equipe da administradora (perfil ADMIN)
  vinculos: Vinculo[];
  ativo: boolean; // desativar = soft delete
  contaCriada: boolean; // já entrou ao menos uma vez (Clerk ligado ao cadastro)
}

export interface PessoaInput {
  nome: string;
  email: string;
  telefone?: string;
  administradora: boolean;
  vinculos: Vinculo[];
  ativo: boolean;
}

/** Localização entregue pela API conforme quem olha: prestador só recebe a exata depois de aprovado. */
export interface Localizacao {
  precisao: "EXATA" | "APROXIMADA";
  latitude?: number;
  longitude?: number;
  endereco?: string; // só na precisão EXATA
}

/** ABERTURA: fotos de quem abriu · FORMULARIO: para o prestador preencher · PROPOSTA: devolvido com a proposta · COMPROVACAO: serviço feito. */
export type TipoAnexo = "ABERTURA" | "FORMULARIO" | "PROPOSTA" | "COMPROVACAO" | "NOTA_FISCAL" | "PAGAMENTO";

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
  | "NOTA_FISCAL_ENVIADA"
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

/** Resposta de GET /me. */
export interface MeApi {
  id: string;
  nome: string;
  email: string;
  administradora: boolean;
  vinculos: { condominio: Condominio; perfil: PerfilCondominio }[];
  /** ADMIN: todos os condomínios ativos (para abrir ordens de serviço e filtrar). */
  condominiosAdministrados?: Condominio[];
  prestador?: {
    id: string;
    status: StatusPrestador;
    ativo: boolean;
    categoriaIds: string[];
  };
}

/**
 * Usuário com o **perfil ativo** já resolvido no front (MeGate): uma conta por pessoa, que alterna entre
 * os perfis que tem. `condominios` = onde ela atua com o perfil ativo (ADMIN: todos).
 */
export interface Me extends MeApi {
  perfil: Perfil;
  condominios: Condominio[];
  perfisDisponiveis: Perfil[];
}

/** Cadastro completo do prestador (telas da administradora e "Meu cadastro"). */
export interface Prestador {
  id: string;
  razaoSocial: string;
  documento: string; // CPF ou CNPJ, só dígitos
  nomeContato: string;
  email: string;
  telefoneWhatsapp: string; // E.164
  emiteNotaFiscal: boolean;
  areaAtuacao: string;
  categoriaIds: string[];
  status: StatusPrestador;
  ativo: boolean;
  motivoInativacao?: string;
  origem: "AUTOCADASTRO" | "ADMINISTRADORA";
  contaCriada: boolean;
  mediaAvaliacao: number;
  totalAvaliacoes: number;
  totalServicos: number;
  createdAt: string;
}

export interface PrestadorInput {
  razaoSocial: string;
  documento: string;
  nomeContato: string;
  email: string;
  telefoneWhatsapp: string;
  emiteNotaFiscal: boolean;
  areaAtuacao: string;
  categoriaIds: string[];
}

export interface FiltroPrestadores {
  busca?: string;
  categoriaId?: string;
  situacao?: "PENDENTE" | "ATIVO" | "INATIVO";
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
  ordemId: string;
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

export interface Ordem {
  id: string;
  numero: number;
  condominio: Condominio;
  categorias: Categoria[]; // uma ordem de serviço pode envolver mais de um tipo de serviço
  criadoPor: { id: string; nome: string; perfil: Perfil };
  titulo: string;
  descricao: string;
  local: string;
  urgencia: Urgencia;
  status: StatusOrdem;
  prazoPropostasAte: string;
  createdAt: string;
  fotos: string[]; // URLs assinadas (fotos da abertura)
  formularios: Anexo[]; // para o prestador preencher; se houver, a proposta exige o arquivo devolvido
  exigeNotaFiscal: boolean; // definido na abertura; se sim, só conclui com a NF anexada pelo prestador
  notasFiscais: Anexo[];
  comprovantesPagamento: Anexo[]; // anexados por quem conclui (obrigatório na conclusão)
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

export interface NovaOrdemInput {
  condominioId: string;
  categoriaIds: string[];
  exigeNotaFiscal: boolean;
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
  arquivos: File[]; // formulário preenchido etc.; obrigatório se o ordem tiver formulário e a proposta ainda não tiver arquivo
}

/** Autocadastro (o e-mail vem da conta). */
export interface CadastroPrestadorInput {
  razaoSocial: string;
  documento: string;
  nomeContato: string;
  telefoneWhatsapp: string;
  emiteNotaFiscal: boolean;
  areaAtuacao: string;
  categoriaIds: string[];
}

export interface FiltroOrdens {
  categoriaId?: string;
  status?: StatusOrdem;
  urgencia?: Urgencia;
  busca?: string;
}

/** Situações da lista de ordens de serviço (filtro e contagens feitos na API). */
export type SituacaoOrdens = "todos" | "urgentes" | "aguardando" | "recebendo" | "execucao" | "encerrados";

export interface FiltroOrdensPaginado extends FiltroOrdens {
  situacao?: SituacaoOrdens;
  pagina: number;
  porPagina: number;
}

/** `GET /ordens?pagina=…`: uma página + contagens por situação (respeitam a busca). */
export interface PaginaOrdens {
  itens: Ordem[];
  total: number;
  pagina: number;
  porPagina: number;
  contagens: Record<SituacaoOrdens, number> & { prontas: number };
}
