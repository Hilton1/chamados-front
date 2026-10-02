"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { EscolherArquivos } from "@/components/chamado/arquivos";
import { Button } from "@/components/ui/button";
import { enviarComprovacao } from "@/lib/services";

/** Envio opcional de fotos/arquivos por quem atendeu, para comprovar o serviço. */
export function EnviarComprovacao({ chamadoId }: { chamadoId: string }) {
  const qc = useQueryClient();
  const [arquivos, setArquivos] = useState<File[]>([]);

  const enviar = useMutation({
    mutationFn: () => enviarComprovacao(chamadoId, arquivos),
    onSuccess: () => {
      setArquivos([]);
      qc.invalidateQueries({ queryKey: ["chamado", chamadoId] });
    },
  });

  return (
    <div className="space-y-3">
      <EscolherArquivos
        tipo="COMPROVACAO"
        arquivos={arquivos}
        onChange={setArquivos}
        rotulo="Adicionar fotos ou arquivos"
        dica="JPG, PNG ou PDF, até 5 MB cada. É opcional, mas ajuda o condomínio a confirmar que o serviço foi feito."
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
