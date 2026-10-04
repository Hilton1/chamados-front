import { lerPerfilAtivo } from "@/lib/contexto";
import { API_URL } from "@/lib/env";

export class ApiError extends Error {
  constructor(
    public status: number,
    public codigo: string,
    message: string,
  ) {
    super(message);
  }
}

type TokenGetter = () => Promise<string | null>;
let getToken: TokenGetter = async () => null;

/** Registrado uma vez pelo ApiAuthBridge (components/providers.tsx). */
export const setTokenGetter = (fn: TokenGetter) => {
  getToken = fn;
};

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const perfil = lerPerfilAtivo();
  if (perfil) headers.set("X-Perfil", perfil); // escopo das listagens (ver lib/contexto.ts)
  if (init.body && !(init.body instanceof FormData))
    headers.set("Content-Type", "application/json");

  const res = await fetch(`${API_URL}/api${path}`, { ...init, headers });
  if (!res.ok) {
    // Formato da API: { erro: { codigo, mensagem } }
    const body = await res.json().catch(() => null);
    throw new ApiError(
      res.status,
      body?.erro?.codigo ?? "ERRO",
      body?.erro?.mensagem ?? "Não foi possível completar a operação.",
    );
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "POST",
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "PATCH",
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PUT", body: body ? JSON.stringify(body) : undefined }),
};
