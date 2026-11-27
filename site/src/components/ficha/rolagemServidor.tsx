"use client";

import { createContext, useContext } from "react";
import { rolarExpressao } from "@/app/(app)/rolagens/actions";
import { avaliar, ErroExpressao } from "@/lib/dados/expressao";
import { detalharExpressao, type AlvoRolagem } from "@/lib/dados/registro";
import { variaveisDaFicha } from "@/lib/sistemas/calculos";
import type { Definicao, ValoresFicha } from "@/lib/sistemas/definicao";

/** Onde as rolagens desta ficha são sorteadas e guardadas (null = só no navegador, ex.: prévia do construtor). */
export const ContextoRolagem = createContext<AlvoRolagem | null>(null);

export type ResultadoFormula = { total: number; detalhe: string } | { erro: string };

/** Avisa o painel "Rolagens" para buscar já, sem esperar a próxima consulta. */
export function avisarRolagem() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("rolagem-feita"));
}

/**
 * Rola a fórmula de um campo (bloco "Rolagem", cartões). Numa ficha de verdade, o servidor sorteia
 * com os valores guardados e a mesa vê; na ficha em branco ou na prévia, rola só no navegador.
 */
export function useRolarFormula(definicao: Definicao | undefined, valores: ValoresFicha) {
  const alvo = useContext(ContextoRolagem);
  return async (rotulo: string, formula: string): Promise<ResultadoFormula> => {
    if (alvo && !("sistemaId" in alvo)) {
      try {
        const r = await rolarExpressao(alvo, rotulo, formula);
        avisarRolagem();
        return r.ok ? { total: r.resultado.total, detalhe: r.resultado.detalhe } : { erro: r.erro };
      } catch {
        return { erro: "Sem conexão com o servidor. Tente de novo." };
      }
    }
    try {
      const r = avaliar(formula, definicao ? variaveisDaFicha(definicao, valores) : {});
      return { total: r.total, detalhe: detalharExpressao(r) };
    } catch (e) {
      return { erro: e instanceof ErroExpressao ? e.message : "Fórmula inválida." };
    }
  };
}
