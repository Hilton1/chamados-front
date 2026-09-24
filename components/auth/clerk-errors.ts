// O Clerk devolve mensagens em inglês; traduzimos os códigos mais comuns.
const MENSAGENS: Record<string, string> = {
  form_identifier_not_found: "Não encontramos uma conta com esse e-mail.",
  form_password_incorrect: "E-mail ou senha incorretos.",
  form_password_pwned: "Essa senha apareceu em vazamentos de dados. Escolha outra.",
  form_password_length_too_short: "A senha precisa ter pelo menos 8 caracteres.",
  form_password_not_strong_enough: "Escolha uma senha mais forte.",
  form_identifier_exists: "Já existe uma conta com esse e-mail. Tente entrar.",
  form_code_incorrect: "Código incorreto. Confira e tente de novo.",
  verification_expired: "O código expirou. Peça um novo.",
  verification_failed: "Não foi possível verificar o código. Peça um novo.",
  too_many_requests: "Muitas tentativas. Aguarde um instante e tente novamente.",
  session_exists: "Você já está conectado.",
  strategy_for_user_invalid: "Essa conta usa outro método de login (por exemplo, Google).",
  form_param_format_invalid: "Confira os dados informados.",
};

export function mensagemClerk(e: { code: string } | null | undefined) {
  if (!e) return "Algo deu errado. Tente novamente.";
  return MENSAGENS[e.code] ?? "Não foi possível concluir. Tente novamente.";
}
