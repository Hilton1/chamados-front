"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { EscolherArquivos } from "@/components/ordem/arquivos";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { mensagemErro } from "@/lib/api";
import { enviarComprovacao, enviarNotaFiscal } from "@/lib/services";

const TEXTOS = {
  COMPROVACAO: {
    rotulo: "Adicionar fotos ou arquivos",
    dica: "JPG, PNG ou PDF, até 5 MB cada. É opcional, mas ajuda o condomínio a confirmar que o serviço foi feito.",
  },
  NOTA_FISCAL: {
    rotulo: "Anexar nota fiscal",
    dica: "PDF ou foto da nota, até 5 MB.",
  },
};

/** Envio de arquivos pelo prestador aprovado: comprovação do serviço (opcional) ou nota fiscal. */
export function EnviarComprovacao({ ordemId, tipo = "COMPROVACAO" }: { ordemId: string; tipo?: "COMPROVACAO" | "NOTA_FISCAL" }) {
  const qc = useQueryClient();
  const [arquivos, setArquivos] = useState<File[]>([]);

  const enviar = useMutation({
    // Um por vez: o que já subiu sai da lista, e tentar de novo não duplica.
    mutationFn: async () => {
      const fn = tipo === "NOTA_FISCAL" ? enviarNotaFiscal : enviarComprovacao;
      let enviados = 0;
      try {
        for (const f of arquivos) {
          await fn(ordemId, [f]);
          enviados++;
          setArquivos((atual) => atual.filter((x) => x !== f));
        }
      } finally {
        if (enviados > 0) qc.invalidateQueries({ queryKey: ["ordem", ordemId] });
      }
      return enviados;
    },
    onSuccess: (n) =>
      toast.sucesso(
        tipo === "NOTA_FISCAL" ? "Nota fiscal enviada." : n === 1 ? "Arquivo de comprovação enviado." : `${n} arquivos de comprovação enviados.`,
      ),
    meta: { erroInline: true },
  });

  return (
    <div className="space-y-3">
      <EscolherArquivos
        tipo={tipo}
        arquivos={arquivos}
        onChange={setArquivos}
        max={tipo === "NOTA_FISCAL" ? 3 : 10}
        rotulo={TEXTOS[tipo].rotulo}
        dica={TEXTOS[tipo].dica}
        erro={enviar.error ? `${mensagemErro(enviar.error)}${arquivos.length > 0 ? " Os arquivos que faltam continuam na lista." : ""}` : undefined}
      />
      {arquivos.length > 0 && (
        <Button className="w-full" variant="accent" size="lg" loading={enviar.isPending} onClick={() => enviar.mutate()}>
          Enviar {arquivos.length} {arquivos.length === 1 ? "arquivo" : "arquivos"}
        </Button>
      )}
    </div>
  );
}
