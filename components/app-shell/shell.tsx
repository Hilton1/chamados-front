"use client";

import { useClerk } from "@clerk/nextjs";
import { useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  Check,
  ClipboardList,
  IdCard,
  FileText,
  HardHat,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Plus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { MeGate, useMe, useTrocarPerfil } from "@/components/app-shell/me-gate";
import { buttonVariants } from "@/components/ui/button";
import { APP_NAME } from "@/lib/brand";
import { IS_MOCK } from "@/lib/env";
import { PERFIL_ATIVO_KEY } from "@/lib/contexto";
import { contasMock } from "@/lib/mocks/store";
import {
  descreverPerfil,
  homePara,
  navPara,
  PERFIL_LABEL,
  podeAbrirOrdem,
  rotaPermitida,
  type NavItem,
} from "@/lib/perfil";
import { MOCK_CONTA_KEY } from "@/lib/services";
import { cn } from "@/lib/utils";

const ICONS: Record<NavItem["icon"], typeof LayoutDashboard> = {
  painel: LayoutDashboard,
  ordens: ClipboardList,
  prestadores: HardHat,
  mural: Megaphone,
  propostas: FileText,
  cadastros: Users,
  conta: IdCard,
};

const ativo = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname.startsWith(href);

/** Marca provisória: monograma grafite com letra limão + nome. Trocar em lib/brand.ts quando houver identidade definida. */
function Logo({ compact }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label={APP_NAME}>
      <span className="grid size-8 place-items-center rounded-[9px] bg-ink font-display text-base font-semibold text-accent">
        {APP_NAME[0]}
      </span>
      {!compact && <span className="font-display text-lg">{APP_NAME}</span>}
    </Link>
  );
}

const iniciais = (nome: string) =>
  nome.split(" ").filter(Boolean).slice(0, 2).map((s) => s[0]).join("").toUpperCase();

const itemMenu = "flex w-full items-center gap-2 rounded-control px-3 py-2 text-sm text-ink transition-colors duration-150 hover:bg-brand-50 active:bg-brand-100";

// Sair: com Clerk em produção; no modo mock apenas volta ao login.
function ClerkSignOut() {
  const { signOut } = useClerk();
  return (
    <button onClick={() => signOut({ redirectUrl: "/entrar" })} className={itemMenu}>
      <LogOut className="size-4" /> Sair
    </button>
  );
}
function MockSignOut() {
  const router = useRouter();
  return (
    <button onClick={() => router.push("/entrar")} className={itemMenu}>
      <LogOut className="size-4" /> Sair
    </button>
  );
}
const SignOutItem = IS_MOCK ? MockSignOut : ClerkSignOut;

function UserMenu({ placement }: { placement: "top" | "bottom" }) {
  const me = useMe();
  const trocarPerfil = useTrocarPerfil();
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const router = useRouter();

  // Modo mock: troca a pessoa logada (cada uma é uma conta) sem recarregar, para os dados em memória
  // continuarem e dar para seguir o fluxo de ponta a ponta (prestador anexa NF → síndico conclui…).
  function trocarConta(id: string) {
    localStorage.setItem(MOCK_CONTA_KEY, id);
    localStorage.removeItem(PERFIL_ATIVO_KEY);
    qc.clear();
    setOpen(false);
    router.replace("/");
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Menu do usuário"
        className="flex w-full items-center gap-3 rounded-control p-1.5 text-left transition-colors duration-150 hover:bg-brand-50"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-100 font-display text-sm">
          {iniciais(me.nome)}
        </span>
        <span className="hidden min-w-0 lg:block">
          <span className="block truncate text-sm font-medium">{me.nome}</span>
          <span className="block truncate text-xs text-ink-soft">{me.perfisDisponiveis.length > 1 ? descreverPerfil(me, me.perfil) : PERFIL_LABEL[me.perfil]}</span>
        </span>
      </button>
      {open && (
        <>
          <button aria-label="Fechar menu" className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} />
          <div
            className={cn(
              "absolute z-50 w-64 animate-surgir rounded-card border border-line bg-surface p-2",
              placement === "top" ? "right-0 top-full mt-2" : "bottom-full left-0 mb-2",
            )}
          >
            <div className="px-3 py-2">
              <p className="truncate text-sm font-medium">{me.nome}</p>
              <p className="truncate text-xs text-ink-soft">{me.email}</p>
            </div>
            {/* Uma conta por pessoa: ela alterna entre os perfis que tem. */}
            <div className="border-t border-line py-1.5">
              <p className="px-3 pb-1 pt-1 text-xs font-medium text-ink-soft">
                {me.perfisDisponiveis.length > 1 ? "Atuando como" : "Seu perfil"}
              </p>
              {me.perfisDisponiveis.map((p) => {
                const on = p === me.perfil;
                return (
                  <button
                    key={p}
                    onClick={() => {
                      setOpen(false);
                      if (!on) trocarPerfil(p);
                    }}
                    aria-current={on || undefined}
                    className={cn(itemMenu, "items-start text-left", on && "font-medium")}
                  >
                    {on ? <Check className="mt-0.5 size-4 shrink-0" aria-hidden /> : <Building2 className="mt-0.5 size-4 shrink-0 text-ink-soft" aria-hidden />}
                    <span className="min-w-0">{descreverPerfil(me, p)}</span>
                  </button>
                );
              })}
            </div>
            {IS_MOCK && (
              <div className="border-t border-line px-3 py-3">
                <label className="mb-1 block text-xs font-medium text-ink-soft">Entrar como (modo mock)</label>
                <select
                  value={me.id}
                  onChange={(e) => trocarConta(e.target.value)}
                  className="h-10 w-full rounded-control border border-ink/25 bg-surface px-2 text-sm"
                >
                  {contasMock.map((c) => (
                    <option key={c.id} value={c.id}>{c.rotulo}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="border-t border-line pt-1">
              <SignOutItem />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Sidebar() {
  const me = useMe();
  const pathname = usePathname();
  const itens = navPara(me.perfil);
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[72px] flex-col border-r border-line bg-surface md:flex lg:w-60">
      <div className="flex h-16 items-center justify-center px-4 lg:justify-start">
        <span className="lg:hidden"><Logo compact /></span>
        <span className="hidden lg:block"><Logo /></span>
      </div>
      {podeAbrirOrdem(me.perfil) && (
        <div className="px-3 pb-3 lg:px-4">
          <Link href="/ordens/nova" className={cn(buttonVariants({ variant: "accent" }), "w-full px-0 lg:px-4")} title="Nova ordem de serviço">
            <Plus className="size-5" aria-hidden />
            <span className="hidden lg:inline">Nova ordem de serviço</span>
          </Link>
        </div>
      )}
      <nav className="flex-1 space-y-1 px-3 py-2 lg:px-4" aria-label="Principal">
        {itens.map((i) => {
          const Icon = ICONS[i.icon];
          const on = ativo(pathname, i.href);
          return (
            <Link
              key={i.href}
              href={i.href}
              title={i.label}
              aria-current={on ? "page" : undefined}
              className={cn(
                "flex h-11 items-center justify-center gap-3 rounded-control text-sm transition-colors duration-150 lg:justify-start lg:px-3",
                on ? "bg-brand-100 font-semibold text-ink" : "text-ink-soft hover:bg-brand-50 hover:text-ink",
              )}
            >
              <Icon className="size-[18px] shrink-0" aria-hidden />
              <span className="hidden lg:inline">{i.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-line p-3 lg:p-4">
        <UserMenu placement="bottom" />
      </div>
    </aside>
  );
}

function Topbar() {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface px-4 pt-[env(safe-area-inset-top)] md:hidden">
      <Logo />
      <div className="w-12"><UserMenu placement="top" /></div>
    </header>
  );
}

function BottomNav() {
  const me = useMe();
  const pathname = usePathname();
  const itens = navPara(me.perfil).slice(0, 4);
  const abrir = podeAbrirOrdem(me.perfil);
  const metade = abrir ? Math.ceil(itens.length / 2) : itens.length;
  const esquerda = itens.slice(0, metade);
  const direita = itens.slice(metade);

  const link = (i: NavItem) => {
    const Icon = ICONS[i.icon];
    const on = ativo(pathname, i.href);
    return (
      <Link
        key={i.href}
        href={i.href}
        aria-current={on ? "page" : undefined}
        className={cn("group flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-150", on ? "text-ink" : "text-ink-soft")}
      >
        <span className={cn("grid h-7 w-14 place-items-center rounded-full transition-[background-color,transform] duration-200 ease-out group-active:scale-95", on && "bg-brand-100")}>
          <Icon className="size-5" aria-hidden />
        </span>
        {i.curto ?? i.label}
      </Link>
    );
  };

  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-30 flex items-end border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {esquerda.map(link)}
      {abrir && (
        <div className="flex flex-1 justify-center">
          <Link
            href="/ordens/nova"
            aria-label="Nova ordem de serviço"
            className="-mt-6 mb-1.5 grid size-14 place-items-center rounded-full border-4 border-surface bg-accent text-ink transition-transform duration-150 ease-out active:scale-95"
          >
            <Plus className="size-7" strokeWidth={2.25} aria-hidden />
          </Link>
        </div>
      )}
      {direita.map(link)}
    </nav>
  );
}

function Guard({ children }: { children: ReactNode }) {
  const me = useMe();
  const pathname = usePathname();
  const router = useRouter();
  // "/" é o início de quem é do condomínio; o prestador (ex.: logo depois do login) vai para o mural.
  const irParaInicio = pathname === "/" && homePara(me.perfil) !== "/";
  useEffect(() => {
    if (irParaInicio) router.replace(homePara(me.perfil));
  }, [irParaInicio, me.perfil, router]);
  if (irParaInicio) return null;
  if (!rotaPermitida(pathname, me.perfil))
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="font-display text-2xl">Sem permissão</h1>
        <p className="mt-2 text-sm text-ink-soft">Seu perfil não tem acesso a esta área.</p>
        <Link href={homePara(me.perfil)} className={cn(buttonVariants(), "mt-5")}>Voltar ao início</Link>
      </div>
    );
  // Cada tela entra com um fade curto (só opacidade: transform aqui deslocaria a BarraAcao, que é fixa).
  return (
    <div key={pathname} className="animate-aparecer">
      {children}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeGate>
      <Sidebar />
      <div className="md:pl-[72px] lg:pl-60">
        <Topbar />
        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 md:pb-12 lg:px-10 lg:pt-10">
          <Guard>{children}</Guard>
        </main>
      </div>
      <BottomNav />
    </MeGate>
  );
}
