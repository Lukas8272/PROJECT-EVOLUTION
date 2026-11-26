"use client";

import { useActionState } from "react";
import { criarSenhaPropria, type EstadoCriarSenha } from "./actions";

export function FormularioCriarSenha({ nome }: { nome: string }) {
  const [estado, acao, enviando] = useActionState<EstadoCriarSenha, FormData>(criarSenhaPropria, {});
  return (
    <form action={acao} className="space-y-3 text-left">
      {/* Ajuda o gerenciador de senhas a salvar com o nome certo. */}
      <input type="text" name="usuario" autoComplete="username" value={nome} readOnly hidden />
      <input
        name="nova"
        type="password"
        autoComplete="new-password"
        className="campo"
        placeholder="Nova senha (mínimo 8 caracteres)"
        aria-label="Nova senha"
        minLength={8}
        maxLength={128}
        autoFocus
        required
      />
      <input
        name="confirmar"
        type="password"
        autoComplete="new-password"
        className="campo"
        placeholder="Repita a nova senha"
        aria-label="Repita a nova senha"
        minLength={8}
        maxLength={128}
        required
      />
      {estado.erro && (
        <p role="alert" className="rounded-lg border border-perigo/40 bg-perigo/10 px-3 py-2 text-sm text-perigo">
          {estado.erro}
        </p>
      )}
      <button type="submit" className="botao w-full" disabled={enviando}>
        {enviando ? "Salvando…" : "Salvar e entrar"}
      </button>
    </form>
  );
}
