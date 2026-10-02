import type { Metadata } from "next";
import { CadastroPrestadorForm } from "@/components/auth/cadastro-prestador-form";

export const metadata: Metadata = { title: "Cadastro de prestador de serviço" };

export default function CadastroPrestadorPage() {
  return <CadastroPrestadorForm />;
}
