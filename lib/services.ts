// Camada de acesso a dados. Em modo mock usa o store em memória; caso contrário chama a API.
// As telas só conhecem estas funções — trocar mock por API não exige mexer nelas.
import { api, ApiError } from "@/lib/api";
import { IS_MOCK } from "@/lib/env";
import * as mock from "@/lib/mocks/store";
import type {
  Anexo,
  CadastroFornecedorInput,
  Categoria,
  Chamado,
  Condominio,
  FiltroChamados,
  HistoricoFornecedor,
  Localizacao,
  Me,
  NovaPropostaInput,
  NovoChamadoInput,
  Perfil,
  TipoEvento,
} from "@/types";

const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const clone = <T>(v: T): T => structuredClone(v);

export const MOCK_PERFIL_KEY = "mock:perfil";
const perfilMock = (): Perfil => {
  try {
    return (localStorage.getItem(MOCK_PERFIL_KEY) as Perfil) || "ADMIN";
  } catch {
    return "ADMIN";
  }
};

// ── Me ──
export async function getMe(): Promise<Me> {
  if (IS_MOCK) {
    await delay(100);
    return clone(mock.usuariosMock[perfilMock()]);
  }
  return api.get<Me>("/me");
}

// ── Categorias ──
export async function listCategorias(): Promise<Categoria[]> {
  if (IS_MOCK) return clone(mock.categorias);
  return api.get<Categoria[]>("/categorias");
}

// ── Chamados ──
function escopoMock(c: Chamado, me: Me) {
  if (me.perfil === "ADMIN") return true;
  if (me.perfil === "ZELADOR") return c.criadoPor.id === me.id;
  return me.condominios.some((x) => x.id === c.condominio.id);
}

const ordemUrgencia = (c: Chamado) => (c.urgencia === "URGENTE" ? 0 : 1);
const ordenar = (a: Chamado, b: Chamado) =>
  ordemUrgencia(a) - ordemUrgencia(b) ||
  +new Date(b.createdAt) - +new Date(a.createdAt);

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

export async function listChamados(f: FiltroChamados = {}): Promise<Chamado[]> {
  if (IS_MOCK) {
    await delay();
    const me = mock.usuariosMock[perfilMock()];
    const q = f.busca?.trim().toLowerCase();
    return clone(
      mock.chamados
        .filter((c) => escopoMock(c, me))
        .filter((c) => !f.status || c.status === f.status)
        .filter((c) => !f.urgencia || c.urgencia === f.urgencia)
        .filter(
          (c) =>
            !q ||
            c.titulo.toLowerCase().includes(q) ||
            String(c.numero).includes(q) ||
            c.local.toLowerCase().includes(q),
        )
        .sort(ordenar),
    );
  }
  const qs = new URLSearchParams(
    Object.entries(f).filter(([, v]) => v) as [string, string][],
  );
  return api.get<Chamado[]>(`/chamados?${qs}`);
}

export async function getChamado(id: string): Promise<Chamado> {
  if (IS_MOCK) {
    await delay();
    const c = mock.chamados.find((x) => x.id === id);
    if (!c) throw new ApiError(404, "NAO_ENCONTRADO", "Chamado não encontrado.");
    const me = mock.usuariosMock[perfilMock()];
    if (me.perfil === "FORNECEDOR") {
      const minha = c.propostas.find((p) => p.fornecedor.id === me.fornecedor?.id);
      const liberado = minha?.status === "ACEITA";
      return clone({
        ...c,
        propostas: [],
        minhaProposta: minha,
        // Antes de ser selecionado o fornecedor não vê o local exato nem o nome do condomínio.
        local: liberado ? c.local : "",
        condominio: liberado ? c.condominio : { ...c.condominio, nome: "", endereco: "", latitude: undefined, longitude: undefined },
        comprovacoes: liberado ? c.comprovacoes : [],
        eventos: liberado ? c.eventos : [],
        localizacao: localizacaoMock(c.condominio, liberado),
      });
    }
    return clone({ ...c, localizacao: localizacaoMock(c.condominio, true) });
  }
  return api.get<Chamado>(`/chamados/${id}`);
}

export async function createChamado(input: NovoChamadoInput): Promise<Chamado> {
  if (IS_MOCK) {
    await delay(500);
    const me = mock.usuariosMock[perfilMock()];
    const n = mock.chamados.length + 1;
    const urgente = input.urgencia === "URGENTE";
    const novo: Chamado = {
      id: `ch-${n}`,
      numero: 100 + n,
      condominio: mock.condominios.find((c) => c.id === input.condominioId)!,
      categoria: mock.categorias.find((c) => c.id === input.categoriaId)!,
      criadoPor: { id: me.id, nome: me.nome, perfil: me.perfil },
      titulo: input.titulo,
      descricao: input.descricao,
      local: input.local,
      urgencia: input.urgencia,
      status: "ABERTO",
      prazoPropostasAte: new Date(
        Date.now() + (urgente ? (input.prazoUrgenteHoras ?? 2) : 48) * 3_600_000,
      ).toISOString(),
      createdAt: new Date().toISOString(),
      fotos: input.fotos.map((_, i) => `mock-foto-${n}-${i}`),
      comprovacoes: [],
      eventos: [mock.evento("ABERTO", `Aberto por ${me.nome}`, 0, true)],
      totalPropostas: 0,
      propostas: [],
    };
    mock.chamados.unshift(novo);
    return clone(novo);
  }
  const { fotos, ...campos } = input;
  const criado = await api.post<Chamado>("/chamados", campos);
  // Upload das fotos: 1 requisição por arquivo (limite 5 MB cada; ver back).
  for (const f of fotos) {
    const body = new FormData();
    body.append("arquivo", f);
    await api.post(`/chamados/${criado.id}/anexos`, body);
  }
  return criado;
}

function mutar(id: string, fn: (c: Chamado) => void, ev?: [TipoEvento, string, boolean?]) {
  const c = mock.chamados.find((x) => x.id === id);
  if (!c) throw new ApiError(404, "NAO_ENCONTRADO", "Chamado não encontrado.");
  fn(c);
  c.totalPropostas = c.propostas.length;
  if (ev) c.eventos.push(mock.evento(ev[0], ev[1], 0, ev[2]));
  return clone(c);
}

const nomeProposta = (c: Chamado, pid: string) =>
  c.propostas.find((p) => p.id === pid)?.fornecedor.razaoSocial ?? "a proposta";

export async function indicarProposta(chamadoId: string, propostaId: string) {
  if (!IS_MOCK) return api.post<Chamado>(`/chamados/${chamadoId}/indicar`, { propostaId });
  await delay();
  let quem = "";
  return mutar(
    chamadoId,
    (c) => {
      quem = nomeProposta(c, propostaId);
      c.propostas.forEach((p) => {
        if (p.id === propostaId) p.status = "INDICADA";
        else if (p.status === "INDICADA") p.status = "ENVIADA";
      });
      c.status = "AGUARDANDO_APROVACAO";
    },
    ["INDICADA", `Administradora indicou a proposta de ${quem || "um fornecedor"}`],
  );
}

export async function aprovarProposta(chamadoId: string, propostaId: string) {
  if (!IS_MOCK) return api.post<Chamado>(`/chamados/${chamadoId}/aprovar`, { propostaId });
  await delay();
  return mutar(
    chamadoId,
    (c) => {
      c.propostas.forEach((p) => {
        if (p.status === "CANCELADA") return;
        p.status = p.id === propostaId ? "ACEITA" : "RECUSADA";
      });
      c.status = "EM_EXECUCAO";
    },
    ["APROVADA", "Síndico aprovou a proposta", true],
  );
}

export async function concluirChamado(id: string) {
  if (!IS_MOCK) return api.patch<Chamado>(`/chamados/${id}/concluir`);
  await delay();
  return mutar(id, (c) => (c.status = "CONCLUIDO"), ["CONCLUIDO", "Serviço concluído", true]);
}

export async function cancelarChamado(id: string) {
  if (!IS_MOCK) return api.patch<Chamado>(`/chamados/${id}/cancelar`);
  await delay();
  return mutar(id, (c) => (c.status = "CANCELADO"), ["CANCELADO", "Chamado cancelado", true]);
}

export async function avaliarChamado(id: string, nota: number, comentario?: string) {
  if (!IS_MOCK) return api.post<Chamado>(`/chamados/${id}/avaliacao`, { nota, comentario });
  await delay();
  return mutar(id, (c) => (c.avaliacao = { nota, comentario }), ["AVALIADO", `Fornecedor avaliado com nota ${nota}`]);
}

export async function getWhatsappUrl(chamadoId: string): Promise<string> {
  if (!IS_MOCK) return (await api.get<{ url: string }>(`/chamados/${chamadoId}/whatsapp`)).url;
  await delay(100);
  const c = mock.chamados.find((x) => x.id === chamadoId)!;
  const aceita = c.propostas.find((p) => p.status === "ACEITA");
  const tel = aceita ? mock.fornecedores[aceita.fornecedor.id].telefone : "";
  const msg = `Olá! Sua proposta para o chamado #${c.numero} (${c.titulo}) foi aprovada. Podemos combinar o início do serviço?`;
  return `https://wa.me/${tel}?text=${encodeURIComponent(msg)}`;
}

// ── Histórico do fornecedor (tela de avaliação) ──
export async function getHistoricoFornecedor(fornecedorId: string): Promise<HistoricoFornecedor> {
  if (IS_MOCK) {
    await delay(150);
    return clone(mock.historicos[fornecedorId]);
  }
  return api.get<HistoricoFornecedor>(`/fornecedores/${fornecedorId}/historico`);
}

// ── Comprovação do serviço (opcional, por quem atendeu) ──
export const COMPROVACAO_TIPOS = ["image/jpeg", "image/png", "application/pdf"];
export const COMPROVACAO_MAX_BYTES = 5 * 1024 * 1024;

export async function enviarComprovacao(chamadoId: string, arquivos: File[]): Promise<void> {
  if (!IS_MOCK) {
    for (const f of arquivos) {
      const body = new FormData();
      body.append("arquivo", f);
      await api.post(`/chamados/${chamadoId}/comprovacoes`, body);
    }
    return;
  }
  await delay(600);
  const me = mock.usuariosMock[perfilMock()];
  const forn = mock.fornecedores[me.fornecedor!.id];
  mutar(chamadoId, (c) => {
    arquivos.forEach((f, i) => {
      const a: Anexo = {
        id: `a-${Date.now()}-${i}`,
        nome: f.name,
        mime: f.type,
        tamanhoBytes: f.size,
        tipo: "COMPROVACAO",
        enviadoPor: forn.razaoSocial,
        createdAt: new Date().toISOString(),
        url: URL.createObjectURL(f),
      };
      c.comprovacoes.push(a);
      c.eventos.push(mock.evento("COMPROVACAO_ENVIADA", `${forn.razaoSocial} enviou "${f.name}"`, 0));
    });
  });
}

// ── Mural / propostas (fornecedor) ──
export async function listMural(): Promise<Chamado[]> {
  if (IS_MOCK) {
    await delay();
    const me = mock.usuariosMock[perfilMock()];
    const cats = me.fornecedor?.categoriaIds ?? [];
    return clone(
      mock.chamados
        .filter((c) => c.status === "ABERTO" && cats.includes(c.categoria.id))
        .map((c) => ({
          ...c,
          local: "",
          propostas: [],
          eventos: [],
          minhaProposta: c.propostas.find((p) => p.fornecedor.id === me.fornecedor?.id),
        }))
        .sort(ordenar),
    );
  }
  return api.get<Chamado[]>("/mural");
}

/** Chamados em que o fornecedor enviou proposta (qualquer situação). */
export async function listMinhasPropostas(): Promise<Chamado[]> {
  if (IS_MOCK) {
    await delay();
    const me = mock.usuariosMock[perfilMock()];
    return clone(
      mock.chamados
        .map((c) => ({ c, minha: c.propostas.find((p) => p.fornecedor.id === me.fornecedor?.id) }))
        .filter((x) => x.minha)
        .map(({ c, minha }) => ({
          ...c,
          local: minha!.status === "ACEITA" ? c.local : "",
          propostas: [],
          eventos: [],
          minhaProposta: minha,
        })),
    );
  }
  return api.get<Chamado[]>("/propostas/minhas");
}

export async function enviarProposta(chamadoId: string, input: NovaPropostaInput) {
  if (!IS_MOCK) return api.post(`/chamados/${chamadoId}/propostas`, input);
  await delay(400);
  const me = mock.usuariosMock[perfilMock()];
  const forn = mock.fornecedores[me.fornecedor!.id];
  mutar(chamadoId, (c) => {
    const existente = c.propostas.find((p) => p.fornecedor.id === forn.id);
    const dados = {
      valor: input.valor,
      disponivelEm: new Date(input.disponivelEm).toISOString(),
      tempoExecucaoHoras: input.tempoExecucaoHoras,
      observacao: input.observacao,
    };
    if (existente) Object.assign(existente, dados, { status: "ENVIADA" as const });
    else {
      c.propostas.push({
        id: `p-${Date.now()}`,
        chamadoId,
        fornecedor: forn,
        status: "ENVIADA",
        createdAt: new Date().toISOString(),
        ...dados,
      });
      c.eventos.push(mock.evento("PROPOSTA_RECEBIDA", `Proposta recebida de ${forn.razaoSocial}`, 0));
    }
  });
}

export async function cancelarProposta(chamadoId: string, propostaId: string) {
  if (!IS_MOCK) return api.patch(`/propostas/${propostaId}/cancelar`);
  await delay();
  mutar(chamadoId, (c) => {
    const p = c.propostas.find((x) => x.id === propostaId);
    if (p) p.status = "CANCELADA";
  });
}

// ── Cadastro do fornecedor ──
export async function cadastrarFornecedor(input: CadastroFornecedorInput) {
  if (!IS_MOCK) return api.post("/fornecedores/cadastro", input);
  await delay(500);
}
