// Next 16: `middleware.ts` passou a se chamar `proxy.ts`.
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { IS_MOCK } from "@/lib/env";

// /cadastro/prestador NÃO é público: exige sessão Clerk.
const rotaPublica = createRouteMatcher([
  "/entrar(.*)",
  "/cadastro",
  "/sso-callback(.*)",
]);

// Telas de login/cadastro: quem já tem sessão vai direto para o início (evita o erro
// "session_exists" do Clerk). Não inclui /cadastro/prestador nem /sso-callback.
const telaDeAcesso = createRouteMatcher(["/entrar(.*)", "/cadastro"]);

export default IS_MOCK
  ? () => NextResponse.next()
  : clerkMiddleware(async (auth, req) => {
      if (telaDeAcesso(req)) {
        const { userId } = await auth();
        if (userId) return NextResponse.redirect(new URL("/", req.url));
        return;
      }
      if (!rotaPublica(req)) await auth.protect();
    });

export const config = {
  matcher: [
    // ignora arquivos internos do Next e estáticos
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
