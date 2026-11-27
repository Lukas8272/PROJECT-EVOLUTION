/**
 * Leitura das barras (vida, mana, sanidade…), igual em todo o site: ficha, mesa, Escudo e combate.
 * - O jogador digita o atual e o máximo; a barra mostra a fração (ou a porcentagem, se o
 *   construtor marcou "mostrar como porcentagem").
 * - O máximo pode vir de uma fórmula do construtor; aí a barra segue a fórmula.
 * - O atual pode ficar negativo (inconsciente, morrendo…); a barra desenhada fica vazia
 *   e o número aparece em vermelho. Não passa do máximo.
 */

/** Piso de segurança para não aceitar números absurdos. */
export const MINIMO_BARRA = -1_000_000;

export interface LeituraBarra {
  atual: number;
  maximo: number;
  /** 0 a 1, para desenhar a barra (negativo desenha vazio). */
  fracao: number;
  /** Porcentagem do atual sobre o máximo, arredondada (pode ser negativa). */
  porcento: number;
  negativo: boolean;
}

export function limitarAtual(atual: number, maximo: number): number {
  return Math.min(maximo, Math.max(MINIMO_BARRA, atual));
}

export function lerBarra(bloco: { maximo: number }, valor: unknown, maximoCalculado?: number): LeituraBarra {
  const obj = valor && typeof valor === "object" && !Array.isArray(valor) ? (valor as { atual?: unknown; maximo?: unknown }) : {};
  const guardado = typeof obj.maximo === "number" && Number.isFinite(obj.maximo) && obj.maximo > 0 ? obj.maximo : bloco.maximo;
  const maximo = Math.max(1, maximoCalculado ?? guardado);
  const atual = limitarAtual(typeof obj.atual === "number" && Number.isFinite(obj.atual) ? obj.atual : maximo, maximo);
  return {
    atual,
    maximo,
    fracao: Math.min(1, Math.max(0, atual / maximo)),
    porcento: Math.round((atual / maximo) * 100),
    negativo: atual < 0,
  };
}

/** Texto curto da barra: "45%" ou "45 / 100". */
export function textoBarra(l: Pick<LeituraBarra, "atual" | "maximo" | "porcento">, porcentagem: boolean): string {
  return porcentagem ? `${l.porcento}%` : `${l.atual} / ${l.maximo}`;
}
