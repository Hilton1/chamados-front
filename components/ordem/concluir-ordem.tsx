"use client";

import { useState } from "react";
import { EscolherArquivos } from "@/components/ordem/arquivos";
import type { ButtonProps } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/extras";
import type { useAcoes } from "@/lib/use-acoes";
import type { Ordem } from "@/types";

/**
 * Concluir a ordem de serviço: quem fecha anexa o comprovante de pagamento (obrigatório). Se a ordem de serviço exige nota
 * fiscal, o botão só libera depois que o prestador anexou a NF.
 */
export function ConcluirOrdem({ o, ir, notaPendente, ...btn }: Omit<ButtonProps, "onClick"> & { o: Ordem; ir: ReturnType<typeof useAcoes>; notaPendente: boolean }) {
  const [comprovantes, setComprovantes] = useState<File[]>([]);
  if (notaPendente)
    return (
      <div className="space-y-1.5">
        <ConfirmButton {...btn} disabled confirmTitle="" onConfirm={() => undefined}>
          Marcar como concluída
        </ConfirmButton>
        <p className="text-sm text-st-espera">Aguardando o prestador anexar a nota fiscal (exigida nesta ordem de serviço).</p>
      </div>
    );
  return (
    <ConfirmButton
      {...btn}
      loading={ir.concluir.isPending}
      confirmTitle={`Concluir a ordem de serviço #${o.numero}?`}
      confirmText="Confirme que o serviço foi feito e anexe o comprovante do pagamento ao prestador. Depois você poderá avaliá-lo."
      confirmLabel="Concluir ordem de serviço"
      confirmDisabled={comprovantes.length === 0}
      extra={
        <EscolherArquivos
          tipo="PAGAMENTO"
          arquivos={comprovantes}
          onChange={setComprovantes}
          max={3}
          rotulo="Anexar comprovante de pagamento"
          dica="Obrigatório. PIX, boleto pago ou recibo — PDF ou foto, até 5 MB."
        />
      }
      onConfirm={() => ir.concluir.mutate(comprovantes, { onSuccess: () => setComprovantes([]) })}
    >
      Marcar como concluída
    </ConfirmButton>
  );
}
