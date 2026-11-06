"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useState, type ComponentProps, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { APP_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";

export interface FlowResult {
  erro?: string;
  /** Próxima ação sugerida junto do erro (ex.: "Criar conta" quando o e-mail não tem conta). */
  link?: { href: string; rotulo: string };
  proximo?: "codigo";
}

const PASSOS = [
  ["1", "Abra a ordem de serviço com foto e local"],
  ["2", "Compare as propostas lado a lado"],
  ["3", "Aprove e chame o prestador no WhatsApp"],
];

/** Painel grafite com o fluxo em três passos (só no desktop) + formulário sobre branco. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="hidden bg-ink p-12 text-on-brand lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-[9px] bg-accent font-display text-base font-semibold text-ink">{APP_NAME[0]}</span>
          <span className="font-display text-lg">{APP_NAME}</span>
        </div>
        <div className="max-w-md">
          <h2 className="text-[2.6rem] leading-[1.08]">
            Abriu a ordem de serviço. Chegaram as propostas. <span className="text-accent">O condomínio decide.</span>
          </h2>
          <ol className="mt-10 space-y-3">
            {PASSOS.map(([n, texto]) => (
              <li key={n} className="flex items-center gap-3.5">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-on-brand/10 text-sm font-medium text-accent">{n}</span>
                <span className="text-on-brand/85">{texto}</span>
              </li>
            ))}
          </ol>
        </div>
        <p className="text-xs text-on-brand/50">Seus dados ficam protegidos conforme a LGPD.</p>
      </aside>

      <main className="flex flex-col bg-surface px-5 pb-10 pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-10">
        <div className="flex items-center gap-2.5 lg:hidden">
          <span className="grid size-8 place-items-center rounded-[9px] bg-ink font-display text-base font-semibold text-accent">{APP_NAME[0]}</span>
          <span className="font-display text-lg">{APP_NAME}</span>
        </div>
        <div className="flex flex-1 items-center justify-center py-8">
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </main>
    </div>
  );
}

export function AuthHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-7">
      <h1 className="text-[1.9rem] leading-tight">{title}</h1>
      {subtitle && <p className="mt-2 text-[15px] text-ink-soft">{subtitle}</p>}
    </div>
  );
}

export function FormError({ children, link }: { children?: string; link?: FlowResult["link"] }) {
  if (!children) return null;
  return (
    <div role="alert" className="rounded-control bg-urgent/10 px-3.5 py-2.5 text-sm text-urgent">
      {children}
      {link && (
        <>
          {" "}
          <Link href={link.href} className="font-medium underline underline-offset-2">
            {link.rotulo}
          </Link>
        </>
      )}
    </div>
  );
}

export function PasswordInput({ className, ...p }: ComponentProps<typeof Input>) {
  const [visivel, setVisivel] = useState(false);
  return (
    <div className="relative">
      <Input type={visivel ? "text" : "password"} className={cn("pr-12", className)} {...p} />
      <button
        type="button"
        onClick={() => setVisivel((v) => !v)}
        aria-label={visivel ? "Ocultar senha" : "Mostrar senha"}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-ink-soft hover:text-ink"
      >
        {visivel ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
      </button>
    </div>
  );
}

export function GoogleButton({ onClick, loading, label = "Continuar com Google" }: { onClick: () => void; loading?: boolean; label?: string }) {
  return (
    <Button variant="outline" size="xl" className="w-full" onClick={onClick} loading={loading}>
      {!loading && (
        <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
          <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.9 2.4 30.4 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" />
          <path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z" />
          <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.8 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
        </svg>
      )}
      {label}
    </Button>
  );
}

export function OuDivider() {
  return (
    <div className="my-6 flex items-center gap-3 text-xs text-ink-soft">
      <span className="h-px flex-1 bg-line" /> ou <span className="h-px flex-1 bg-line" />
    </div>
  );
}

/** Etapa de código de 6 dígitos enviado por e-mail. */
export function CodeStep({
  email,
  onSubmit,
  onResend,
  onBack,
  erro,
  link,
  loading,
}: {
  email: string;
  onSubmit: (code: string) => void;
  onResend: () => void;
  onBack: () => void;
  erro?: string;
  link?: FlowResult["link"];
  loading?: boolean;
}) {
  const [code, setCode] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(code);
      }}
      className="space-y-4"
    >
      <AuthHeading title="Confira seu e-mail" subtitle={`Enviamos um código de 6 dígitos para ${email}.`} />
      <FormError link={link}>{erro}</FormError>
      <Input
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="000000"
        aria-label="Código de verificação"
        className="h-14 text-center text-2xl tracking-[0.5em]"
        autoFocus
      />
      <Button type="submit" size="xl" variant="accent" className="w-full" loading={loading} disabled={code.length < 6}>
        Confirmar
      </Button>
      <div className="flex justify-between text-sm">
        <button type="button" onClick={onBack} className="text-ink-soft hover:text-ink">Voltar</button>
        <button type="button" onClick={onResend} disabled={loading} className="font-medium text-ink underline underline-offset-2 disabled:opacity-50">Reenviar código</button>
      </div>
    </form>
  );
}
