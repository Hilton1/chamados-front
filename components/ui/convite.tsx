"use client";

import { Check, Copy, MessageCircle } from "lucide-react";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { linkWhatsapp, textoConvite } from "@/lib/convite";
import { cn } from "@/lib/utils";

/** Convite para quem a administradora cadastrou e ainda não criou a conta. */
export function Convite({ nome, email, telefone }: { nome: string; email: string; telefone?: string }) {
  const [copiado, setCopiado] = useState(false);
  const texto = textoConvite(nome, email);
  return (
    <div className="space-y-3 rounded-control border border-st-espera/30 bg-st-espera/5 p-4">
      <p className="text-sm">
        <strong>Ainda não entrou no sistema.</strong> Mande o convite: basta criar a conta com <span className="font-medium">{email}</span>.
      </p>
      <div className="flex flex-wrap gap-2">
        {telefone && (
          <a href={linkWhatsapp(telefone, texto)} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "success", size: "sm" }))}>
            <MessageCircle className="size-4" aria-hidden />
            Enviar pelo WhatsApp
          </a>
        )}
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            await navigator.clipboard.writeText(texto);
            setCopiado(true);
            setTimeout(() => setCopiado(false), 2000);
          }}
        >
          {copiado ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copiado ? "Copiado" : "Copiar convite"}
        </Button>
      </div>
    </div>
  );
}
