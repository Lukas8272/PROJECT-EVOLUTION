import type { Regras } from "@/lib/sistemas/definicao";
import { sorteioPadrao, type Sorteador } from "./expressao";
import { lerResultado, proximaCadencia, rolarTeste, type Leitura, type Modo, type ResultadoTeste } from "./teste";

export interface PedidoTeste {
  /** Nome do que está sendo testado ("Força", ou "Só o dado"). */
  rotulo: string;
  /** Valor do atributo; null para rolar só o dado. */
  atributo: number | null;
  modificador?: number;
  modo?: Modo;
  dadosFisicos?: number[];
  /** Bônus de cadência acumulado antes desta rolagem. */
  cadencia?: number;
}

export interface ResultadoResolvido {
  rotulo: string;
  regra: Regras["modo"];
  lados: number;
  teste: ResultadoTeste;
  atributo: number | null;
  modificador: number;
  cadenciaAplicada: number;
  total: number;
  /** Só no modo "abaixo": valor a não ultrapassar e se passou. */
  alvo: number | null;
  sucesso: boolean | null;
  leitura: Leitura;
  /** Cadência para a próxima rolagem (0 quando a regra está desligada). */
  proximaCadencia: number;
  feitoEm: number;
}

/** Faz um teste de atributo seguindo as regras do sistema. */
export function resolverTeste(regras: Regras, pedido: PedidoTeste, sortear: Sorteador = sorteioPadrao): ResultadoResolvido {
  const modificador = pedido.modificador ?? 0;
  const atributo = pedido.atributo;
  const modo = regras.vantagem ? (pedido.modo ?? "normal") : "normal";
  const dadosFisicos = regras.dadoFisico ? pedido.dadosFisicos : undefined;

  if (regras.modo === "abaixo") {
    const teste = rolarTeste({ lados: regras.dado, modo, dadosFisicos, melhor: "menor" }, sortear);
    const alvo = atributo === null ? null : atributo + modificador;
    return {
      rotulo: pedido.rotulo,
      regra: "abaixo",
      lados: regras.dado,
      teste,
      atributo,
      modificador,
      cadenciaAplicada: 0,
      total: teste.escolhido,
      alvo,
      sucesso: alvo === null ? null : teste.escolhido <= alvo,
      leitura: lerResultado(teste, regras.faixas, regras.especiais, regras.faixasLeem === "total"),
      proximaCadencia: 0,
      feitoEm: Date.now(),
    };
  }

  const cadenciaAplicada = regras.cadencia.ativo ? (pedido.cadencia ?? 0) : 0;
  const bonus = (atributo ?? 0) + modificador + cadenciaAplicada;
  const teste = rolarTeste({ lados: regras.dado, bonus, modo, dadosFisicos }, sortear);
  return {
    rotulo: pedido.rotulo,
    regra: "somar",
    lados: regras.dado,
    teste,
    atributo,
    modificador,
    cadenciaAplicada,
    total: teste.total,
    alvo: null,
    sucesso: null,
    leitura: lerResultado(teste, regras.faixas, regras.especiais, regras.faixasLeem === "total"),
    proximaCadencia: regras.cadencia.ativo
      ? proximaCadencia(cadenciaAplicada, teste.total, regras.cadencia.limite, regras.cadencia.passo)
      : 0,
    feitoEm: Date.now(),
  };
}

/** Texto curto da fórmula, para títulos e histórico: "d100 + 10", "rolar ≤ 45". */
export function descreverTeste(regras: Regras, atributo: number | null, modificador = 0): string {
  const mod = modificador ? ` ${modificador > 0 ? "+" : "−"} ${Math.abs(modificador)}` : "";
  if (atributo === null) return `d${regras.dado}${mod}`;
  if (regras.modo === "abaixo") return `d${regras.dado} ≤ ${atributo + modificador}`;
  return `d${regras.dado} + ${atributo}${mod}`;
}
