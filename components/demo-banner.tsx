import { IS_DEMO } from "@/lib/env";

/** Faixa fixa no topo do site publicado em modo demonstração. */
export function DemoBanner() {
  if (!IS_DEMO) return null;
  return (
    <div className="bg-accent px-4 py-1.5 text-center text-xs font-medium text-ink">
      Modo demonstração · dados fictícios, nada é salvo. Troque o perfil pelo menu do usuário.
    </div>
  );
}
