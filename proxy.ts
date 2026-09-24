// Next 16: `middleware.ts` passou a se chamar `proxy.ts`.
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { IS_MOCK } from "@/lib/env";

// /cadastro/fornecedor NÃO é público: exige sessão Clerk.
const rotaPublica = createRouteMatcher([
  "/entrar(.*)",
  "/cadastro",
  "/sso-callback(.*)",
]);

export default IS_MOCK
  ? () => NextResponse.next()
  : clerkMiddleware(async (auth, req) => {
      if (!rotaPublica(req)) await auth.protect();
    });

export const config = {
  matcher: [
    // ignora arquivos internos do Next e estáticos
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
