import { ExternalLink } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Localizacao } from "@/types";

/**
 * Mapa do OpenStreetMap (embed gratuito, sem chave de API).
 * EXATA: marcador e zoom de rua. APROXIMADA: zoom de bairro e sem marcador — usada para fornecedores
 * que ainda não foram selecionados (a API já entrega as coordenadas arredondadas).
 */
export function Mapa({ loc, className, semAcoes }: { loc: Localizacao; className?: string; semAcoes?: boolean }) {
  const exata = loc.precisao === "EXATA";
  const tem = loc.latitude !== undefined && loc.longitude !== undefined;

  if (!tem)
    return (
      <div className={cn("grid h-40 place-items-center rounded-card border border-dashed border-ink/25 text-sm text-ink-soft", className)}>
        Localização ainda não cadastrada.
      </div>
    );

  const lat = loc.latitude!;
  const lon = loc.longitude!;
  const d = exata ? 0.0035 : 0.012;
  const src =
    `https://www.openstreetmap.org/export/embed.html?bbox=${lon - d}%2C${lat - d}%2C${lon + d}%2C${lat + d}&layer=mapnik` +
    (exata ? `&marker=${lat}%2C${lon}` : "");

  return (
    <div className={className}>
      <div className="overflow-hidden rounded-card border border-line">
        <iframe
          title={exata ? "Mapa do local" : "Mapa da região aproximada"}
          src={src}
          loading="lazy"
          className="h-56 w-full border-0 [filter:saturate(0.7)] sm:h-64"
        />
      </div>

      {exata ? (
        <div className="mt-3 space-y-3">
          {loc.endereco && <p className="text-sm">{loc.endereco}</p>}
          <div className={cn("flex flex-wrap gap-2", semAcoes && "hidden")}>
            <a
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              href={`https://www.google.com/maps/search/?api=1&query=${lat},${lon}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Abrir no Google Maps <ExternalLink className="size-3.5" aria-hidden />
            </a>
            <a
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              href={`https://waze.com/ul?ll=${lat},${lon}&navigate=yes`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Waze <ExternalLink className="size-3.5" aria-hidden />
            </a>
          </div>
        </div>
      ) : (
        <p className="mt-2 text-xs text-ink-soft">Região aproximada. O endereço completo aparece quando sua proposta for aprovada.</p>
      )}
      <p className="mt-2 text-[11px] text-ink-soft">
        Mapa © <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">colaboradores do OpenStreetMap</a>
      </p>
    </div>
  );
}
