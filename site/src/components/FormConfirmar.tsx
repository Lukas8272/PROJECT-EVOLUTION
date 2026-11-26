"use client";

import type { ReactNode } from "react";

/** Botão que pede confirmação antes de enviar uma ação do servidor. */
export function FormConfirmar({
  acao,
  mensagem,
  className,
  children,
}: {
  acao: () => Promise<void>;
  mensagem: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <form
      action={acao}
      onSubmit={(e) => {
        if (!window.confirm(mensagem)) e.preventDefault();
      }}
    >
      <button type="submit" className={className}>
        {children}
      </button>
    </form>
  );
}
