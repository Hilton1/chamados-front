/**
 * Fotos da abertura. A API manda URLs assinadas (curta duração); o mock manda identificadores
 * fictícios, que continuam aparecendo como quadro hachurado.
 */
export function FotosOrdem({ fotos, className = "" }: { fotos: string[]; className?: string }) {
  if (fotos.length === 0) return null;
  return (
    <ul className={`grid grid-cols-3 gap-2 sm:grid-cols-4 ${className}`}>
      {fotos.map((f, i) =>
        /^https?:\/\//.test(f) ? (
          <li key={f} className="aspect-square overflow-hidden rounded-control border border-line bg-canvas">
            <a href={f} target="_blank" rel="noreferrer" aria-label={`Abrir foto ${i + 1}`} className="block size-full">
              {/* eslint-disable-next-line @next/next/no-img-element -- URL assinada externa, sem otimização do Next */}
              <img src={f} alt={`Foto ${i + 1}`} className="size-full object-cover" loading="lazy" />
            </a>
          </li>
        ) : (
          <li
            key={f}
            className="grid aspect-square place-items-center rounded-control border border-line bg-[repeating-linear-gradient(135deg,var(--line)_0_1px,transparent_1px_7px)] text-[11px] text-ink-soft"
          >
            foto {i + 1}
          </li>
        ),
      )}
    </ul>
  );
}
