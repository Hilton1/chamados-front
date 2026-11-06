import type { Metadata, Viewport } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Geist, Geist_Mono } from "next/font/google";
import { DemoBanner } from "@/components/demo-banner";
import { ApiAuthBridge, QueryProvider } from "@/components/providers";
import { Toaster } from "@/components/ui/toast";
import { APP_NAME, APP_TAGLINE } from "@/lib/brand";
import { IS_MOCK } from "@/lib/env";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: APP_TAGLINE,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const app = (
    <QueryProvider>
      <DemoBanner />
      {children}
      <Toaster />
    </QueryProvider>
  );
  return (
    <html lang="pt-BR" className={`${geist.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-dvh">
        {IS_MOCK ? (
          app
        ) : (
          <ClerkProvider>
            <ApiAuthBridge />
            {app}
          </ClerkProvider>
        )}
      </body>
    </html>
  );
}
