/**
 * Expressões de dados e fórmulas, usadas por qualquer sistema criado no construtor.
 *
 * Aceita:  2d6+3 · d100 + Forca · 1d6 + 0.4 * Bruto · floor(Conversao / 5) · max(1, d4 - 1)
 * - dados com qualquer número de lados (d4, d50, d64, d100…)
 * - números com ponto ou vírgula decimal (0.4 ou 0,4)
 * - atributos da ficha pelo nome (sem diferenciar maiúsculas nem acentos)
 * - + - * / parênteses e as funções floor, ceil, round, min, max, abs
 */

export type Sorteador = (lados: number) => number;

export const sorteioPadrao: Sorteador = (lados) => {
  const buffer = new Uint32Array(1);
  // Rejeição para não enviesar quando 2^32 não é múltiplo de lados.
  const limite = Math.floor(0x100000000 / lados) * lados;
  let valor: number;
  do {
    crypto.getRandomValues(buffer);
    valor = buffer[0];
  } while (valor >= limite);
  return (valor % lados) + 1;
};

export interface DadoRolado {
  expressao: string; // ex.: "2d6"
  lados: number;
  resultados: number[];
}

export interface ResultadoExpressao {
  total: number;
  dados: DadoRolado[];
}

export class ErroExpressao extends Error {}

const MAX_DADOS = 100;
const MAX_LADOS = 10_000;

type Token =
  | { tipo: "numero"; valor: number }
  | { tipo: "dado"; quantidade: number; lados: number; texto: string }
  | { tipo: "nome"; valor: string }
  | { tipo: "op"; valor: "+" | "-" | "*" | "/" | "(" | ")" | "," };

/** Normaliza nomes de atributo: "Resistência" e "resistencia" são o mesmo. */
export function normalizarAtributo(nome: string): string {
  return nome.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
}

function tokenizar(fonte: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < fonte.length) {
    const resto = fonte.slice(i);
    const espaco = /^\s+/.exec(resto);
    if (espaco) {
      i += espaco[0].length;
      continue;
    }
    // Dado: "d6", "2d6", "3D20" — mas não "Destreza".
    const dado = /^(\d*)[dD](\d+)(?![\p{L}\p{N}_])/u.exec(resto);
    if (dado) {
      const quantidade = dado[1] === "" ? 1 : Number(dado[1]);
      const lados = Number(dado[2]);
      if (quantidade < 1 || quantidade > MAX_DADOS) throw new ErroExpressao(`Use de 1 a ${MAX_DADOS} dados por vez.`);
      if (lados < 2 || lados > MAX_LADOS) throw new ErroExpressao(`Dado inválido: d${lados}.`);
      tokens.push({ tipo: "dado", quantidade, lados, texto: `${quantidade}d${lados}` });
      i += dado[0].length;
      continue;
    }
    const numero = /^\d+(?:[.,]\d+)?/.exec(resto);
    if (numero) {
      tokens.push({ tipo: "numero", valor: Number(numero[0].replace(",", ".")) });
      i += numero[0].length;
      continue;
    }
    const nome = /^[\p{L}_][\p{L}\p{N}_]*/u.exec(resto);
    if (nome) {
      tokens.push({ tipo: "nome", valor: nome[0] });
      i += nome[0].length;
      continue;
    }
    const op = resto[0];
    if ("+-*/(),".includes(op)) {
      tokens.push({ tipo: "op", valor: op as "+" });
      i += 1;
      continue;
    }
    throw new ErroExpressao(`Caractere inesperado: "${op}"`);
  }
  return tokens;
}

const FUNCOES: Record<string, (args: number[]) => number> = {
  floor: (a) => Math.floor(um(a, "floor")),
  ceil: (a) => Math.ceil(um(a, "ceil")),
  round: (a) => Math.round(um(a, "round")),
  abs: (a) => Math.abs(um(a, "abs")),
  min: (a) => {
    if (a.length === 0) throw new ErroExpressao("min() precisa de valores.");
    return Math.min(...a);
  },
  max: (a) => {
    if (a.length === 0) throw new ErroExpressao("max() precisa de valores.");
    return Math.max(...a);
  },
};

function um(args: number[], nome: string): number {
  if (args.length !== 1) throw new ErroExpressao(`${nome}() recebe exatamente 1 valor.`);
  return args[0];
}

/**
 * Avalia uma expressão. `variaveis` são os atributos/campos numéricos da ficha.
 * Gramática: soma := produto (('+'|'-') produto)* ; produto := unario (('*'|'/') unario)* ;
 * unario := '-' unario | primario ; primario := numero | dado | nome | nome '(' args ')' | '(' soma ')'
 */
export function avaliar(
  fonte: string,
  variaveis: Record<string, number> = {},
  sortear: Sorteador = sorteioPadrao,
): ResultadoExpressao {
  const tokens = tokenizar(fonte);
  if (tokens.length === 0) throw new ErroExpressao("Expressão vazia.");

  const mapa = new Map(Object.entries(variaveis).map(([k, v]) => [normalizarAtributo(k), v]));
  const dados: DadoRolado[] = [];
  let pos = 0;

  const espiar = () => tokens[pos];
  const ehOp = (v: string) => {
    const t = tokens[pos];
    return t?.tipo === "op" && t.valor === v;
  };
  const esperar = (v: string) => {
    if (!ehOp(v)) throw new ErroExpressao(`Esperava "${v}".`);
    pos++;
  };

  function soma(): number {
    let valor = produto();
    while (ehOp("+") || ehOp("-")) {
      const op = (tokens[pos++] as { valor: string }).valor;
      const direita = produto();
      valor = op === "+" ? valor + direita : valor - direita;
    }
    return valor;
  }

  function produto(): number {
    let valor = unario();
    while (ehOp("*") || ehOp("/")) {
      const op = (tokens[pos++] as { valor: string }).valor;
      const direita = unario();
      if (op === "/" && direita === 0) throw new ErroExpressao("Divisão por zero.");
      valor = op === "*" ? valor * direita : valor / direita;
    }
    return valor;
  }

  function unario(): number {
    if (ehOp("-")) {
      pos++;
      return -unario();
    }
    if (ehOp("+")) {
      pos++;
      return unario();
    }
    return primario();
  }

  function primario(): number {
    const t = espiar();
    if (!t) throw new ErroExpressao("A expressão terminou no meio.");
    pos++;
    switch (t.tipo) {
      case "numero":
        return t.valor;
      case "dado": {
        const resultados = Array.from({ length: t.quantidade }, () => sortear(t.lados));
        dados.push({ expressao: t.texto, lados: t.lados, resultados });
        return resultados.reduce((a, b) => a + b, 0);
      }
      case "nome": {
        const chave = normalizarAtributo(t.valor);
        if (ehOp("(")) {
          const funcao = FUNCOES[chave];
          if (!funcao) throw new ErroExpressao(`Função desconhecida: ${t.valor}`);
          pos++;
          const args: number[] = [];
          if (!ehOp(")")) {
            args.push(soma());
            while (ehOp(",")) {
              pos++;
              args.push(soma());
            }
          }
          esperar(")");
          return funcao(args);
        }
        const valor = mapa.get(chave);
        if (valor === undefined) throw new ErroExpressao(`Atributo desconhecido: ${t.valor}`);
        return valor;
      }
      case "op":
        if (t.valor === "(") {
          const valor = soma();
          esperar(")");
          return valor;
        }
        throw new ErroExpressao(`Sinal fora do lugar: "${t.valor}"`);
    }
  }

  const total = soma();
  if (pos < tokens.length) throw new ErroExpressao("Sobrou algo no fim da expressão.");
  // Arredonda ruído de ponto flutuante (0.1 + 0.2) sem perder casas reais.
  return { total: Math.round(total * 1e6) / 1e6, dados };
}

/** Confere se a expressão é válida (útil no construtor) sem rolar de verdade. */
export function validar(fonte: string, nomesAtributos: string[]): string | null {
  try {
    avaliar(fonte, Object.fromEntries(nomesAtributos.map((n) => [n, 1])), () => 1);
    return null;
  } catch (e) {
    return e instanceof ErroExpressao ? e.message : "Expressão inválida.";
  }
}
