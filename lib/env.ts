// Modo mock: roda o front sem Clerk e sem API (dados em memória).
// Só é honrado fora de produção — um build de produção nunca ignora a autenticação.
export const IS_MOCK =
  process.env.NODE_ENV !== "production" &&
  process.env.NEXT_PUBLIC_MOCK === "true";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333";
