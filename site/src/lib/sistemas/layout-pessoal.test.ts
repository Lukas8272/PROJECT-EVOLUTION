import { describe, expect, it } from "vitest";
import { esquemaAparencia, esquemaBanner, esquemaMudanca } from "@/lib/personagens/validacao";
import { definicaoInicial, novoBloco, todasAsChaves, type Pagina } from "./definicao";
import { ALTURA_MINIMIZADO, compactarVertical, layoutEfetivo, paginaPessoal } from "./layout";

function paginaCom3(): Pagina {
  const def = definicaoInicial();
  for (const tipo of ["texto", "texto_longo", "barra"] as const) def.paginas[0].blocos.push(novoBloco(tipo, todasAsChaves(def)));
  return def.paginas[0];
}

describe("organização pessoal da ficha", () => {
  it("compactar sobe os cartões para tapar buracos", () => {
    const itens = compactarVertical([
      { i: "a", x: 0, y: 0, w: 12, h: 2 },
      { i: "b", x: 0, y: 10, w: 12, h: 3 },
    ]);
    expect(itens.find((i) => i.i === "b")?.y).toBe(2);
  });

  it("o layout do personagem substitui o do sistema só na ficha dele", () => {
    const pagina = paginaCom3();
    const [a, b, c] = pagina.blocos.map((x) => x.id);
    const meu = [
      { i: c, x: 0, y: 0, w: 12, h: 4 },
      { i: a, x: 0, y: 4, w: 6, h: 2 },
      { i: b, x: 6, y: 4, w: 6, h: 4 },
    ];
    const pessoal = paginaPessoal(pagina, { layouts: { [pagina.id]: { computador: meu } } });
    expect(pessoal.layout?.computador?.find((i) => i.i === c)).toMatchObject({ y: 0, w: 12 });
    // O sistema continua igual.
    expect(layoutEfetivo(pagina, "computador")[0].i).toBe(a);
  });

  it("cartão recolhido fica baixo e os de baixo sobem", () => {
    const pagina = paginaCom3();
    const [a, b] = pagina.blocos.map((x) => x.id);
    const normal = paginaPessoal(pagina, {});
    const recolhido = paginaPessoal(pagina, { minimizados: [b] });
    expect(recolhido.layout?.computador?.find((i) => i.i === b)?.h).toBe(ALTURA_MINIMIZADO);
    const yUltimo = (p: Pagina) => p.layout!.computador!.reduce((m, i) => Math.max(m, i.y), 0);
    expect(yUltimo(recolhido)).toBeLessThan(yUltimo(normal));
    expect(recolhido.layout?.computador?.find((i) => i.i === a)?.y).toBe(0);
  });

  it("cartão escondido sai da página (o valor continua guardado)", () => {
    const pagina = paginaCom3();
    const escondido = pagina.blocos[1].id;
    expect(paginaPessoal(pagina, {}, [escondido]).blocos.some((b) => b.id === escondido)).toBe(false);
  });

  it("com sobreposição ligada, não compacta (cartões podem ficar uns sobre os outros)", () => {
    const pagina = paginaCom3();
    const [a, b] = pagina.blocos.map((x) => x.id);
    const meu = [
      { i: a, x: 0, y: 0, w: 12, h: 4 },
      { i: b, x: 0, y: 1, w: 12, h: 4 },
    ];
    const p = paginaPessoal(pagina, { layouts: { [pagina.id]: { computador: meu } }, sobreposicao: true });
    expect(p.layout?.computador?.find((i) => i.i === b)?.y).toBe(1);
  });
});

describe("validação da aparência e do banner", () => {
  it("aceita estilos, layout e banner válidos", () => {
    const r = esquemaAparencia.safeParse({
      formato: 1,
      limpo: false,
      ocultos: [],
      estilos: { abc: { cor: "#a56bff", brilho: 1.5, cantos: false, fundo: true } },
      layouts: { pag1: { computador: [{ i: "abc", x: 0, y: 0, w: 6, h: 3 }] } },
      banner: { posicao: 30, altura: "alto", escurecer: 0.5, desfoque: 2, modo: "topo" },
    });
    expect(r.success).toBe(true);
  });

  it("recusa cor que não é hex e brilho fora do limite", () => {
    expect(esquemaAparencia.safeParse({ formato: 1, limpo: false, ocultos: [], estilos: { a: { cor: "red" } } }).success).toBe(false);
    expect(esquemaAparencia.safeParse({ formato: 1, limpo: false, ocultos: [], estilos: { a: { brilho: 9 } } }).success).toBe(false);
  });

  it("banner aceita GIF e link https, recusa o resto", () => {
    expect(esquemaBanner.safeParse("data:image/gif;base64,R0lGODlh").success).toBe(true);
    expect(esquemaBanner.safeParse("https://exemplo.com/fundo.gif").success).toBe(true);
    expect(esquemaBanner.safeParse("javascript:alert(1)").success).toBe(false);
    expect(esquemaBanner.safeParse("data:image/svg+xml;base64,AAAA").success).toBe(false);
    expect(esquemaMudanca.safeParse({ bannerUrl: "" }).success).toBe(true);
  });
});
