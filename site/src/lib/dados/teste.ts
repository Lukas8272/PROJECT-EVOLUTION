import { ErroExpressao, sorteioPadrao, type Sorteador } from "./expressao";

/**
 * Teste de atributo configurável por sistema (estilo ICON e Metrish):
 * - modo normal, vantagem (rola mais e fica com o maior) ou desvantagem (fica com o menor);
 * - dado físico: o jogador informa os números que saíram na mesa;
 * - bônus somado (atributo + modificador).
 */
export type Modo = "normal" | "vantagem" | "desvantagem";

export interface OpcoesTeste {
  lados: number;
  bonus?: number;
  modo?: Modo;
  /** Quantos dados extras na vantagem/desvantagem (▲ = 1, ▲▲ = 2). Padrão 1. */
  extras?: number;
  /** Números do dado físico. Se vierem, nada é sorteado. */
  dadosFisicos?: number[];
  /** Qual dado é o "bom": o maior (padrão) ou o menor (sistemas de rolar abaixo). */
  melhor?: "maior" | "menor";
}

export interface ResultadoTeste {
  dados: number[];
  escolhido: number;
  bonus: number;
  total: number;
  modo: Modo;
  fisico: boolean;
}

export function quantidadeDeDados(modo: Modo, extras = 1): number {
  return modo === "normal" ? 1 : 1 + Math.max(1, extras);
}

export function rolarTeste(opcoes: OpcoesTeste, sortear: Sorteador = sorteioPadrao): ResultadoTeste {
  const { lados, bonus = 0, modo = "normal", extras = 1, dadosFisicos, melhor = "maior" } = opcoes;
  const quantidade = quantidadeDeDados(modo, extras);

  let dados: number[];
  if (dadosFisicos) {
    if (dadosFisicos.length !== quantidade) {
      throw new ErroExpressao(`Informe ${quantidade} ${quantidade === 1 ? "dado" : "dados"}.`);
    }
    for (const d of dadosFisicos) {
      if (!Number.isInteger(d) || d < 1 || d > lados) throw new ErroExpressao(`Cada dado vai de 1 a ${lados}.`);
    }
    dados = [...dadosFisicos];
  } else {
    dados = Array.from({ length: quantidade }, () => sortear(lados));
  }

  const bom = melhor === "maior" ? Math.max : Math.min;
  const ruim = melhor === "maior" ? Math.min : Math.max;
  const escolhido = modo === "vantagem" ? bom(...dados) : modo === "desvantagem" ? ruim(...dados) : dados[0];
  return { dados, escolhido, bonus, total: escolhido + bonus, modo, fisico: Boolean(dadosFisicos) };
}

/** Faixa de leitura: "02–20 Ruim", "60–70 Bom"… */
export interface Faixa {
  min: number;
  max: number;
  rotulo: string;
}

/** Valor com efeito próprio: 69 no Metrish, 1 e 20 naturais no d20… */
export interface ValorEspecial {
  valor: number;
  rotulo: string;
  /** true: compara com o dado puro; false: com o total (dado + bônus). */
  natural: boolean;
}

export interface Leitura {
  faixa: string | null;
  especiais: string[];
}

export function lerResultado(
  resultado: Pick<ResultadoTeste, "escolhido" | "total">,
  faixas: Faixa[] = [],
  especiais: ValorEspecial[] = [],
  /** As faixas leem o dado puro (padrão) ou o total. */
  faixasNoTotal = false,
): Leitura {
  const base = faixasNoTotal ? resultado.total : resultado.escolhido;
  const faixa = faixas.find((f) => base >= f.min && base <= f.max)?.rotulo ?? null;
  const marcados = especiais
    .filter((e) => (e.natural ? resultado.escolhido : resultado.total) === e.valor)
    .map((e) => e.rotulo);
  return { faixa, especiais: marcados };
}

/**
 * Bônus acumulativo (Cadência do Metrish): cada resultado acima do limite soma
 * `passo` ao próximo; um resultado abaixo zera. Devolve o novo acúmulo.
 */
export function proximaCadencia(acumuloAtual: number, totalComBonus: number, limite = 50, passo = 5): number {
  return totalComBonus > limite ? acumuloAtual + passo : 0;
}
