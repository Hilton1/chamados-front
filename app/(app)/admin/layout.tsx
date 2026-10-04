"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const ABAS = [
  { href: "/admin/condominios", rotulo: "Condomínios" },
  { href: "/admin/pessoas", rotulo: "Pessoas" },
  { href: "/admin/tipos-servico", rotulo: "Tipos de serviço" },
];

/** Cadastros da administradora. Prestadores ficam no menu próprio (o síndico também consulta). */
export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <>
      <nav aria-label="Cadastros" className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {ABAS.map((a) => {
          const on = pathname.startsWith(a.href);
          return (
            <Link
              key={a.href}
              href={a.href}
              aria-current={on ? "page" : undefined}
              className={cn(
                "flex h-10 shrink-0 items-center rounded-full border px-4 text-sm font-medium transition-colors",
                on ? "border-ink bg-ink text-on-brand" : "border-ink/10 bg-surface text-ink-soft hover:bg-brand-50",
              )}
            >
              {a.rotulo}
            </Link>
          );
        })}
      </nav>
      {children}
    </>
  );
}
