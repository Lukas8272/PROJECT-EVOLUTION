import { describe, expect, it } from "vitest";
import { esquemaPagina, novoBloco, type Bloco, type Pagina } from "./definicao";
import { layoutAutomatico, layoutEfetivo, mesmoLayout, ordemDeLeitura } from "./layout";

function pagina(...blocos: Bloco[]): Pagina {
  return { id: "pagina1", titulo: "Ficha", blocos };
}

const texto = (id: string, largura: "metade" | "inteira" = "metade") => ({ ...novoBloco("texto", []), id, largura });

describe("layout automático", () => {
  it("encaixa meias larguras lado a lado e quebra a linha", () => {
    const p = pagina(texto("aaaa"), texto("bbbb"), texto("cccc"), { ...novoBloco("texto_longo", []), id: "dddd" });
    expect(layoutAutomatico(p, "computador")).toEqual([
      { i: "aaaa", x: 0, y: 0, w: 6, h: 2 },
      { i: "bbbb", x: 6, y: 0, w: 6, h: 2 },
      { i: "cccc", x: 0, y: 2, w: 6, h: 2 },
      { i: "dddd", x: 0, y: 4, w: 12, h: 4 },
    ]);
    expect(layoutAutomatico(p, "celular")[1]).toEqual({ i: "bbbb", x: 2, y: 0, w: 2, h: 2 });
  });
});

describe("layout efetivo", () => {
  it("usa o personalizado, ignora campos apagados e encaixa os novos no fim", () => {
    const p: Pagina = {
      ...pagina(texto("aaaa"), texto("novo", "inteira")),
      layout: {
        computador: [
          { i: "aaaa", x: 3, y: 1, w: 9, h: 3 },
          { i: "apagado", x: 0, y: 0, w: 3, h: 1 },
        ],
      },
    };
    expect(layoutEfetivo(p, "computador")).toEqual([
      { i: "aaaa", x: 3, y: 1, w: 9, h: 3 },
      { i: "novo", x: 0, y: 4, w: 12, h: 2 },
    ]);
    // celular continua automático
    expect(layoutEfetivo(p, "celular")[0]).toMatchObject({ i: "aaaa", x: 0, y: 0, w: 2 });
  });

  it("ordem de leitura e comparação", () => {
    const itens = [
      { i: "b", x: 6, y: 0, w: 6, h: 2 },
      { i: "a", x: 0, y: 0, w: 6, h: 2 },
      { i: "c", x: 0, y: 2, w: 12, h: 2 },
    ];
    expect(ordemDeLeitura(itens).map((i) => i.i)).toEqual(["a", "b", "c"]);
    expect(mesmoLayout(itens, [...itens].reverse())).toBe(true);
    expect(mesmoLayout(itens, [{ ...itens[0], h: 3 }, itens[1], itens[2]])).toBe(false);
  });

  it("validação recusa item que passa da borda", () => {
    const p = { ...pagina(texto("aaaa")), layout: { celular: [{ i: "aaaa", x: 3, y: 0, w: 2, h: 2 }] } };
    expect(esquemaPagina.safeParse(p).success).toBe(false);
  });
});
