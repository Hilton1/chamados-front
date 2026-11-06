"use client";

// Clerk Protect (anti-robô "no meio do fluxo"): quando a tentativa volta com `protectCheck`
// (sign-up com `missing_fields: ["protect_check"]` ou sign-in em `needs_protect_check`),
// carregamos o script indicado pelo Clerk, rodamos o desafio e enviamos a prova com
// `submitProtectCheck()`. É o mesmo protocolo de `executeProtectCheck` do clerk-js
// (default export `(container, { token, uiHints, signal }) => Promise<proofToken>`),
// reimplementado aqui porque o helper do Clerk é interno.

/** Id do contêiner onde o desafio pode desenhar algo (as telas de auth incluem esta div). */
export const PROTECT_CONTAINER_ID = "clerk-protect-check";

type Desafio = { sdkUrl: string; token: string; uiHints?: Record<string, string> };
type ComProtecao = {
  readonly protectCheck: Desafio | null;
  submitProtectCheck: (p: { proofToken: string }) => Promise<{ error: unknown }>;
};

class ErroProtecao extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

function obterConteiner(): { el: HTMLDivElement; remover: () => void } {
  const existente = document.getElementById(PROTECT_CONTAINER_ID);
  if (existente instanceof HTMLDivElement) return { el: existente, remover: () => existente.replaceChildren() };
  const el = document.createElement("div");
  document.body.appendChild(el);
  return { el, remover: () => el.remove() };
}

async function executar(d: Desafio): Promise<string> {
  let url: URL;
  try {
    url = new URL(d.sdkUrl);
  } catch {
    throw new ErroProtecao("protect_check_invalid_sdk_url", "sdk_url inválida");
  }
  if (url.protocol !== "https:" || url.username || url.password)
    throw new ErroProtecao("protect_check_invalid_sdk_url", "sdk_url não é https");

  let mod: { default?: unknown };
  try {
    let timer: ReturnType<typeof setTimeout> | undefined;
    mod = await Promise.race([
      import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url.toString()),
      new Promise<never>((_, rej) => {
        timer = setTimeout(() => rej(new Error("timeout")), 60_000);
      }),
    ]).finally(() => clearTimeout(timer));
  } catch (e) {
    throw new ErroProtecao("protect_check_script_load_failed", `falha ao carregar o script: ${String(e)}`);
  }
  if (typeof mod.default !== "function")
    throw new ErroProtecao("protect_check_invalid_script", "script sem export default");

  const { el, remover } = obterConteiner();
  try {
    const run = mod.default as (c: HTMLDivElement, o: { token: string; uiHints?: Record<string, string> }) => Promise<string>;
    return await run(el, { token: d.token, uiHints: d.uiHints });
  } catch (e) {
    throw new ErroProtecao("protect_check_execution_failed", `desafio falhou: ${String(e)}`);
  } finally {
    remover();
  }
}

/**
 * Resolve todos os desafios pendentes (podem vir encadeados). Devolve `{ error }` no mesmo
 * formato da API "future"; nunca lança.
 */
export async function resolverProtecao(r: ComProtecao): Promise<{ error: unknown }> {
  try {
    for (let i = 0; i < 5; i++) {
      const desafio = r.protectCheck;
      if (!desafio) return { error: null };
      const proofToken = await executar(desafio);
      const { error } = await r.submitProtectCheck({ proofToken });
      if (error) return { error };
    }
    return r.protectCheck ? { error: new ErroProtecao("protect_check_execution_failed", "desafios demais") } : { error: null };
  } catch (e) {
    console.error("[clerk-protect]", e);
    return { error: e };
  }
}
