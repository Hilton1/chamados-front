// O Clerk devolve mensagens em inglês; traduzimos pelo código. Detalhes técnicos só no console.

const MENSAGENS: Record<string, string> = {
  // Login
  form_identifier_not_found: "Não encontramos uma conta com esse e-mail. Crie sua conta.",
  form_password_incorrect: "Senha incorreta. Confira e tente novamente.",
  form_password_or_identifier_incorrect: "E-mail ou senha incorretos. Confira e tente novamente.",
  strategy_for_user_invalid: "Essa conta não usa senha. Entre com o botão “Continuar com Google”.",
  user_locked: "Sua conta foi bloqueada temporariamente por excesso de tentativas. Tente mais tarde.",
  user_banned: "Esta conta está bloqueada. Fale com a administradora.",
  // Cadastro
  form_identifier_exists: "Já existe uma conta com esse e-mail. Entre com ela.",
  form_password_pwned: "Essa senha apareceu em vazamentos de dados na internet. Escolha outra.",
  form_password_length_too_long: "A senha é longa demais. Use uma senha mais curta.",
  form_password_size_in_bytes_exceeded: "A senha é longa demais. Use uma senha mais curta.",
  form_password_not_strong_enough: "Essa senha é fácil de adivinhar. Escolha uma senha mais forte.",
  form_password_validation_failed: "A senha não atende aos requisitos. Use uma senha mais longa e tente novamente.",
  not_allowed_to_sign_up: "Novos cadastros não estão liberados. Fale com a administradora.",
  sign_up_mode_restricted: "Novos cadastros não estão liberados. Fale com a administradora.",
  not_allowed_access: "Esse e-mail não tem permissão para acessar. Fale com a administradora.",
  form_email_address_blocked: "Esse e-mail não é aceito. Use outro endereço.",
  // Código por e-mail
  form_code_incorrect: "Código incorreto. Confira e tente novamente.",
  verification_expired: "O código expirou. Toque em “Reenviar código” para receber outro.",
  verification_failed: "Não foi possível verificar o código. Toque em “Reenviar código” para receber outro.",
  verification_already_verified: "Esse e-mail já foi confirmado. Volte e entre na sua conta.",
  // Google
  oauth_access_denied: "O acesso pelo Google foi cancelado. Tente novamente quando quiser.",
  external_account_exists: "Essa conta Google já está ligada a outro usuário. Entre com e-mail e senha.",
  external_account_not_found: "Não encontramos uma conta ligada a esse Google. Crie sua conta.",
  oauth_callback_invalid: "O retorno do Google falhou. Tente novamente.",
  // Formulário
  form_param_format_invalid: "Confira os dados informados.",
  form_param_nil: "Preencha todos os campos.",
  form_param_missing: "Preencha todos os campos.",
  form_param_max_length_exceeded: "Um dos campos está longo demais. Confira os dados.",
  // Sessão e tentativa
  session_exists: "Você já está conectado.",
  identifier_already_signed_in: "Você já está conectado.",
  sign_in_expired: "A tentativa de login expirou. Comece de novo.",
  sign_up_expired: "A tentativa de cadastro expirou. Comece de novo.",
  client_state_invalid: "A tentativa expirou. Comece de novo.",
  resource_not_found: "A tentativa expirou. Comece de novo.",
  too_many_requests: "Muitas tentativas seguidas. Aguarde um minuto e tente novamente.",
  // Anti-robô (CAPTCHA e Clerk Protect)
  captcha_invalid: "Não conseguimos confirmar que você não é um robô. Recarregue a página e tente novamente.",
  captcha_unavailable: "A verificação anti-robô não carregou. Desative bloqueadores de anúncio e recarregue a página.",
  captcha_missing_token: "A verificação anti-robô não carregou. Desative bloqueadores de anúncio e recarregue a página.",
  protect_check_script_load_failed: "A verificação de segurança não carregou. Desative bloqueadores de anúncio e recarregue a página.",
  protect_check_invalid_sdk_url: "Não conseguimos concluir a verificação de segurança. Recarregue a página e tente novamente.",
  protect_check_invalid_script: "Não conseguimos concluir a verificação de segurança. Recarregue a página e tente novamente.",
  protect_check_execution_failed: "Não conseguimos concluir a verificação de segurança. Recarregue a página e tente novamente.",
  protect_check_aborted: "A verificação de segurança foi interrompida. Tente novamente.",
  // Rede / Clerk indisponível
  network_error: "Sem conexão com o servidor de login. Verifique sua internet e tente novamente.",
  clerk_offline: "Você parece estar sem internet. Verifique a conexão e tente novamente.",
  clerk_not_loaded: "O login ainda está carregando. Aguarde um instante e tente novamente.",
};

export const ERRO_GENERICO = "Não foi possível concluir. Tente novamente.";

/** Códigos para os quais a resposta certa é ir para o início (a pessoa já tem sessão). */
const JA_CONECTADO = new Set(["session_exists", "identifier_already_signed_in"]);

type ErroApi = { code?: string; message?: string; longMessage?: string; meta?: { paramName?: string } };
type ErroClerk = ErroApi & { errors?: ErroApi[]; name?: string };

/** Lista de códigos do erro: `errors[i].code` (ClerkAPIResponseError) e `code` (ClerkError/ClerkRuntimeError). */
export function codigosClerk(e: unknown): string[] {
  if (!e || typeof e !== "object") return [];
  const err = e as ErroClerk;
  const lista = [...(Array.isArray(err.errors) ? err.errors.map((x) => x?.code) : []), err.code];
  return lista.filter((c): c is string => typeof c === "string" && c.length > 0);
}

export function temCodigo(e: unknown, ...codigos: string[]) {
  return codigosClerk(e).some((c) => codigos.includes(c));
}

export function jaConectado(e: unknown) {
  return codigosClerk(e).some((c) => JA_CONECTADO.has(c));
}

function primeiroErro(e: unknown): ErroApi | undefined {
  if (!e || typeof e !== "object") return undefined;
  const err = e as ErroClerk;
  return err.errors?.[0] ?? err;
}

/** Falha de rede (fetch rejeitado) ou SDK do Clerk ainda não carregado. */
function falhaDeRede(e: unknown) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return MENSAGENS.clerk_offline;
  const msg = e instanceof Error ? e.message : typeof e === "string" ? e : "";
  if (/failed to fetch|networkerror|network request failed|load failed/i.test(msg)) return MENSAGENS.network_error;
  if (/not loaded|clerk.*(load|ready)|isLoaded/i.test(msg)) return MENSAGENS.clerk_not_loaded;
  return null;
}

/** Mensagem em português para qualquer erro do Clerk (devolvido em `{ error }` ou lançado). */
export function mensagemClerk(e: unknown): string {
  if (!e) return ERRO_GENERICO;
  const codigos = codigosClerk(e);
  const det = primeiroErro(e);

  if (codigos.includes("form_password_length_too_short")) {
    // O mínimo é configurado no painel do Clerk; lemos o número da própria mensagem, se vier.
    const n = (det?.longMessage ?? det?.message ?? "").match(/(\d+)/)?.[1];
    return n ? `A senha precisa ter pelo menos ${n} caracteres.` : "A senha é curta demais. Use uma senha mais longa.";
  }
  if (codigos.includes("form_param_format_invalid") && /email/i.test(det?.meta?.paramName ?? "")) {
    return "Informe um e-mail válido.";
  }

  const conhecido = codigos.find((c) => c in MENSAGENS);
  if (conhecido) return MENSAGENS[conhecido];

  const rede = falhaDeRede(e);
  if (rede) return rede;

  console.error("[clerk] erro não mapeado", codigos, det?.longMessage ?? det?.message, e);
  return ERRO_GENERICO;
}
