import { Suspense } from "react";
import { PessoaNova } from "@/components/admin/pessoa-editar";

export default function NovaPessoaPage() {
  return (
    <Suspense>
      <PessoaNova />
    </Suspense>
  );
}
