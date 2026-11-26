"use client";

import { useActionState } from "react";
import { verificarCodigo, type EstadoVerificacao } from "../actions";

export function FormularioCodigo() {
  const [estado, acao, enviando] = useActionState<EstadoVerificacao, FormData>(verificarCodigo, {});
  return (
    <form action={acao} className="space-y-4">
      <input
        name="codigo"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9 ]{6,7}"
        maxLength={7}
        placeholder="000000"
        aria-label="Código de 6 dígitos"
        className="campo text-center font-mono text-2xl tracking-[0.5em]"
        autoFocus
        required
      />
      {estado.erro && (
        <p role="alert" className="rounded-lg border border-perigo/40 bg-perigo/10 px-3 py-2 text-sm text-perigo">
          {estado.erro}
        </p>
      )}
      <button type="submit" className="botao w-full" disabled={enviando}>
        {enviando ? "Conferindo…" : "Confirmar"}
      </button>
    </form>
  );
}
