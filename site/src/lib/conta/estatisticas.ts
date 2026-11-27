import type { Rolagem } from "@/lib/db/tipos";

/**
 * Estatísticas da conta, iguais para qualquer sistema:
 * - crítico = o dado saiu no valor máximo (20 no d20, 100 no d100…);
 * - desastre = o dado saiu 1;
 * - sorte = média dos dados comparada com a média esperada (50% = normal).
 * Sucesso/falha só existe em sistemas de "rolar abaixo".
 */
export interface Estatisticas {
  total: number;
  criticos: number;
  desastres: number;
  sucessos: number;
  falhas: number;
  /** Rolagens que marcaram algum valor especial do sistema (69, 99…). */
  especiais: number;
  /** 0 a 100: onde a média dos dados ficou entre o pior (0) e o melhor (100) resultado possível. */
  indiceSorte: number | null;
  rotuloSorte: string;
  maiorTotal: Rolagem | null;
  maiorSequenciaCriticos: number;
  /** Atributo mais rolado. */
  favorito: { rotulo: string; vezes: number } | null;
  porSistema: { sistemaId: string | null; vezes: number }[];
}

export function rotularSorte(indice: number | null): string {
  if (indice === null) return "Sem rolagens ainda";
  if (indice >= 62) return "Abençoado pelos dados";
  if (indice >= 54) return "Sortudo";
  if (indice > 46) return "Equilibrado";
  if (indice > 38) return "Azarado";
  return "Amaldiçoado";
}

export function calcularEstatisticas(rolagens: readonly Rolagem[]): Estatisticas {
  let criticos = 0;
  let desastres = 0;
  let sucessos = 0;
  let falhas = 0;
  let especiais = 0;
  let somaRelativa = 0;
  let maiorTotal: Rolagem | null = null;
  let sequencia = 0;
  let maiorSequencia = 0;
  const contagemRotulos = new Map<string, number>();
  const contagemSistemas = new Map<string | null, number>();

  // A sequência de críticos é contada em ordem cronológica.
  // Dados avulsos ("2d6 + 3") não entram em críticos, sorte e sequências: só os testes do sistema.
  const cronologica = rolagens.filter((r) => r.regra !== "livre").sort((a, b) => a.criadoEm.localeCompare(b.criadoEm));
  for (const r of cronologica) {
    const critico = r.escolhido === r.lados;
    if (critico) criticos++;
    if (r.escolhido === 1) desastres++;
    if (r.sucesso === true) sucessos++;
    if (r.sucesso === false) falhas++;
    if (r.especiais.length) especiais++;

    // Posição do dado entre 1 e o máximo (0 = pior, 1 = melhor). Em "rolar abaixo", menor é melhor.
    const posicao = r.lados > 1 ? (r.escolhido - 1) / (r.lados - 1) : 0.5;
    somaRelativa += r.regra === "abaixo" ? 1 - posicao : posicao;

    if (r.regra === "somar" && (!maiorTotal || r.total > maiorTotal.total)) maiorTotal = r;

    sequencia = critico ? sequencia + 1 : 0;
    maiorSequencia = Math.max(maiorSequencia, sequencia);

    contagemRotulos.set(r.rotulo, (contagemRotulos.get(r.rotulo) ?? 0) + 1);
    contagemSistemas.set(r.sistemaId, (contagemSistemas.get(r.sistemaId) ?? 0) + 1);
  }

  const indiceSorte = cronologica.length ? Math.round((somaRelativa / cronologica.length) * 100) : null;
  const favoritoEntrada = [...contagemRotulos.entries()]
    .filter(([rotulo]) => rotulo !== "Só o dado")
    .sort((a, b) => b[1] - a[1])[0];

  return {
    total: rolagens.length,
    criticos,
    desastres,
    sucessos,
    falhas,
    especiais,
    indiceSorte,
    rotuloSorte: rotularSorte(indiceSorte),
    maiorTotal,
    maiorSequenciaCriticos: maiorSequencia,
    favorito: favoritoEntrada ? { rotulo: favoritoEntrada[0], vezes: favoritoEntrada[1] } : null,
    porSistema: [...contagemSistemas.entries()].map(([sistemaId, vezes]) => ({ sistemaId, vezes })).sort((a, b) => b.vezes - a.vezes),
  };
}
