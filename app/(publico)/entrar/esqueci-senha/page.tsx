import type { Metadata } from "next";
import { RecuperarSenhaForm } from "@/components/auth/recuperar-senha-form";

export const metadata: Metadata = { title: "Esqueci minha senha" };

export default function EsqueciSenhaPage() {
  return <RecuperarSenhaForm />;
}
