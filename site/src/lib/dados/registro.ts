import type { NovaRolagem, Rolagem } from "@/lib/db/tipos";
import type { ResultadoExpressao } from "./expressao";
import type { ResultadoResolvido } from "./resolver";

/**
 * Transforma resultados de rolagem em registros para o banco e para o painel da mesa.
 * Funções puras: o servidor sorteia, estas só descrevem.
 */

export interface OrigemRolagem {
  usuarioId: string;
  sistemaId: string | null;
  campanhaId: string | null;
  personagemId: string | null;
  secreta: boolean;
}

/** Onde a rolagem acontece: numa ficha, na ficha em branco de um sistema ou direto na mesa. */
export type AlvoRolagem = { personagemId: string } | { sistemaId: string } | { mesaId: string };

/** Dados avulsos rápidos do painel. */
export const DADOS_RAPIDOS = [4, 6, 8, 10, 12, 20, 100] as const;

/** "2d6 [3, 5] · 1d4 [2]" — cada grupo de dados com o que saiu. */
export function detalharExpressao(r: ResultadoExpressao): string {
  return r.dados.map((d) => `${d.expressao} [${d.resultados.join(", ")}]`).join(" · ");
}

export function registroDeExpressao(origem: OrigemRolagem, rotulo: string, expressao: string, r: ResultadoExpressao): NovaRolagem {
  const dados = r.dados.flatMap((d) => d.resultados);
  const lados = r.dados.reduce((m, d) => Math.max(m, d.lados), 0);
  return {
    ...origem,
    rotulo,
    regra: "livre",
    expressao,
    detalhe: detalharExpressao(r),
    fisico: false,
    lados,
    dados,
    escolhido: dados[0] ?? 0,
    total: r.total,
    faixa: null,
    especiais: [],
    sucesso: null,
  };
}

/** "d100 + 45", "d100 ≤ 60" ou "d20" (só o dado). */
export function expressaoDoTeste(r: Pick<ResultadoResolvido, "lados" | "regra" | "atributo" | "modificador" | "cadenciaAplicada" | "alvo">): string {
  if (r.regra === "abaixo") return r.alvo === null ? `d${r.lados}` : `d${r.lados} ≤ ${r.alvo}`;
  const soma = (r.atributo ?? 0) + r.modificador + r.cadenciaAplicada;
  return soma ? `d${r.lados} ${soma > 0 ? "+" : "−"} ${Math.abs(soma)}` : `d${r.lados}`;
}

export function registroDeTeste(origem: OrigemRolagem, r: ResultadoResolvido, fisico: boolean): NovaRolagem {
  const dados = r.teste.dados;
  const partes = [`d${r.lados}`, dados.length > 1 ? ` [${dados.join(", ")}] → ${r.teste.escolhido}` : ` [${r.teste.escolhido}]`];
  if (r.regra === "somar") {
    const soma = (r.atributo ?? 0) + r.modificador + r.cadenciaAplicada;
    if (soma) partes.push(` ${soma > 0 ? "+" : "−"} ${Math.abs(soma)}`);
  } else if (r.alvo !== null) {
    partes.push(` ≤ ${r.alvo}`);
  }
  return {
    ...origem,
    rotulo: r.rotulo,
    regra: r.regra,
    expressao: expressaoDoTeste(r),
    detalhe: partes.join(""),
    fisico,
    lados: r.lados,
    dados,
    escolhido: r.teste.escolhido,
    total: r.total,
    faixa: r.leitura.faixa,
    especiais: r.leitura.especiais,
    sucesso: r.sucesso,
  };
}

/** O que o painel da mesa recebe de cada rolagem (sem ids internos de usuário além do autor). */
export interface RolagemDaMesa {
  id: string;
  autorId: string;
  autor: string;
  personagem: string | null;
  rotulo: string;
  expressao: string;
  detalhe: string;
  total: number;
  faixa: string | null;
  especiais: string[];
  sucesso: boolean | null;
  critico: boolean;
  desastre: boolean;
  secreta: boolean;
  fisico: boolean;
  criadoEm: string;
}

export function paraPainel(r: Rolagem, autor: string, personagem: string | null): RolagemDaMesa {
  const teste = r.regra !== "livre";
  return {
    id: r.id,
    autorId: r.usuarioId,
    autor,
    personagem,
    rotulo: r.rotulo,
    expressao: r.expressao,
    detalhe: r.detalhe,
    total: r.total,
    faixa: r.faixa,
    especiais: r.especiais,
    sucesso: r.sucesso,
    critico: teste && r.escolhido === r.lados,
    desastre: teste && r.escolhido === 1,
    secreta: r.secreta,
    fisico: r.fisico,
    criadoEm: r.criadoEm,
  };
}
