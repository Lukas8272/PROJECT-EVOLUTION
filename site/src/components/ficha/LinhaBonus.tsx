"use client";

import { Dices } from "lucide-react";

/** Linha "Base + Bônus = Total" de um atributo ou perícia. O total é o que vale nas rolagens. */
export function LinhaBonus({
  rotulo,
  base,
  bonus,
  travado,
  bonusTravado,
  aoBase,
  aoBonus,
  aoRolar,
  idCampo,
  corIcone = "text-sucesso",
}: {
  rotulo: string;
  base: number;
  bonus: number;
  travado: boolean;
  bonusTravado: boolean;
  aoBase: (n: number) => void;
  aoBonus: (n: number) => void;
  aoRolar?: () => void;
  idCampo: string;
  corIcone?: string;
}) {
  const total = base + bonus;
  return (
    <div className="grid h-11 grid-cols-[1fr_3rem_2.75rem_2.75rem] items-stretch gap-1 overflow-hidden rounded-md border border-borda bg-fundo/60">
      {aoRolar ? (
        <button type="button" data-sem-selecao onClick={aoRolar} className="flex min-w-0 items-center gap-2 px-2.5 text-left transition hover:bg-destaque/15" aria-label={`Rolar ${rotulo} (${total})`}>
          <Dices className={`h-4 w-4 shrink-0 ${corIcone}`} aria-hidden />
          <span className="truncate text-sm font-semibold">{rotulo}</span>
        </button>
      ) : (
        <label htmlFor={idCampo} className="flex min-w-0 items-center px-2.5 text-sm font-semibold">
          <span className="truncate">{rotulo}</span>
        </label>
      )}
      <input
        id={idCampo}
        type="number"
        inputMode="numeric"
        aria-label={`Base de ${rotulo}`}
        className="border-l border-borda bg-painel-elevado/60 text-center font-semibold text-texto outline-none focus:bg-destaque/20 disabled:opacity-70"
        value={base}
        disabled={travado}
        onChange={(e) => aoBase(e.target.value === "" ? 0 : Number(e.target.value))}
      />
      {bonusTravado ? (
        <span className="flex items-center justify-center text-sm text-texto-suave tabular-nums" aria-label={`Bônus de ${rotulo}: ${bonus}`}>
          {bonus === 0 ? "—" : bonus > 0 ? `+${bonus}` : bonus}
        </span>
      ) : (
        <input
          type="number"
          inputMode="numeric"
          aria-label={`Bônus de ${rotulo}`}
          className="bg-transparent text-center text-sm text-texto-suave outline-none focus:bg-destaque/20"
          value={bonus}
          onChange={(e) => aoBonus(e.target.value === "" ? 0 : Number(e.target.value))}
        />
      )}
      <span className="flex items-center justify-center font-titulo text-lg font-bold text-destaque-forte tabular-nums" aria-label={`Total de ${rotulo}: ${total}`}>
        {total}
      </span>
    </div>
  );
}
