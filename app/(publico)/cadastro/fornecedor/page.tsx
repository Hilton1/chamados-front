import type { Metadata } from "next";
import { CadastroFornecedorForm } from "@/components/auth/cadastro-fornecedor-form";

export const metadata: Metadata = { title: "Cadastro de fornecedor" };

export default function CadastroFornecedorPage() {
  return <CadastroFornecedorForm />;
}
