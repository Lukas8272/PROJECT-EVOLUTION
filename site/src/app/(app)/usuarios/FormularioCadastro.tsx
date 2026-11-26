"use client";

import { UserPlus } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";
import { cadastrarUsuario, type EstadoCadastro } from "./actions";

export function FormularioCadastro() {
  const [estado, acao, enviando] = useActionState<EstadoCadastro, FormData>(cadastrarUsuario, {});
  const formulario = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (estado.ok) formulario.current?.reset();
  }, [estado]);

  return (
    <form ref={formulario} action={acao} className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input name="nome" className="campo" placeholder="Nome do amigo (ex.: Leonard)" aria-label="Nome do usuário" required />
        <button type="submit" className="botao shrink-0" disabled={enviando}>
          <UserPlus className="h-4 w-4" aria-hidden />
          Cadastrar
        </button>
      </div>
      {estado.erro && <p role="alert" className="text-sm text-perigo">{estado.erro}</p>}
      {estado.ok && <p role="status" className="text-sm text-sucesso">{estado.ok}</p>}
    </form>
  );
}
