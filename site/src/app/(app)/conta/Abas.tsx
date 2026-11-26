"use client";

import { useState } from "react";

/** Abas simples e acessíveis (setas do teclado trocam de aba). */
export function Abas({ abas }: { abas: { id: string; rotulo: string; conteudo: React.ReactNode }[] }) {
  const [ativa, setAtiva] = useState(abas[0].id);

  function teclado(e: React.KeyboardEvent, indice: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const proxima = (indice + (e.key === "ArrowRight" ? 1 : -1) + abas.length) % abas.length;
    setAtiva(abas[proxima].id);
    document.getElementById(`aba-${abas[proxima].id}`)?.focus();
  }

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Seções da conta" className="flex gap-1 overflow-x-auto rounded-2xl border border-borda bg-painel/80 p-1">
        {abas.map((aba, i) => (
          <button
            key={aba.id}
            id={`aba-${aba.id}`}
            role="tab"
            type="button"
            aria-selected={ativa === aba.id}
            aria-controls={`painel-${aba.id}`}
            tabIndex={ativa === aba.id ? 0 : -1}
            onClick={() => setAtiva(aba.id)}
            onKeyDown={(e) => teclado(e, i)}
            className={`min-h-11 flex-1 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition ${
              ativa === aba.id ? "bg-destaque text-destaque-texto" : "text-texto-suave hover:text-texto"
            }`}
          >
            {aba.rotulo}
          </button>
        ))}
      </div>
      {abas.map((aba) => (
        <div key={aba.id} id={`painel-${aba.id}`} role="tabpanel" aria-labelledby={`aba-${aba.id}`} hidden={ativa !== aba.id}>
          {aba.conteudo}
        </div>
      ))}
    </div>
  );
}
