/**
 * Modo mock: roda o front sem Clerk e sem API (dados em memória).
 *
 * - Desenvolvimento: `NEXT_PUBLIC_MOCK=true`. Ignorado em build de produção, para que um deploy
 *   real nunca pule a autenticação por engano.
 * - Demonstração publicada (ex.: Vercel para mostrar à PO): `NEXT_PUBLIC_DEMO=true`. É a única forma de
 *   ligar o mock em produção. Mostra uma faixa "Modo demonstração" e deixa qualquer pessoa com o link
 *   entrar sem login — use só com dados fictícios e nunca junto das chaves do Clerk de produção.
 */
export const IS_DEMO = process.env.NEXT_PUBLIC_DEMO === "true";

export const IS_MOCK =
  IS_DEMO ||
  (process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_MOCK === "true");

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333";
