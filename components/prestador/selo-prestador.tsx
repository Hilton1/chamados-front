import { Selo } from "@/components/ui/lista";
import type { Prestador } from "@/types";

export function SeloPrestador({ p }: { p: Prestador }) {
  if (!p.ativo) return <Selo tom="inativo">Inativo</Selo>;
  if (p.status === "PENDENTE") return <Selo tom="espera">Aguardando aprovação</Selo>;
  if (!p.contaCriada) return <Selo tom="info">Convite pendente</Selo>;
  return <Selo tom="ok">Ativo</Selo>;
}
