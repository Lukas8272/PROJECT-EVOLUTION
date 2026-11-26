"use client";

import { Check } from "lucide-react";
import { useActionState, type ReactNode } from "react";

type Resultado = { ok: true } | { ok: false; erro: string };

/** Formulário de uma ação do servidor que devolve { ok, erro }: mostra o erro ou um "feito". */
export function FormularioAcao({
  acao,
  children,
  botao,
  className = "",
  avisoOk = "Feito.",
}: {
  acao: (anterior: Resultado | null, formData: FormData) => Promise<Resultado>;
  children: ReactNode;
  botao: ReactNode;
  className?: string;
  avisoOk?: string;
}) {
  const [estado, enviar, enviando] = useActionState(acao, null);
  return (
    <form action={enviar} className={className}>
      {children}
      <button type="submit" className="botao" disabled={enviando}>
        {botao}
      </button>
      {estado && !estado.ok && (
        <p role="alert" className="w-full text-sm text-perigo">
          {estado.erro}
        </p>
      )}
      {estado?.ok && (
        <p className="inline-flex w-full items-center gap-1 text-sm text-sucesso">
          <Check className="h-4 w-4" aria-hidden /> {avisoOk}
        </p>
      )}
    </form>
  );
}
