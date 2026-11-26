import { COLUNAS, type Bloco, type Dispositivo, type ItemLayout, type Pagina } from "./definicao";

/**
 * Geometria da grade (igual no modo Jogar, feito com CSS grid, e no modo
 * Organizar, feito com react-grid-layout): linhas de 28px e 12px de espaço.
 */
export const ALTURA_LINHA = 28;
export const ESPACO = 12;

/** Altura inicial de cada tipo, em linhas da grade. */
function alturaPadrao(bloco: Bloco, dispositivo: Dispositivo): number {
  const ajuda = bloco.ajuda ? 1 : 0;
  switch (bloco.tipo) {
    case "atributos": {
      // Quantos atributos cabem por linha (aproximado): 2 no celular ou em meia largura, 4 no computador.
      // Com Base + Bônus = Total, cada atributo ocupa uma linha inteira.
      const porLinha = bloco.bonus ? 1 : dispositivo === "celular" || bloco.largura === "metade" ? 2 : 4;
      return 3 + ajuda + Math.ceil(bloco.itens.length / porLinha) * 2;
    }
    case "pericias":
      // Busca + filtros + uma lista com rolagem própria.
      return Math.min(16, 5 + bloco.itens.length * 2) + ajuda;
    case "recurso":
    case "rolagem":
    case "acao":
      return 3 + ajuda;
    case "calculado":
      return 2 + ajuda;
    case "lista":
      return 6 + ajuda;
    case "inventario":
      return 10 + ajuda;
    case "cartoes":
      return 12 + ajuda;
    case "titulo":
      return 1 + ajuda;
    case "texto":
    case "numero":
    case "escolha":
      return 2 + ajuda;
    case "texto_longo":
      return 4 + ajuda;
    case "imagem":
      return 4 + ajuda;
    case "barra":
      return (bloco.porcentagem ? 3 : 4) + ajuda;
  }
}

/** Largura inicial: "meia largura" ocupa metade das colunas. */
function larguraPadrao(bloco: Bloco, dispositivo: Dispositivo): number {
  const colunas = COLUNAS[dispositivo];
  return bloco.largura === "metade" ? colunas / 2 : colunas;
}

/** Encaixa os blocos em ordem, da esquerda para a direita e de cima para baixo. */
function empilhar(blocos: Bloco[], dispositivo: Dispositivo, inicioY = 0): ItemLayout[] {
  const colunas = COLUNAS[dispositivo];
  const itens: ItemLayout[] = [];
  let x = 0;
  let y = inicioY;
  let alturaLinha = 0;
  for (const bloco of blocos) {
    const w = larguraPadrao(bloco, dispositivo);
    const h = alturaPadrao(bloco, dispositivo);
    if (x + w > colunas) {
      x = 0;
      y += alturaLinha;
      alturaLinha = 0;
    }
    itens.push({ i: bloco.id, x, y, w, h });
    x += w;
    alturaLinha = Math.max(alturaLinha, h);
  }
  return itens;
}

export function layoutAutomatico(pagina: Pagina, dispositivo: Dispositivo): ItemLayout[] {
  return empilhar(pagina.blocos, dispositivo);
}

export function temLayoutPersonalizado(pagina: Pagina, dispositivo: Dispositivo): boolean {
  return Boolean(pagina.layout?.[dispositivo]?.length);
}

/**
 * Layout usado de fato: o personalizado (sem itens de campos apagados e
 * ajustado às colunas) + os campos novos encaixados no fim.
 */
export function layoutEfetivo(pagina: Pagina, dispositivo: Dispositivo): ItemLayout[] {
  const salvo = pagina.layout?.[dispositivo];
  if (!salvo?.length) return layoutAutomatico(pagina, dispositivo);

  const colunas = COLUNAS[dispositivo];
  const ids = new Set(pagina.blocos.map((b) => b.id));
  const itens = salvo
    .filter((item) => ids.has(item.i))
    .map((item) => {
      const w = Math.min(Math.max(1, item.w), colunas);
      return { ...item, w, x: Math.min(item.x, colunas - w) };
    });

  const posicionados = new Set(itens.map((i) => i.i));
  const faltando = pagina.blocos.filter((b) => !posicionados.has(b.id));
  const fundo = itens.reduce((max, i) => Math.max(max, i.y + i.h), 0);
  return [...itens, ...empilhar(faltando, dispositivo, fundo)];
}

/** Dois itens ocupam algum quadrado em comum? */
function colidem(a: ItemLayout, b: ItemLayout): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** Sobe cada item o máximo possível sem bater em outro (como a grade faz ao arrastar). */
export function compactarVertical(itens: ItemLayout[]): ItemLayout[] {
  const prontos: ItemLayout[] = [];
  for (const item of ordemDeLeitura(itens)) {
    const novo = { ...item };
    while (novo.y > 0 && !prontos.some((p) => colidem({ ...novo, y: novo.y - 1 }, p))) novo.y--;
    // Se começou batendo (sobreposição), desce até achar espaço.
    while (prontos.some((p) => colidem(novo, p))) novo.y++;
    prontos.push(novo);
  }
  return prontos;
}

/** Altura de um cartão recolhido (só o título). */
export const ALTURA_MINIMIZADO = 2;

/**
 * Página com a disposição pessoal do personagem: layout próprio por dispositivo,
 * cartões recolhidos mais baixos e, com o encaixe ligado, tudo subindo para tapar os buracos.
 */
export function paginaPessoal(
  pagina: Pagina,
  pessoal: {
    layouts?: Record<string, { computador?: ItemLayout[]; celular?: ItemLayout[] }>;
    minimizados?: string[];
    encaixe?: boolean;
    sobreposicao?: boolean;
  },
  ocultos: string[] = [],
): Pagina {
  const meu = pessoal.layouts?.[pagina.id];
  const visiveis = { ...pagina, blocos: pagina.blocos.filter((b) => !ocultos.includes(b.id)) };
  const base: Pagina = { ...visiveis, layout: { ...pagina.layout, ...meu } };
  const encaixe = pessoal.encaixe ?? pagina.layout?.encaixe !== false;
  const minimizados = new Set(pessoal.minimizados ?? []);
  const ajustar = (d: Dispositivo) => {
    let itens = layoutEfetivo(base, d).map((i) => (minimizados.has(i.i) ? { ...i, h: Math.min(i.h, ALTURA_MINIMIZADO) } : i));
    if (encaixe && !pessoal.sobreposicao) itens = compactarVertical(itens);
    return itens;
  };
  return { ...base, layout: { computador: ajustar("computador"), celular: ajustar("celular"), encaixe } };
}

/** Ordem de leitura (cima → baixo, esquerda → direita), usada no leitor de tela e na navegação por teclado. */
export function ordemDeLeitura(itens: ItemLayout[]): ItemLayout[] {
  return [...itens].sort((a, b) => a.y - b.y || a.x - b.x);
}

/** Só i/x/y/w/h, sem os campos extras que a biblioteca acrescenta. */
export function limparItens(itens: readonly ItemLayout[]): ItemLayout[] {
  return itens.map(({ i, x, y, w, h }) => ({ i, x, y, w, h }));
}

export function mesmoLayout(a: readonly ItemLayout[], b: readonly ItemLayout[]): boolean {
  if (a.length !== b.length) return false;
  const mapa = new Map(b.map((i) => [i.i, i]));
  return a.every((i) => {
    const o = mapa.get(i.i);
    return o && o.x === i.x && o.y === i.y && o.w === i.w && o.h === i.h;
  });
}
