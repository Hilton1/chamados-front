// Camada de acesso a dados. Em modo mock usa o store em memória; caso contrário chama a API.
// As telas só conhecem estas funções — trocar mock por API não exige mexer nelas.
import { api, ApiError } from "@/lib/api";
import { mimeDe } from "@/lib/arquivos";
import { lerPerfilAtivo, resolverMe } from "@/lib/contexto";
import { IS_MOCK } from "@/lib/env";
import * as mock from "@/lib/mocks/store";
import { ehAprovador, podeAbrirCategoria } from "@/lib/perfil";
import type {
  Anexo,
  CadastroPrestadorInput,
  Categoria,
  CategoriaInput,
  Condominio,
  CondominioInput,
  FiltroOrdens,
  FiltroOrdensPaginado,
  PaginaOrdens,
  SituacaoOrdens,
  FiltroPrestadores,
  HistoricoPrestador,
  Localizacao,
  Me,
  MeApi,
  NovaOrdemInput,
  NovaPropostaInput,
  Ordem,
  Pessoa,
  PessoaInput,
  Prestador,
  PrestadorInput,
  TipoEvento,
} from "@/types";

const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const clone = <T>(v: T): T => structuredClone(v);
const conflito = (codigo: string, msg: string) => new ApiError(409, codigo, msg);
const naoEncontrado = (msg: string) => new ApiError(404, "NAO_ENCONTRADO", msg);

/** Arquivo local virando anexo no mock (a URL só vale nesta aba). */
const anexoMock = (f: File, tipo: Anexo["tipo"], enviadoPor: string, i = 0): Anexo => ({
  id: `a-${Date.now()}-${i}`,
  nome: f.name,
  mime: mimeDe(f),
  tamanhoBytes: f.size,
  tipo,
  enviadoPor,
  createdAt: new Date().toISOString(),
  url: URL.createObjectURL(f),
});

/** Um arquivo por requisição (limite de 5 MB cada no back). */
async function enviarArquivos(path: string, arquivos: File[]) {
  for (const f of arquivos) {
    const body = new FormData();
    body.append("arquivo", f);
    await api.post(path, body);
  }
}

const slugDe = (nome: string) =>
  nome.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

// ───────────────────────── Conta / perfil ativo ─────────────────────────

/** Modo mock: qual pessoa está "logada" (o menu do usuário troca). */
export const MOCK_CONTA_KEY = "mock:conta";
const contaMock = (): string => {
  try {
    return localStorage.getItem(MOCK_CONTA_KEY) || "u-admin";
  } catch {
    return "u-admin";
  }
};

function meApiMock(): MeApi {
  const id = contaMock();
  if (id === mock.contaPrestador.id) {
    const p = mock.prestadorCadastro(mock.contaPrestador.prestadorId);
    return {
      id,
      nome: mock.contaPrestador.nome,
      email: mock.contaPrestador.email,
      administradora: false,
      vinculos: [],
      prestador: { id: p.id, status: p.status, ativo: p.ativo, categoriaIds: p.categoriaIds },
    };
  }
  const p = mock.pessoas.find((x) => x.id === id) ?? mock.pessoas[0];
  return {
    id: p.id,
    nome: p.nome,
    email: p.email,
    administradora: p.administradora,
    vinculos: p.vinculos.map((v) => ({ condominio: mock.condominio(v.condominioId), perfil: v.perfil })),
    condominiosAdministrados: p.administradora ? mock.condominios.filter((c) => c.ativo) : undefined,
  };
}

/** Usuário do mock já com o perfil ativo resolvido (mesma regra do MeGate). */
const meMock = (): Me => resolverMe(meApiMock(), lerPerfilAtivo());

export async function getMe(): Promise<MeApi> {
  if (IS_MOCK) {
    await delay(100);
    return clone(meApiMock());
  }
  return api.get<MeApi>("/me");
}

// ───────────────────────── Tipos de serviço ─────────────────────────

/** Ativos por padrão (para escolher na ordem de serviço e no cadastro do prestador); a tela de gestão pede todos. */
export async function listCategorias(opts: { incluirInativas?: boolean } = {}): Promise<Categoria[]> {
  if (IS_MOCK) {
    await delay(80);
    return clone(mock.categorias.filter((c) => opts.incluirInativas || c.ativa));
  }
  return api.get<Categoria[]>(`/categorias${opts.incluirInativas ? "?todas=1" : ""}`);
}

export async function salvarCategoria(id: string | undefined, input: CategoriaInput): Promise<Categoria> {
  if (!IS_MOCK) return id ? api.patch<Categoria>(`/categorias/${id}`, input) : api.post<Categoria>("/categorias", input);
  await delay();
  const nome = input.nome.trim();
  if (mock.categorias.some((c) => c.id !== id && c.nome.toLowerCase() === nome.toLowerCase()))
    throw conflito("CATEGORIA_DUPLICADA", `Já existe o tipo de serviço "${nome}".`);
  if (id) {
    const c = mock.categorias.find((x) => x.id === id);
    if (!c) throw naoEncontrado("Tipo de serviço não encontrado.");
    Object.assign(c, input, { nome });
    return clone(c);
  }
  const nova: Categoria = { id: mock.novoId("cat"), slug: slugDe(nome), ...input, nome };
  mock.categorias.push(nova);
  return clone(nova);
}

/** Quantos prestadores ativos atendem cada tipo (ajuda a decidir antes de desativar). */
export async function contarPrestadoresPorCategoria(): Promise<Record<string, number>> {
  if (!IS_MOCK) return api.get<Record<string, number>>("/categorias/uso");
  await delay(80);
  const out: Record<string, number> = {};
  for (const p of mock.prestadoresCadastro.filter((x) => x.ativo && x.status === "APROVADO"))
    for (const id of p.categoriaIds) out[id] = (out[id] ?? 0) + 1;
  return out;
}

// ───────────────────────── Condomínios ─────────────────────────

export async function listCondominios(): Promise<Condominio[]> {
  if (!IS_MOCK) return api.get<Condominio[]>("/condominios");
  await delay();
  return clone([...mock.condominios].sort((a, b) => Number(b.ativo) - Number(a.ativo) || a.nome.localeCompare(b.nome)));
}

export async function getCondominio(id: string): Promise<Condominio> {
  if (!IS_MOCK) return api.get<Condominio>(`/condominios/${id}`);
  await delay();
  const c = mock.condominios.find((x) => x.id === id);
  if (!c) throw naoEncontrado("Condomínio não encontrado.");
  return clone(c);
}

export async function salvarCondominio(id: string | undefined, input: CondominioInput): Promise<Condominio> {
  if (!IS_MOCK) return id ? api.patch<Condominio>(`/condominios/${id}`, input) : api.post<Condominio>("/condominios", input);
  await delay(400);
  const { aprovadorId, ...dados } = input;
  let aprovador: Condominio["aprovador"] = null;
  if (aprovadorId) {
    const p = mock.pessoas.find((x) => x.id === aprovadorId);
    if (!p || !p.ativo || !p.vinculos.some((v) => v.condominioId === id))
      throw conflito("APROVADOR_INVALIDO", "Quem aprova precisa ser uma pessoa ativa vinculada a este condomínio.");
    aprovador = { id: p.id, nome: p.nome };
  }
  if (input.cnpj && mock.condominios.some((c) => c.id !== id && c.cnpj === input.cnpj))
    throw conflito("CNPJ_DUPLICADO", "Já existe um condomínio com este CNPJ.");
  if (id) {
    const c = mock.condominios.find((x) => x.id === id);
    if (!c) throw naoEncontrado("Condomínio não encontrado.");
    Object.assign(c, dados, { aprovador });
    mock.ordens.forEach((o) => o.condominio.id === id && (o.condominio = c));
    return clone(c);
  }
  // Recém-criado ainda não tem pessoas vinculadas: começa com a administradora aprovando.
  const novo: Condominio = { id: mock.novoId("cond"), ...dados, aprovador: null };
  mock.condominios.push(novo);
  return clone(novo);
}

/**
 * Coordenadas a partir do endereço (OpenStreetMap/Nominatim, sem chave). Uso pontual no cadastro,
 * dentro da política de uso deles; se falhar, a administradora preenche à mão.
 */
export async function geocodificar(endereco: string): Promise<{ latitude: number; longitude: number } | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=${encodeURIComponent(endereco)}`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) return null;
  const [r] = (await res.json()) as { lat: string; lon: string }[];
  return r ? { latitude: Number(Number(r.lat).toFixed(6)), longitude: Number(Number(r.lon).toFixed(6)) } : null;
}

// ───────────────────────── Pessoas ─────────────────────────

export async function listPessoas(): Promise<Pessoa[]> {
  if (!IS_MOCK) return api.get<Pessoa[]>("/pessoas");
  await delay();
  return clone([...mock.pessoas].sort((a, b) => Number(b.ativo) - Number(a.ativo) || a.nome.localeCompare(b.nome)));
}

export async function getPessoa(id: string): Promise<Pessoa> {
  if (!IS_MOCK) return api.get<Pessoa>(`/pessoas/${id}`);
  await delay();
  const p = mock.pessoas.find((x) => x.id === id);
  if (!p) throw naoEncontrado("Pessoa não encontrada.");
  return clone(p);
}

/** Condomínios em que a pessoa é quem aprova e deixaria de poder ser (perdeu o vínculo ou foi desativada). */
function aprovacoesQuebradas(id: string, input: PessoaInput) {
  return mock.condominios.filter(
    (c) => c.aprovador?.id === id && (!input.ativo || !input.vinculos.some((v) => v.condominioId === c.id)),
  );
}

export async function salvarPessoa(id: string | undefined, input: PessoaInput): Promise<Pessoa> {
  if (!IS_MOCK) return id ? api.patch<Pessoa>(`/pessoas/${id}`, input) : api.post<Pessoa>("/pessoas", input);
  await delay(400);
  const email = input.email.trim().toLowerCase();
  if (mock.pessoas.some((p) => p.id !== id && p.email === email))
    throw conflito("EMAIL_DUPLICADO", "Já existe uma pessoa com este e-mail.");
  if (!input.administradora && input.vinculos.length === 0)
    throw conflito("SEM_ACESSO", "Vincule a pessoa a pelo menos um condomínio ou marque que ela é da administradora.");
  if (id) {
    const quebradas = aprovacoesQuebradas(id, input);
    if (quebradas.length)
      throw conflito(
        "PESSOA_E_APROVADORA",
        `Esta pessoa é quem aprova as propostas de ${quebradas.map((c) => c.nome).join(", ")}. Escolha outra pessoa no cadastro do condomínio antes.`,
      );
    const p = mock.pessoas.find((x) => x.id === id);
    if (!p) throw naoEncontrado("Pessoa não encontrada.");
    Object.assign(p, input, { email });
    mock.condominios.forEach((c) => c.aprovador?.id === id && (c.aprovador = { id, nome: p.nome }));
    return clone(p);
  }
  const nova: Pessoa = { id: mock.novoId("u"), ...input, email, contaCriada: false };
  mock.pessoas.push(nova);
  return clone(nova);
}

// ───────────────────────── Prestadores ─────────────────────────

const situacaoDe = (p: Prestador) => (!p.ativo ? "INATIVO" : p.status === "PENDENTE" ? "PENDENTE" : "ATIVO");

export async function listPrestadores(f: FiltroPrestadores = {}): Promise<Prestador[]> {
  if (!IS_MOCK) {
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]);
    return api.get<Prestador[]>(`/prestadores?${qs}`);
  }
  await delay();
  const q = f.busca?.trim().toLowerCase();
  const peso = { PENDENTE: 0, ATIVO: 1, INATIVO: 2 };
  return clone(
    mock.prestadoresCadastro
      .filter((p) => !f.situacao || situacaoDe(p) === f.situacao)
      .filter((p) => !f.categoriaId || p.categoriaIds.includes(f.categoriaId))
      .filter((p) => !q || p.razaoSocial.toLowerCase().includes(q) || p.nomeContato.toLowerCase().includes(q) || p.documento.includes(q.replace(/\D/g, "") || "§"))
      .sort((a, b) => peso[situacaoDe(a)] - peso[situacaoDe(b)] || a.razaoSocial.localeCompare(b.razaoSocial)),
  );
}

export async function getPrestador(id: string): Promise<Prestador> {
  if (!IS_MOCK) return api.get<Prestador>(`/prestadores/${id}`);
  await delay();
  const p = mock.prestadoresCadastro.find((x) => x.id === id);
  if (!p) throw naoEncontrado("Prestador não encontrado.");
  return clone(p);
}

function validarPrestador(id: string | undefined, input: PrestadorInput) {
  if (mock.prestadoresCadastro.some((p) => p.id !== id && p.documento === input.documento))
    throw conflito("DOCUMENTO_DUPLICADO", "Já existe um prestador com este CPF/CNPJ.");
  if (mock.prestadoresCadastro.some((p) => p.id !== id && p.email === input.email.toLowerCase()))
    throw conflito("EMAIL_DUPLICADO", "Já existe um prestador com este e-mail.");
}

/** Cadastro pela administradora: já entra aprovado (ela conferiu os dados) e recebe o convite para criar a conta. */
export async function salvarPrestador(id: string | undefined, input: PrestadorInput): Promise<Prestador> {
  if (!IS_MOCK) return id ? api.patch<Prestador>(`/prestadores/${id}`, input) : api.post<Prestador>("/prestadores", input);
  await delay(400);
  validarPrestador(id, input);
  const dados = { ...input, email: input.email.toLowerCase() };
  if (id) {
    const p = mock.prestadoresCadastro.find((x) => x.id === id);
    if (!p) throw naoEncontrado("Prestador não encontrado.");
    Object.assign(p, dados);
    return clone(p);
  }
  if (!input.emiteNotaFiscal) throw conflito("SEM_NOTA_FISCAL", "A administradora só cadastra prestadores que emitem nota fiscal.");
  const novo: Prestador = {
    id: mock.novoId("f"),
    ...dados,
    status: "APROVADO",
    ativo: true,
    origem: "ADMINISTRADORA",
    contaCriada: false,
    mediaAvaliacao: 0,
    totalAvaliacoes: 0,
    totalServicos: 0,
    createdAt: new Date().toISOString(),
  };
  mock.prestadoresCadastro.push(novo);
  mock.historicos[novo.id] = { media: 0, totalServicos: 0, porCategoria: [], prazoCumprido: { cumpridos: 0, total: 0 } };
  return clone(novo);
}

function prestadorMock(id: string) {
  const p = mock.prestadoresCadastro.find((x) => x.id === id);
  if (!p) throw naoEncontrado("Prestador não encontrado.");
  return p;
}

export async function aprovarPrestador(id: string): Promise<Prestador> {
  if (!IS_MOCK) return api.patch<Prestador>(`/prestadores/${id}/aprovar`);
  await delay();
  const p = prestadorMock(id);
  if (!p.emiteNotaFiscal) throw conflito("SEM_NOTA_FISCAL", "Só é possível aprovar quem emite nota fiscal.");
  p.status = "APROVADO";
  return clone(p);
}

/** Soft delete: some do mural e das buscas; o histórico e as ordens de serviço antigas continuam. */
export async function desativarPrestador(id: string, motivo?: string): Promise<Prestador> {
  if (!IS_MOCK) return api.patch<Prestador>(`/prestadores/${id}/desativar`, { motivo });
  await delay();
  const p = prestadorMock(id);
  p.ativo = false;
  p.motivoInativacao = motivo;
  return clone(p);
}

export async function reativarPrestador(id: string): Promise<Prestador> {
  if (!IS_MOCK) return api.patch<Prestador>(`/prestadores/${id}/reativar`);
  await delay();
  const p = prestadorMock(id);
  p.ativo = true;
  p.motivoInativacao = undefined;
  return clone(p);
}

/** Autocadastro: cria o prestador PENDENTE ligado à conta logada. */
export async function cadastrarPrestador(input: CadastroPrestadorInput) {
  if (!IS_MOCK) return api.post("/prestadores/cadastro", input);
  await delay(500);
}

/** "Meu cadastro" do prestador logado. */
export async function getMeuCadastro(): Promise<Prestador> {
  if (!IS_MOCK) return api.get<Prestador>("/prestadores/me");
  await delay();
  return clone(prestadorMock(meMock().prestador!.id));
}

export async function salvarMeuCadastro(input: Omit<PrestadorInput, "documento" | "email">): Promise<Prestador> {
  if (!IS_MOCK) return api.patch<Prestador>("/prestadores/me", input);
  await delay(400);
  const p = prestadorMock(meMock().prestador!.id);
  Object.assign(p, input);
  return clone(p);
}

// ───────────────────────── Ordens de serviço ─────────────────────────

function escopoMock(o: Ordem, me: Me) {
  if (me.perfil === "ADMIN") return true;
  const doCondominio = me.condominios.some((x) => x.id === o.condominio.id);
  if (!doCondominio) return false;
  // Zelador vê o que abriu e, se for o aprovador do condomínio, o que espera a decisão dele.
  if (me.perfil === "ZELADOR") return o.criadoPor.id === me.id || ehAprovador(me, o);
  return true;
}

const pesoUrgencia = (o: Ordem) => (o.urgencia === "URGENTE" ? 0 : 1);
const encerrada = (o: Ordem) => (o.status === "CONCLUIDO" || o.status === "CANCELADO" ? 1 : 0);
// Igual à API: ativas primeiro (urgentes no topo), depois as encerradas; mais recentes antes.
const ordenar = (a: Ordem, b: Ordem) =>
  encerrada(a) - encerrada(b) || pesoUrgencia(a) - pesoUrgencia(b) || +new Date(b.createdAt) - +new Date(a.createdAt);

/** Aproxima coordenadas (~1 km) para não expor o endereço exato a quem ainda não foi selecionado. */
const aproximar = (n: number) => Math.round(n * 100) / 100;

function localizacaoMock(cond: Condominio, exata: boolean): Localizacao {
  if (exata)
    return { precisao: "EXATA", latitude: cond.latitude, longitude: cond.longitude, endereco: `${cond.endereco} — ${cond.bairro}, ${cond.cidade}` };
  return {
    precisao: "APROXIMADA",
    latitude: cond.latitude && aproximar(cond.latitude),
    longitude: cond.longitude && aproximar(cond.longitude),
  };
}

export async function listOrdens(f: FiltroOrdens = {}): Promise<Ordem[]> {
  if (IS_MOCK) {
    await delay();
    const me = meMock();
    const q = f.busca?.trim().toLowerCase();
    return clone(
      mock.ordens
        .filter((o) => escopoMock(o, me))
        .filter((o) => !f.status || o.status === f.status)
        .filter((o) => !f.urgencia || o.urgencia === f.urgencia)
        .filter((o) => !f.categoriaId || o.categorias.some((c) => c.id === f.categoriaId))
        .filter((o) => !q || o.titulo.toLowerCase().includes(q) || String(o.numero).includes(q) || o.local.toLowerCase().includes(q))
        .sort(ordenar),
    );
  }
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]);
  return api.get<Ordem[]>(`/ordens?${qs}`);
}

const SITUACOES_MOCK: Record<SituacaoOrdens, (o: Ordem) => boolean> = {
  todos: () => true,
  urgentes: (o) => o.urgencia === "URGENTE" && o.status !== "CONCLUIDO" && o.status !== "CANCELADO",
  aguardando: (o) => o.status === "AGUARDANDO_APROVACAO",
  recebendo: (o) => o.status === "ABERTO",
  execucao: (o) => o.status === "EM_EXECUCAO",
  encerrados: (o) => o.status === "CONCLUIDO" || o.status === "CANCELADO",
};

/** Lista paginada no servidor (tela "Ordens de serviço"). */
/** Pagina no cliente uma lista completa (mock, ou API antiga que ainda devolve array). */
function paginarLocal(base: Ordem[], f: FiltroOrdensPaginado): PaginaOrdens {
  const { situacao = "todos", pagina, porPagina, categoriaId } = f;
  const filtradas = base
    .filter(SITUACOES_MOCK[situacao])
    .filter((o) => !categoriaId || o.categorias.some((c) => c.id === categoriaId));
  const contagens = Object.fromEntries(
    (Object.keys(SITUACOES_MOCK) as SituacaoOrdens[]).map((k) => [k, base.filter(SITUACOES_MOCK[k]).length]),
  ) as Record<SituacaoOrdens, number>;
  const prontas = base.filter((o) => (o.status === "ABERTO" && o.totalPropostas > 0) || o.status === "AGUARDANDO_APROVACAO").length;
  return {
    itens: filtradas.slice((pagina - 1) * porPagina, pagina * porPagina),
    total: filtradas.length,
    pagina,
    porPagina,
    contagens: { ...contagens, prontas },
  };
}

export async function listOrdensPaginada(f: FiltroOrdensPaginado): Promise<PaginaOrdens> {
  if (IS_MOCK) {
    const { busca, status, urgencia } = f;
    return paginarLocal(await listOrdens({ busca, status, urgencia }), f);
  }
  const qs = new URLSearchParams(
    Object.entries(f)
      .filter(([, v]) => v !== undefined && v !== "")
      .map(([k, v]) => [k, String(v)]),
  );
  const r = await api.get<PaginaOrdens | Ordem[]>(`/ordens?${qs}`);
  return Array.isArray(r) ? paginarLocal(r, f) : r;
}

export async function getOrdem(id: string): Promise<Ordem> {
  if (IS_MOCK) {
    await delay();
    const o = mock.ordens.find((x) => x.id === id);
    const me = meMock();
    if (!o) throw naoEncontrado("Ordem de serviço não encontrada.");
    if (me.perfil === "PRESTADOR") {
      const minha = o.propostas.find((p) => p.prestador.id === me.prestador?.id);
      const liberado = minha?.status === "ACEITA";
      return clone({
        ...o,
        propostas: [],
        minhaProposta: minha,
        // Antes de ser selecionado o prestador não vê o local exato nem o nome do condomínio.
        local: liberado ? o.local : "",
        condominio: liberado ? o.condominio : { ...o.condominio, nome: "", endereco: "", latitude: undefined, longitude: undefined, aprovador: null },
        comprovacoes: liberado ? o.comprovacoes : [],
        notasFiscais: liberado ? o.notasFiscais : [],
        comprovantesPagamento: liberado ? o.comprovantesPagamento : [],
        eventos: liberado ? o.eventos : [],
        localizacao: localizacaoMock(o.condominio, liberado),
      });
    }
    if (!escopoMock(o, me)) throw naoEncontrado("Ordem de serviço não encontrada.");
    return clone({ ...o, localizacao: localizacaoMock(o.condominio, true) });
  }
  return api.get<Ordem>(`/ordens/${id}`);
}

/** A ordem de serviço já existe quando os anexos sobem: se algum falhar, avisa em vez de dar erro (repetir duplicaria a ordem). */
export type OrdemCriada = Ordem & { anexosNaoEnviados?: { total: number; erro: unknown } };

export async function createOrdem(input: NovaOrdemInput): Promise<OrdemCriada> {
  if (IS_MOCK) {
    await delay(500);
    const me = meMock();
    const cats = mock.categorias.filter((c) => input.categoriaIds.includes(c.id));
    if (cats.length === 0) throw conflito("SEM_TIPO", "Escolha pelo menos um tipo de serviço.");
    if (cats.some((c) => !podeAbrirCategoria(me.perfil, c)))
      throw new ApiError(403, "TIPO_NAO_PERMITIDO", "Seu perfil não pode abrir ordens de serviço de um dos tipos escolhidos.");
    const n = Math.max(0, ...mock.ordens.map((x) => x.numero - 100)) + 1;
    const urgente = input.urgencia === "URGENTE";
    const nova: Ordem = {
      id: `os-${n}`,
      numero: 100 + n,
      condominio: mock.condominio(input.condominioId),
      categorias: cats,
      criadoPor: { id: me.id, nome: me.nome, perfil: me.perfil },
      titulo: input.titulo,
      descricao: input.descricao,
      local: input.local,
      urgencia: input.urgencia,
      status: "ABERTO",
      prazoPropostasAte: new Date(Date.now() + (urgente ? (input.prazoUrgenteHoras ?? 2) : 48) * 3_600_000).toISOString(),
      createdAt: new Date().toISOString(),
      fotos: input.fotos.map((_, i) => `mock-foto-${n}-${i}`),
      formularios: input.formularios.map((f, i) => anexoMock(f, "FORMULARIO", me.nome, i)),
      exigeNotaFiscal: input.exigeNotaFiscal,
      notasFiscais: [],
      comprovantesPagamento: [],
      comprovacoes: [],
      eventos: [mock.evento("ABERTO", `Aberta por ${me.nome}`, 0, true)],
      totalPropostas: 0,
      propostas: [],
    };
    mock.ordens.unshift(nova);
    return clone(nova);
  }
  const { fotos, formularios, ...campos } = input;
  const criada: OrdemCriada = await api.post<Ordem>("/ordens", campos);
  let falhas = 0;
  let erro: unknown;
  for (const [path, arquivos] of [["anexos", fotos], ["formularios", formularios]] as const) {
    for (const f of arquivos) {
      try {
        await enviarArquivos(`/ordens/${criada.id}/${path}`, [f]);
      } catch (e) {
        falhas++;
        erro ??= e;
      }
    }
  }
  if (falhas > 0) criada.anexosNaoEnviados = { total: falhas, erro };
  return criada;
}

type EventoMock = [TipoEvento, string, boolean?];

/** Aplica a mudança no store e registra o evento. `ev` em função quando o texto depende do estado antes da mudança. */
function mutar(id: string, fn: (o: Ordem) => void, ev?: EventoMock | ((o: Ordem) => EventoMock)) {
  const o = mock.ordens.find((x) => x.id === id);
  if (!o) throw naoEncontrado("Ordem de serviço não encontrada.");
  const evento = typeof ev === "function" ? ev(o) : ev;
  fn(o);
  o.totalPropostas = o.propostas.length;
  if (evento) o.eventos.push(mock.evento(evento[0], evento[1], 0, evento[2]));
  return clone(o);
}

const nomeProposta = (o: Ordem, pid: string) =>
  o.propostas.find((p) => p.id === pid)?.prestador.razaoSocial ?? "a proposta";
const nomeAprovador = (o: Ordem) => o.condominio.aprovador?.nome ?? "Administradora";

/** Administradora escolhe a proposta e transfere para quem aprova no condomínio. */
export async function transferirProposta(ordemId: string, propostaId: string) {
  if (!IS_MOCK) return api.post<Ordem>(`/ordens/${ordemId}/transferir`, { propostaId });
  await delay();
  return mutar(
    ordemId,
    (o) => {
      o.propostas.forEach((p) => {
        if (p.id === propostaId) p.status = "TRANSFERIDA";
        else if (p.status === "TRANSFERIDA") p.status = "ENVIADA";
      });
      o.status = "AGUARDANDO_APROVACAO";
    },
    (o) => ["TRANSFERIDA", `Administradora transferiu para aprovação de ${nomeAprovador(o)} a proposta de ${nomeProposta(o, propostaId)}`],
  );
}

/**
 * Aprovação final. Normalmente sai de AGUARDANDO_APROVACAO; quando quem aprova é a própria
 * administradora, ela aprova direto de ABERTO (não faz sentido transferir para si mesma).
 */
export async function aprovarProposta(ordemId: string, propostaId: string) {
  if (!IS_MOCK) return api.post<Ordem>(`/ordens/${ordemId}/aprovar`, { propostaId });
  await delay();
  const me = meMock();
  return mutar(
    ordemId,
    (o) => {
      if (!ehAprovador(me, o)) throw new ApiError(403, "NAO_E_APROVADOR", "Você não é quem aprova as propostas deste condomínio.");
      o.propostas.forEach((p) => {
        if (p.status === "CANCELADA") return;
        p.status = p.id === propostaId ? "ACEITA" : "RECUSADA";
      });
      o.status = "EM_EXECUCAO";
    },
    (o) => ["APROVADA", `${me.nome} aprovou a proposta de ${nomeProposta(o, propostaId)}`, true],
  );
}

/** Quem aprova reprova a proposta transferida: ela é recusada e a ordem de serviço volta para a administradora escolher outra. */
export async function reprovarProposta(ordemId: string, propostaId: string, motivo?: string) {
  if (!IS_MOCK) return api.post<Ordem>(`/ordens/${ordemId}/reprovar`, { propostaId, motivo });
  await delay();
  const me = meMock();
  return mutar(
    ordemId,
    (o) => {
      const p = o.propostas.find((x) => x.id === propostaId);
      if (!p || p.status !== "TRANSFERIDA")
        throw conflito("PROPOSTA_NAO_TRANSFERIDA", "Só dá para reprovar a proposta transferida para aprovação.");
      p.status = "RECUSADA";
      p.motivoRecusa = motivo;
      o.status = "ABERTO";
    },
    (o) => ["REPROVADA", `${me.nome} reprovou a proposta de ${nomeProposta(o, propostaId)}${motivo ? `: “${motivo}”` : ""}`, true],
  );
}

/** Conclusão exige o comprovante de pagamento e, se a ordem de serviço pedir, a nota fiscal já anexada pelo prestador. */
export async function concluirOrdem(id: string, comprovantes: File[]) {
  if (!IS_MOCK) {
    const body = new FormData();
    comprovantes.forEach((f) => body.append("comprovantes", f));
    return api.patch<Ordem>(`/ordens/${id}/concluir`, body);
  }
  await delay(500);
  const me = meMock();
  return mutar(
    id,
    (o) => {
      if (o.exigeNotaFiscal && o.notasFiscais.length === 0)
        throw conflito("NOTA_FISCAL_PENDENTE", "Esta ordem de serviço exige nota fiscal: o prestador ainda não anexou.");
      if (comprovantes.length === 0) throw conflito("PAGAMENTO_PENDENTE", "Anexe o comprovante de pagamento para concluir.");
      o.comprovantesPagamento.push(...comprovantes.map((f, i) => anexoMock(f, "PAGAMENTO", me.nome, i)));
      o.status = "CONCLUIDO";
    },
    ["CONCLUIDO", `Serviço concluído por ${me.nome}, com comprovante de pagamento`, true],
  );
}

export async function cancelarOrdem(id: string) {
  if (!IS_MOCK) return api.patch<Ordem>(`/ordens/${id}/cancelar`);
  await delay();
  return mutar(id, (o) => (o.status = "CANCELADO"), ["CANCELADO", "Ordem de serviço cancelada", true]);
}

export async function avaliarOrdem(id: string, nota: number, comentario?: string) {
  if (!IS_MOCK) return api.post<Ordem>(`/ordens/${id}/avaliacao`, { nota, comentario });
  await delay();
  return mutar(id, (o) => (o.avaliacao = { nota, comentario }), ["AVALIADO", `Prestador avaliado com nota ${nota}`]);
}

export async function getWhatsappUrl(ordemId: string): Promise<string> {
  if (!IS_MOCK) return (await api.get<{ url: string }>(`/ordens/${ordemId}/whatsapp`)).url;
  await delay(100);
  const o = mock.ordens.find((x) => x.id === ordemId)!;
  const aceita = o.propostas.find((p) => p.status === "ACEITA");
  const tel = aceita ? mock.prestadorCadastro(aceita.prestador.id).telefoneWhatsapp : "";
  const msg = `Olá! Sua proposta para a ordem de serviço #${o.numero} (${o.titulo}) foi aprovada. Podemos combinar o início do serviço?`;
  return `https://wa.me/${tel.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`;
}

// ── Histórico do prestador (tela de avaliação e detalhe do prestador) ──
export async function getHistoricoPrestador(prestadorId: string): Promise<HistoricoPrestador> {
  if (IS_MOCK) {
    await delay(150);
    return clone(mock.historicos[prestadorId]);
  }
  return api.get<HistoricoPrestador>(`/prestadores/${prestadorId}/historico`);
}

// ── Arquivos do prestador aprovado: comprovação (opcional) e nota fiscal ──
function anexarDoPrestador(ordemId: string, arquivos: File[], tipo: "COMPROVACAO" | "NOTA_FISCAL") {
  const forn = mock.prestadorCadastro(meMock().prestador!.id);
  mutar(ordemId, (o) => {
    arquivos.forEach((f, i) => {
      const a = anexoMock(f, tipo, forn.razaoSocial, i);
      if (tipo === "NOTA_FISCAL") {
        o.notasFiscais.push(a);
        o.eventos.push(mock.evento("NOTA_FISCAL_ENVIADA", `${forn.razaoSocial} anexou a nota fiscal "${f.name}"`, 0));
      } else {
        o.comprovacoes.push(a);
        o.eventos.push(mock.evento("COMPROVACAO_ENVIADA", `${forn.razaoSocial} enviou "${f.name}"`, 0));
      }
    });
  });
}

export async function enviarComprovacao(ordemId: string, arquivos: File[]): Promise<void> {
  if (!IS_MOCK) return enviarArquivos(`/ordens/${ordemId}/comprovacoes`, arquivos);
  await delay(600);
  anexarDoPrestador(ordemId, arquivos, "COMPROVACAO");
}

export async function enviarNotaFiscal(ordemId: string, arquivos: File[]): Promise<void> {
  if (!IS_MOCK) return enviarArquivos(`/ordens/${ordemId}/notas-fiscais`, arquivos);
  await delay(600);
  anexarDoPrestador(ordemId, arquivos, "NOTA_FISCAL");
}

// ── Mural / propostas (prestador) ──
export async function listMural(): Promise<Ordem[]> {
  if (IS_MOCK) {
    await delay();
    const me = meMock();
    const cats = me.prestador?.categoriaIds ?? [];
    return clone(
      mock.ordens
        .filter((o) => o.status === "ABERTO" && o.categorias.some((c) => cats.includes(c.id)))
        .map((o) => ({
          ...o,
          local: "",
          propostas: [],
          eventos: [],
          minhaProposta: o.propostas.find((p) => p.prestador.id === me.prestador?.id),
        }))
        .sort(ordenar),
    );
  }
  return api.get<Ordem[]>("/mural");
}

/** Ordens em que o prestador enviou proposta (qualquer situação). */
export async function listMinhasPropostas(): Promise<Ordem[]> {
  if (IS_MOCK) {
    await delay();
    const me = meMock();
    return clone(
      mock.ordens
        .map((o) => ({ o, minha: o.propostas.find((p) => p.prestador.id === me.prestador?.id) }))
        .filter((x) => x.minha)
        .map(({ o, minha }) => ({
          ...o,
          local: minha!.status === "ACEITA" ? o.local : "",
          propostas: [],
          eventos: [],
          minhaProposta: minha,
        })),
    );
  }
  return api.get<Ordem[]>("/propostas/minhas");
}

/** Cria ou atualiza a proposta do prestador (a API trata como upsert). Arquivos vão no mesmo envio. */
export async function enviarProposta(ordemId: string, input: NovaPropostaInput) {
  if (!IS_MOCK) {
    const body = new FormData();
    const { arquivos, ...campos } = input;
    Object.entries(campos).forEach(([k, v]) => v !== undefined && body.append(k, String(v)));
    arquivos.forEach((f) => body.append("arquivos", f));
    return api.post(`/ordens/${ordemId}/propostas`, body);
  }
  await delay(400);
  const forn = mock.resumoPrestador(meMock().prestador!.id);
  mutar(ordemId, (o) => {
    const existente = o.propostas.find((p) => p.prestador.id === forn.id);
    const jaTemArquivo = !!existente && existente.status !== "CANCELADA" && existente.arquivos.length > 0;
    if (o.formularios.length > 0 && !jaTemArquivo && input.arquivos.length === 0)
      throw conflito("FORMULARIO_OBRIGATORIO", "Esta ordem de serviço pede o formulário preenchido. Anexe o arquivo para enviar a proposta.");
    const dados = {
      valor: input.valor,
      disponivelEm: new Date(input.disponivelEm).toISOString(),
      tempoExecucaoHoras: input.tempoExecucaoHoras,
      observacao: input.observacao,
    };
    const novos = input.arquivos.map((f, i) => anexoMock(f, "PROPOSTA", forn.razaoSocial, i));
    if (existente) {
      Object.assign(existente, dados, { status: "ENVIADA" as const });
      existente.arquivos.push(...novos);
    } else {
      o.propostas.push({
        id: `p-${Date.now()}`,
        ordemId,
        prestador: forn,
        status: "ENVIADA",
        arquivos: novos,
        createdAt: new Date().toISOString(),
        ...dados,
      });
      o.eventos.push(mock.evento("PROPOSTA_RECEBIDA", `Proposta recebida de ${forn.razaoSocial}`, 0));
    }
  });
}

export async function cancelarProposta(ordemId: string, propostaId: string) {
  if (!IS_MOCK) return api.patch(`/propostas/${propostaId}/cancelar`);
  await delay();
  mutar(ordemId, (o) => {
    const p = o.propostas.find((x) => x.id === propostaId);
    if (p) p.status = "CANCELADA";
  });
}
