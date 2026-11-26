import { avaliar, ErroExpressao, normalizarAtributo } from "@/lib/dados/expressao";
import type { Definicao, ValorCampo, ValoresFicha } from "./definicao";

/**
 * Cálculos da ficha: totais (base + bônus), campos calculados e máximos de barra por fórmula.
 * Tudo vem da definição do sistema; nada aqui conhece regra de RPG.
 */

/** Chave onde fica guardado o bônus de um atributo/perícia com "Base + Bônus = Total". */
export const chaveBonus = (chave: string) => `${chave}__bonus`;

export interface ResultadoCalculo {
  /** Números da ficha por chave (atributos já com bônus, calculados, barras pelo atual). */
  variaveis: Record<string, number>;
  /** Valor de cada campo calculado, ou o erro que impediu calcular. */
  calculados: Record<string, { valor: number } | { erro: string }>;
  /** Máximo de cada barra que usa fórmula. */
  maximos: Record<string, number>;
  /** Base e bônus de cada atributo/perícia com bônus ligado. */
  partes: Record<string, { base: number; bonus: number }>;
}

/** Campos calculados não podem sortear: o valor tem que ser o mesmo toda vez que a ficha abre. */
const semDados = () => {
  throw new ErroExpressao("Campo calculado não pode rolar dados.");
};

const numero = (v: ValorCampo | undefined, padrao: number) => (typeof v === "number" && Number.isFinite(v) ? v : padrao);

/** Diz se a fórmula usa dados (ex.: 1d6), para o construtor avisar. */
export function usaDados(formula: string): boolean {
  return /(^|[^a-z_0-9])\d*d\d+/i.test(formula);
}

export function calcularFicha(def: Definicao, valores: ValoresFicha): ResultadoCalculo {
  const variaveis: Record<string, number> = {};
  const partes: ResultadoCalculo["partes"] = {};
  const blocos = def.paginas.flatMap((p) => p.blocos);

  for (const bloco of blocos) {
    const v = valores[bloco.chave];
    switch (bloco.tipo) {
      case "atributos":
      case "pericias":
        for (const item of bloco.itens) {
          const base = numero(valores[item.chave], bloco.padrao);
          const bonus = bloco.bonus ? numero(valores[chaveBonus(item.chave)], 0) : 0;
          if (bloco.bonus) partes[item.chave] = { base, bonus };
          variaveis[item.chave] = base + bonus;
        }
        break;
      case "numero":
        variaveis[bloco.chave] = numero(v, bloco.min ?? 0);
        break;
      case "recurso":
        variaveis[bloco.chave] = numero(v, bloco.maximo);
        break;
      case "barra":
        variaveis[bloco.chave] = v && typeof v === "object" && !Array.isArray(v) && "atual" in v ? v.atual : bloco.maximo;
        break;
    }
  }

  // Calculados podem depender uns dos outros: resolve em rodadas até não andar mais.
  const calculados: ResultadoCalculo["calculados"] = {};
  let pendentes = blocos.filter((b) => b.tipo === "calculado");
  const ultimoErro = new Map<string, string>();
  while (pendentes.length) {
    const resto: typeof pendentes = [];
    for (const b of pendentes) {
      if (b.tipo !== "calculado") continue;
      try {
        const bruto = avaliar(b.formula, variaveis, semDados).total;
        const fator = 10 ** b.casas;
        const valor = Math.round(bruto * fator) / fator;
        calculados[b.chave] = { valor };
        variaveis[b.chave] = valor;
      } catch (e) {
        ultimoErro.set(b.chave, e instanceof Error ? e.message : "Fórmula inválida.");
        resto.push(b);
      }
    }
    if (resto.length === pendentes.length) break;
    pendentes = resto;
  }
  const nomesPendentes = new Set(pendentes.map((b) => normalizarAtributo(b.chave)));
  for (const b of pendentes) {
    const erro = ultimoErro.get(b.chave) ?? "Fórmula inválida.";
    const nome = /desconhecido: (.+)$/.exec(erro)?.[1];
    calculados[b.chave] = { erro: nome && nomesPendentes.has(normalizarAtributo(nome)) ? "Fórmula em círculo (um campo depende do outro)." : erro };
  }

  const maximos: Record<string, number> = {};
  for (const b of blocos) {
    if (b.tipo !== "barra" || !b.formulaMaximo.trim() || b.porcentagem) continue;
    try {
      maximos[b.chave] = Math.max(1, Math.round(avaliar(b.formulaMaximo, variaveis, semDados).total));
    } catch {
      // Fórmula com erro: a barra usa o máximo guardado.
    }
  }
  return { variaveis, calculados, maximos, partes };
}

/** Números da ficha para as fórmulas (botão de rolagem, iniciativa, combate). */
export function variaveisDaFicha(def: Definicao, valores: ValoresFicha): Record<string, number> {
  return calcularFicha(def, valores).variaveis;
}

/** Campos que viram número nas fórmulas (os únicos que fazem sentido nos chips e na validação). */
export function chavesNumericas(def: Definicao, excetoId?: string): string[] {
  const chaves: string[] = [];
  for (const p of def.paginas) {
    for (const b of p.blocos) {
      if (b.id === excetoId) continue;
      if (b.tipo === "atributos" || b.tipo === "pericias") chaves.push(...b.itens.map((i) => i.chave));
      if (b.tipo === "numero" || b.tipo === "recurso" || b.tipo === "barra" || b.tipo === "calculado") chaves.push(b.chave);
    }
  }
  return chaves;
}
