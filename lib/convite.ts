// Convite para quem foi cadastrado pela administradora (pessoa ou prestador). Sem serviço de e-mail
// na v1: a administradora manda pelo WhatsApp (link wa.me com a mensagem pronta) ou copia o texto.
import { APP_NAME } from "@/lib/brand";

export function textoConvite(nome: string, email: string) {
  const origem = typeof window === "undefined" ? "" : window.location.origin;
  return (
    `Olá, ${nome.split(" ")[0]}! Você foi cadastrado(a) no ${APP_NAME}, o sistema de ordens de serviço da administradora. ` +
    `Para entrar, crie sua conta em ${origem}/cadastro usando este e-mail: ${email} (ou entre com o Google desse e-mail).`
  );
}

/** wa.me exige só dígitos, com DDI. */
export const linkWhatsapp = (telefone: string, texto: string) =>
  `https://wa.me/${telefone.replace(/\D/g, "")}?text=${encodeURIComponent(texto)}`;
