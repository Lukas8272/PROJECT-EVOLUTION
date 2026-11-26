"use client";

import { RotateCcw, Trash2 } from "lucide-react";

const ICONES = { remover: Trash2, redefinir: RotateCcw };

/** Botão de ação do dono que pede confirmação antes de enviar. */
export function BotaoConfirmar({
  acao,
  id,
  tipo,
  rotulo,
  pergunta,
}: {
  acao: (formData: FormData) => Promise<void>;
  id: string;
  tipo: keyof typeof ICONES;
  rotulo: string;
  pergunta: string;
}) {
  const Icone = ICONES[tipo];
  return (
    <form
      action={acao}
      onSubmit={(e) => {
        if (!window.confirm(pergunta)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className={`rounded-lg p-2 text-texto-apagado transition ${
          tipo === "remover" ? "hover:bg-perigo/15 hover:text-perigo" : "hover:bg-aviso/15 hover:text-aviso"
        }`}
        aria-label={rotulo}
        title={rotulo}
      >
        <Icone className="h-4 w-4" aria-hidden />
      </button>
    </form>
  );
}
