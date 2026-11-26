"use client";

import { LogIn } from "lucide-react";
import { useActionState } from "react";
import { entrar, type EstadoLogin } from "./actions";

export function FormularioLogin() {
  const [estado, acao, enviando] = useActionState<EstadoLogin, FormData>(entrar, {});

  return (
    <form action={acao} className="space-y-4 text-left">
      <label className="block space-y-1.5">
        <span className="text-xs tracking-wide text-texto-suave">Usuário</span>
        <input
          name="nome"
          className="campo"
          autoComplete="username"
          defaultValue={estado.nome}
          autoFocus
          required
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-xs tracking-wide text-texto-suave">Senha</span>
        <input name="senha" type="password" className="campo" autoComplete="current-password" required />
      </label>

      {estado.erro && (
        <p role="alert" className="rounded-lg border border-perigo/40 bg-perigo/10 px-3 py-2 text-sm text-perigo">
          {estado.erro}
        </p>
      )}

      <button type="submit" className="botao w-full" disabled={enviando}>
        <LogIn className="h-4 w-4" aria-hidden />
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
