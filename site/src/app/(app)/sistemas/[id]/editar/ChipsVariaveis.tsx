"use client";

import { useState } from "react";

/**
 * Glossário de variáveis: os nomes dos campos do sistema em chips.
 * Tocar num chip coloca o nome no fim da fórmula, sem precisar decorar.
 */
export function ChipsVariaveis({ chaves, aoInserir }: { chaves: string[]; aoInserir: (nome: string) => void }) {
  const [busca, setBusca] = useState("");
  const termo = busca.trim().toLowerCase();
  const lista = [...new Set(chaves)].filter((c) => !termo || c.includes(termo)).sort();
  if (chaves.length === 0) return null;
  return (
    <div className="space-y-1.5 rounded-lg border border-borda bg-fundo/40 p-2">
      <div className="flex items-center gap-2">
        <span className="text-[11px] text-texto-apagado">Campos da ficha (toque para usar)</span>
        {chaves.length > 12 && (
          <input
            className="campo ml-auto w-32 py-1 text-xs"
            placeholder="filtrar…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            aria-label="Filtrar campos"
          />
        )}
      </div>
      <div className="flex max-h-28 flex-wrap gap-1 overflow-y-auto">
        {lista.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => aoInserir(c)}
            className="rounded-md border border-borda-forte px-1.5 py-0.5 font-mono text-[11px] text-texto-suave transition hover:border-destaque hover:text-texto"
          >
            {c}
          </button>
        ))}
        {["+", "-", "*", "/", "floor(", "max(", "min("].map((op) => (
          <button
            key={op}
            type="button"
            onClick={() => aoInserir(op)}
            className="rounded-md border border-dashed border-borda px-1.5 py-0.5 font-mono text-[11px] text-texto-apagado hover:text-texto"
          >
            {op}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Junta um pedaço ao fim da fórmula, com espaço quando precisa. */
export function juntar(formula: string, pedaco: string): string {
  const f = formula.trimEnd();
  return f ? `${f} ${pedaco}` : pedaco;
}
