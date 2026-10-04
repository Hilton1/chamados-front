import { CondominioForm } from "@/components/admin/condominio-form";
import { PageHeader } from "@/components/ui/card";

export default function NovoCondominioPage() {
  return (
    <>
      <PageHeader title="Novo condomínio" />
      <CondominioForm />
    </>
  );
}
