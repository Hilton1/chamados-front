import { lerPerfilAtivo } from "@/lib/contexto";
import { API_URL } from "@/lib/env";

/**
 * Classes de erro que a interface trata de forma diferente.
 * - `rede`: o fetch nem chegou a ter resposta (sem internet, ou a API no Render acordando: o 502 vem
 *   sem cabeçalho CORS e o navegador entrega só um TypeError).
 * - `indisponivel`: 502/503/504 que chegaram a ser lidos (servidor acordando ou fora do ar).
 */
export type TipoErro =
  | "rede"
  | "indisponivel"
  | "tempo"
  | "sessao"
  | "permissao"
  | "nao_encontrado"
  | "conflito"
  | "arquivo_grande"
  | "validacao"
  | "limite"
  | "servidor"
  | "desconhecido";

export interface ErroCampo {
  campo: string;
  mensagem: string;
}

/** Status 0 = não houve resposta HTTP (rede ou tempo esgotado). `message` já é o texto para o usuário. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public codigo: string,
    message: string,
    public campos: ErroCampo[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }

  get tipo(): TipoErro {
    return tipoDoStatus(this.status, this.codigo);
  }
}

function tipoDoStatus(status: number, codigo = ""): TipoErro {
  if (status === 0) return codigo === "TEMPO_ESGOTADO" ? "tempo" : "rede";
  if (status === 401) return "sessao";
  if (status === 403) return "permissao";
  if (status === 404) return "nao_encontrado";
  if (status === 409) return "conflito";
  if (status === 413) return "arquivo_grande";
  if (status === 400 || status === 422) return "validacao";
  if (status === 429) return "limite";
  if (status === 502 || status === 503 || status === 504) return "indisponivel";
  if (status >= 500) return "servidor";
  return "desconhecido";
}

// ───────────────────────── Mensagens ─────────────────────────

const offline = () => typeof navigator !== "undefined" && navigator.onLine === false;

export const MENSAGENS: Record<TipoErro, string> = {
  rede: "Não conseguimos falar com o servidor. Ele pode estar acordando (leva até 1 minuto); tente de novo em instantes.",
  indisponivel: "O servidor está acordando ou fora do ar no momento. Aguarde alguns segundos e tente de novo.",
  tempo: "O servidor demorou demais para responder. Ele pode estar acordando; tente de novo em instantes.",
  sessao: "Sua sessão expirou. Entre novamente para continuar.",
  permissao: "Seu perfil não tem acesso a esta ação.",
  nao_encontrado: "Não encontramos o que você procurava. Pode ter sido removido.",
  conflito: "Esta ação não pode ser feita agora. Atualize a página e confira a situação.",
  arquivo_grande: "O arquivo passa de 5 MB. Escolha um arquivo menor.",
  validacao: "Alguns dados não estão certos. Confira o formulário e tente de novo.",
  limite: "Muitas tentativas seguidas. Aguarde um minuto e tente de novo.",
  servidor: "Tivemos um problema no servidor. Tente de novo em instantes.",
  desconhecido: "Não foi possível concluir. Tente de novo.",
};

const SEM_INTERNET = "Você está sem internet. Confira sua conexão e tente de novo.";

/** Nomes legíveis dos campos que a API devolve em `campos[].campo` (caminho do Zod). */
const ROTULO_CAMPO: Record<string, string> = {
  nome: "Nome",
  email: "E-mail",
  telefone: "Telefone",
  celular: "Celular",
  documento: "CPF/CNPJ",
  cnpj: "CNPJ",
  razaoSocial: "Razão social",
  titulo: "Título",
  descricao: "Descrição",
  local: "Local",
  endereco: "Endereço",
  cidade: "Cidade",
  bairro: "Bairro",
  uf: "UF",
  cep: "CEP",
  valor: "Valor",
  disponivelEm: "Disponibilidade",
  prazoExecucao: "Prazo de execução",
  prazoExecucaoDias: "Prazo de execução",
  observacoes: "Observações",
  categoriaIds: "Tipos de serviço",
  condominioId: "Condomínio",
  urgencia: "Urgência",
  prazoUrgenteHoras: "Prazo de propostas",
  nota: "Nota",
  comentario: "Comentário",
  motivo: "Motivo",
  vinculos: "Vínculos",
  perfil: "Perfil",
  latitude: "Latitude",
  longitude: "Longitude",
  aprovadorId: "Quem aprova",
};

export const rotuloCampo = (campo: string) => {
  const raiz = campo.split(".").find((p) => Number.isNaN(Number(p))) ?? campo;
  return ROTULO_CAMPO[raiz] ?? ROTULO_CAMPO[campo.split(".").pop() ?? ""] ?? raiz;
};

/** O Zod do back usa as mensagens padrão (em inglês) em boa parte dos campos: troca por português. */
function traduzirCampo(msg: string): string {
  const m = msg.trim();
  if (!/\b(invalid|expected|received|too (small|big)|required|must|characters?|string|number|array|nonempty)\b/i.test(m))
    return m; // já veio em português (mensagem própria do schema)
  if (/too small/i.test(m)) return /array|items?/i.test(m) ? "escolha pelo menos um" : "muito curto";
  if (/too big/i.test(m)) return /array|items?/i.test(m) ? "itens demais" : "muito longo";
  if (/received undefined|required/i.test(m)) return "obrigatório";
  if (/email/i.test(m)) return "e-mail inválido";
  return "valor inválido";
}

/** Códigos cujo texto da API é técnico demais para mostrar. */
const CODIGOS_TECNICOS = /^(ROTA_NAO_ENCONTRADA|ERRO_INTERNO|ERRO|LIMIT_.*)$/;

function montarErro(status: number, corpo: unknown): ApiError {
  const erro = (corpo as { erro?: { codigo?: unknown; mensagem?: unknown; campos?: unknown } } | null)?.erro;
  const codigo = typeof erro?.codigo === "string" ? erro.codigo : "ERRO";
  const mensagemApi = typeof erro?.mensagem === "string" ? erro.mensagem.trim() : "";
  const campos: ErroCampo[] = Array.isArray(erro?.campos)
    ? (erro.campos as unknown[])
        .filter((c): c is ErroCampo => !!c && typeof (c as ErroCampo).campo === "string")
        .map((c) => ({ campo: c.campo, mensagem: traduzirCampo(String(c.mensagem ?? "")) }))
    : [];
  const tipo = tipoDoStatus(status, codigo);

  let mensagem: string;
  if (tipo === "validacao" && campos.length > 0) {
    const semPonto = (t: string) => t.replace(/[.!]+$/, "");
    if (campos.length === 1) {
      const [c] = campos;
      mensagem = `${rotuloCampo(c.campo)}: ${semPonto(c.mensagem)}.`;
    } else {
      const lista = campos.slice(0, 3).map((c) => `${rotuloCampo(c.campo)} (${semPonto(c.mensagem)})`);
      mensagem = `Confira os campos: ${lista.join(", ")}${campos.length > 3 ? "…" : "."}`;
    }
  } else if (tipo === "rede" || tipo === "tempo" || tipo === "indisponivel" || tipo === "servidor" || tipo === "limite") {
    mensagem = MENSAGENS[tipo]; // corpo pode ser HTML do Render/proxy
  } else if (mensagemApi && !CODIGOS_TECNICOS.test(codigo) && mensagemApi !== "Dados inválidos.") {
    mensagem = mensagemApi;
  } else if (tipo === "validacao" && codigo.startsWith("LIMIT_")) {
    mensagem = "Arquivo não aceito. Envie um arquivo por vez, de até 5 MB.";
  } else {
    mensagem = MENSAGENS[tipo];
  }
  return new ApiError(status, codigo, mensagem, campos);
}

/**
 * Texto amigável para qualquer erro que chegue a uma tela (ApiError, TypeError de rede, erro
 * inesperado do mock…). Nunca devolve mensagem técnica ou em inglês.
 */
export function mensagemErro(e: unknown, padrao = MENSAGENS.desconhecido): string {
  if (!e) return padrao;
  if (e instanceof ApiError) {
    if (e.tipo === "rede" && offline()) return SEM_INTERNET;
    return e.message || MENSAGENS[e.tipo];
  }
  if (e instanceof TypeError && /fetch|network|load failed/i.test(e.message)) return offline() ? SEM_INTERNET : MENSAGENS.rede;
  if (e instanceof DOMException && (e.name === "AbortError" || e.name === "TimeoutError")) return MENSAGENS.tempo;
  return padrao;
}

/** Tipo do erro (para decidir a tela: "não encontrada", "sem acesso", "tentar de novo"…). */
export function tipoErro(e: unknown): TipoErro {
  if (e instanceof ApiError) return e.tipo;
  if (e instanceof TypeError) return "rede";
  return "desconhecido";
}

/** Falhas que melhoram sozinhas tentando de novo (rede, tempo, servidor acordando). */
export const ehTransitorio = (e: unknown) => ["rede", "tempo", "indisponivel"].includes(tipoErro(e));

/** Erros de campo da API, por nome do campo (raiz do caminho), para `setError` do react-hook-form. */
export function errosDeCampo(e: unknown): Record<string, string> {
  if (!(e instanceof ApiError)) return {};
  const r: Record<string, string> = {};
  for (const c of e.campos) {
    const raiz = c.campo.split(".")[0];
    if (raiz && !r[raiz]) r[raiz] = c.mensagem.charAt(0).toUpperCase() + c.mensagem.slice(1).replace(/[.!]+$/, "") + ".";
  }
  return r;
}

// ───────────────────────── Sessão ─────────────────────────

type TokenGetter = (opts?: { renovar?: boolean }) => Promise<string | null>;
let getToken: TokenGetter = async () => null;
let aoExpirarSessao: () => void = () => {};

/** Registrado uma vez pelo ApiAuthBridge (components/providers.tsx). */
export const setTokenGetter = (fn: TokenGetter) => {
  getToken = fn;
};

/** Chamado quando a API recusa o token mesmo depois de renová-lo (sessão expirada). */
export const setAoExpirarSessao = (fn: () => void) => {
  aoExpirarSessao = fn;
};

// ───────────────────────── Requisição ─────────────────────────

/** GET espera até 30 s (a API acordando segura a conexão); envio de arquivo no 4G pode demorar mais. */
const TEMPO_GET_MS = 30_000;
const TEMPO_ENVIO_MS = 90_000;
/** Esperas entre tentativas de GET; somadas aos tempos de resposta cobrem o ~1 min do Render acordando. */
const ESPERAS_MS = [1_500, 3_000, 6_000, 10_000, 15_000];
const ORCAMENTO_GET_MS = 80_000;

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function tentar(url: string, init: RequestInit, tempoMs: number): Promise<Response> {
  const ctrl = new AbortController();
  let esgotou = false;
  const timer = setTimeout(() => {
    esgotou = true;
    ctrl.abort();
  }, tempoMs);
  const externo = init.signal;
  const repassar = () => ctrl.abort();
  externo?.addEventListener("abort", repassar);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } catch (e) {
    if (esgotou) throw new ApiError(0, "TEMPO_ESGOTADO", MENSAGENS.tempo);
    if (externo?.aborted) throw e; // cancelado por quem pediu (ex.: TanStack Query): não é erro de tela
    throw new ApiError(0, "SEM_CONEXAO", offline() ? SEM_INTERNET : MENSAGENS.rede);
  } finally {
    clearTimeout(timer);
    externo?.removeEventListener("abort", repassar);
  }
}

async function cabecalhos(init: RequestInit, renovar = false) {
  const token = await getToken(renovar ? { renovar } : undefined).catch(() => null);
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const perfil = lerPerfilAtivo();
  if (perfil) headers.set("X-Perfil", perfil); // escopo das listagens (ver lib/contexto.ts)
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  return headers;
}

function soIdInvalido(corpo: unknown) {
  const campos = (corpo as { erro?: { campos?: unknown } } | null)?.erro?.campos;
  return Array.isArray(campos) && campos.length > 0 && campos.every((c) => (c as ErroCampo | null)?.campo === "id");
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = `${API_URL}/api${path}`;
  const idempotente = !init.method || init.method === "GET";
  const tempo = idempotente ? TEMPO_GET_MS : TEMPO_ENVIO_MS;
  const inicio = Date.now();
  let renovouToken = false;

  for (let tentativa = 0; ; tentativa++) {
    let res: Response;
    try {
      res = await tentar(url, { ...init, headers: await cabecalhos(init, renovouToken) }, tempo);
    } catch (e) {
      // Só repete GET: um POST que caiu no meio pode já ter sido gravado.
      const espera = ESPERAS_MS[tentativa];
      if (idempotente && e instanceof ApiError && espera !== undefined && Date.now() - inicio + espera < ORCAMENTO_GET_MS) {
        await esperar(espera);
        continue;
      }
      throw e;
    }

    if (res.ok) {
      if (res.status === 204) return undefined as T;
      return (await res.json().catch(() => {
        throw new ApiError(res.status, "RESPOSTA_INVALIDA", MENSAGENS.servidor);
      })) as T;
    }

    // Token velho em cache: renova uma vez antes de dar a sessão por expirada.
    if (res.status === 401 && !renovouToken) {
      renovouToken = true;
      continue;
    }

    const espera = ESPERAS_MS[tentativa];
    if (
      idempotente &&
      [502, 503, 504].includes(res.status) &&
      espera !== undefined &&
      Date.now() - inicio + espera < ORCAMENTO_GET_MS
    ) {
      await esperar(espera);
      continue;
    }

    const corpo = await res.json().catch(() => null); // 502 do Render vem em HTML
    // GET com identificador malformado na URL (link digitado errado): para a tela é "não encontrado".
    const erro = idempotente && res.status === 400 && soIdInvalido(corpo) ? montarErro(404, null) : montarErro(res.status, corpo);
    if (res.status === 401) aoExpirarSessao();
    throw erro;
  }
}

const corpoDe = (body: unknown) =>
  body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined;

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>(path, { signal }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: "POST", body: corpoDe(body) }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: "PATCH", body: corpoDe(body) }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: "PUT", body: corpoDe(body) }),
};
