"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { EscolherArquivos } from "@/components/ordem/arquivos";
import { Button } from "@/components/ui/button";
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
    mutationFn: () => (tipo === "NOTA_FISCAL" ? enviarNotaFiscal : enviarComprovacao)(ordemId, arquivos),
    onSuccess: () => {
      setArquivos([]);
      qc.invalidateQueries({ queryKey: ["ordem", ordemId] });
    },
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
        erro={enviar.error?.message}
      />
      {arquivos.length > 0 && (
        <Button className="w-full" variant="accent" size="lg" loading={enviar.isPending} onClick={() => enviar.mutate()}>
          Enviar {arquivos.length} {arquivos.length === 1 ? "arquivo" : "arquivos"}
        </Button>
      )}
    </div>
  );
}
