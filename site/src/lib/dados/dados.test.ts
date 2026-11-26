import { describe, expect, it } from "vitest";
import { avaliar, ErroExpressao, sorteioPadrao, validar } from "./expressao";
import { lerResultado, proximaCadencia, rolarTeste } from "./teste";

/** Sorteador previsível: devolve os valores da lista em ordem. */
const fila = (...valores: number[]) => {
  let i = 0;
  return () => valores[i++];
};

describe("avaliar expressões", () => {
  it("soma dados e números", () => {
    const r = avaliar("2d6+3", {}, fila(4, 5));
    expect(r.total).toBe(12);
    expect(r.dados).toEqual([{ expressao: "2d6", lados: 6, resultados: [4, 5] }]);
  });

  it("teste do Metrish: d100 + atributo", () => {
    expect(avaliar("d100 + Forca", { Força: 10 }, fila(47)).total).toBe(57);
  });

  it("dano do Metrish: 1d6 + 0.4 × Bruto (exemplo do documento)", () => {
    expect(avaliar("1d6 + 0.4 * Bruto", { Bruto: 20 }, fila(5)).total).toBe(13);
    expect(avaliar("1d6 + 0,7 * Cirurgia", { Cirurgia: 20 }, fila(5)).total).toBe(19);
  });

  it("multiplicador crítico com floor", () => {
    expect(avaliar("1.4 + 0.1 * floor(Conversao / 5)", { Conversão: 25 }).total).toBe(1.9);
  });

  it("aceita dados incomuns (d50, d64)", () => {
    expect(avaliar("d64", {}, fila(64)).total).toBe(64);
    expect(avaliar("d50", {}, fila(1)).total).toBe(1);
  });

  it("não confunde atributo que começa com d com um dado", () => {
    expect(avaliar("Destreza + d4", { Destreza: 3 }, fila(2)).total).toBe(5);
  });

  it("respeita precedência, parênteses, sinal negativo e funções", () => {
    expect(avaliar("2 + 3 * 4").total).toBe(14);
    expect(avaliar("(2 + 3) * 4").total).toBe(20);
    expect(avaliar("-3 + 5").total).toBe(2);
    expect(avaliar("max(1, d4 - 3)", {}, fila(1)).total).toBe(1);
    expect(avaliar("min(2, 8, 5)").total).toBe(2);
  });

  it("dá erros claros", () => {
    expect(() => avaliar("d100 + Sanidade", {})).toThrow("Atributo desconhecido: Sanidade");
    expect(() => avaliar("2 +")).toThrow(ErroExpressao);
    expect(() => avaliar("4 / 0")).toThrow("Divisão por zero.");
    expect(() => avaliar("1000d6")).toThrow(ErroExpressao);
    expect(() => avaliar("2 $ 3")).toThrow(ErroExpressao);
  });

  it("validar devolve a mensagem sem rolar", () => {
    expect(validar("1d6 + 0.4 * Bruto", ["Bruto"])).toBeNull();
    expect(validar("1d6 + Capacidade", ["Bruto"])).toBe("Atributo desconhecido: Capacidade");
  });

  it("sorteio padrão fica sempre entre 1 e o número de lados", () => {
    for (let i = 0; i < 2000; i++) {
      const v = sorteioPadrao(6);
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(6);
    }
  });
});

describe("teste de atributo", () => {
  it("normal soma o bônus", () => {
    expect(rolarTeste({ lados: 20, bonus: 4 }, fila(9)).total).toBe(13);
  });

  it("vantagem fica com o maior (exemplo do ICON: dado 10 e 20, vale 20)", () => {
    const r = rolarTeste({ lados: 20, bonus: 10, modo: "vantagem" }, fila(10, 20));
    expect(r.dados).toEqual([10, 20]);
    expect(r.total).toBe(30);
  });

  it("vantagem 2 rola 3 dados; desvantagem fica com o menor", () => {
    expect(rolarTeste({ lados: 20, modo: "vantagem", extras: 2 }, fila(3, 7, 5)).escolhido).toBe(7);
    expect(rolarTeste({ lados: 20, modo: "desvantagem" }, fila(12, 4)).escolhido).toBe(4);
  });

  it("aceita o dado físico e confere os valores", () => {
    expect(rolarTeste({ lados: 20, bonus: 2, dadosFisicos: [17] }).total).toBe(19);
    expect(() => rolarTeste({ lados: 20, dadosFisicos: [21] })).toThrow("Cada dado vai de 1 a 20.");
    expect(() => rolarTeste({ lados: 20, modo: "vantagem", dadosFisicos: [5] })).toThrow("Informe 2 dados.");
  });

  it("lê faixas e valores especiais do Metrish", () => {
    const faixas = [
      { min: 1, max: 1, rotulo: "Medíocre" },
      { min: 2, max: 20, rotulo: "Ruim" },
      { min: 60, max: 70, rotulo: "Bom" },
      { min: 100, max: 100, rotulo: "Garantido" },
    ];
    const especiais = [
      { valor: 69, rotulo: "Crítico (vale 100%)", natural: false },
      { valor: 100, rotulo: "100 natural", natural: true },
    ];
    expect(lerResultado({ escolhido: 64, total: 69 }, faixas, especiais)).toEqual({
      faixa: "Bom",
      especiais: ["Crítico (vale 100%)"],
    });
    expect(lerResultado({ escolhido: 100, total: 110 }, faixas, especiais).especiais).toEqual(["100 natural"]);
    expect(lerResultado({ escolhido: 55, total: 60 }, faixas).faixa).toBeNull();
  });

  it("cadência acumula acima de 50 e zera abaixo (exemplo do documento)", () => {
    let acumulo = 0;
    acumulo = proximaCadencia(acumulo, 47 + 5); // 52
    expect(acumulo).toBe(5);
    acumulo = proximaCadencia(acumulo, 55 + 5 + acumulo); // 65
    expect(acumulo).toBe(10);
    acumulo = proximaCadencia(acumulo, 20 + 5 + acumulo); // 35
    expect(acumulo).toBe(0);
  });
});
