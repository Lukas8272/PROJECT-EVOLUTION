import { describe, expect, it } from "vitest";
import { esquemaRegras } from "@/lib/sistemas/definicao";
import { descreverTeste, resolverTeste } from "./resolver";

const fila = (...valores: number[]) => {
  let i = 0;
  return () => valores[i++];
};

/** Regras do Metrish conforme o documento do sistema. */
const metrish = esquemaRegras.parse({
  dado: 100,
  modo: "somar",
  faixasLeem: "total",
  faixas: [
    { min: 1, max: 1, rotulo: "Medíocre" },
    { min: 2, max: 20, rotulo: "Ruim" },
    { min: 21, max: 40, rotulo: "Mediano" },
    { min: 41, max: 50, rotulo: "Razoável" },
    { min: 60, max: 70, rotulo: "Bom" },
  ],
  especiais: [
    { valor: 69, rotulo: "69: efetividade de 100%", natural: false },
    { valor: 100, rotulo: "100 natural: garantido", natural: true },
  ],
  cadencia: { ativo: true, limite: 50, passo: 5 },
});

describe("resolverTeste: somar (Metrish)", () => {
  it("soma dado + atributo + modificador e lê a faixa", () => {
    const r = resolverTeste(metrish, { rotulo: "Força", atributo: 10, modificador: 2 }, fila(55));
    expect(r.total).toBe(67);
    expect(r.leitura.faixa).toBe("Bom");
    expect(r.sucesso).toBeNull();
  });

  it("marca o 69 no total e o 100 natural", () => {
    expect(resolverTeste(metrish, { rotulo: "Foco", atributo: 9 }, fila(60)).leitura.especiais).toEqual([
      "69: efetividade de 100%",
    ]);
    expect(resolverTeste(metrish, { rotulo: "Foco", atributo: 9 }, fila(100)).leitura.especiais).toEqual([
      "100 natural: garantido",
    ]);
  });

  it("aplica e acumula a cadência (exemplo do documento)", () => {
    const r1 = resolverTeste(metrish, { rotulo: "Força", atributo: 5, cadencia: 0 }, fila(47));
    expect([r1.total, r1.proximaCadencia]).toEqual([52, 5]);
    const r2 = resolverTeste(metrish, { rotulo: "Força", atributo: 5, cadencia: r1.proximaCadencia }, fila(55));
    expect([r2.total, r2.cadenciaAplicada, r2.proximaCadencia]).toEqual([65, 5, 10]);
    const r3 = resolverTeste(metrish, { rotulo: "Força", atributo: 5, cadencia: r2.proximaCadencia }, fila(10));
    expect([r3.total, r3.proximaCadencia]).toEqual([25, 0]);
  });

  it("aceita o dado físico", () => {
    const r = resolverTeste(metrish, { rotulo: "Sorte", atributo: 3, dadosFisicos: [80] });
    expect(r.total).toBe(83);
    expect(r.teste.fisico).toBe(true);
  });

  it("só o dado: sem atributo", () => {
    expect(resolverTeste(metrish, { rotulo: "Só o dado", atributo: null }, fila(33)).total).toBe(33);
  });
});

describe("resolverTeste: rolar abaixo", () => {
  const coc = esquemaRegras.parse({ dado: 100, modo: "abaixo", faixasLeem: "dado" });

  it("sucesso quando o dado não passa do atributo", () => {
    expect(resolverTeste(coc, { rotulo: "Furtividade", atributo: 50 }, fila(50)).sucesso).toBe(true);
    expect(resolverTeste(coc, { rotulo: "Furtividade", atributo: 50 }, fila(51)).sucesso).toBe(false);
  });

  it("vantagem fica com o menor dado", () => {
    const r = resolverTeste(coc, { rotulo: "Furtividade", atributo: 50, modo: "vantagem" }, fila(70, 30));
    expect(r.teste.escolhido).toBe(30);
    expect(r.sucesso).toBe(true);
  });

  it("ignora vantagem quando o sistema não usa", () => {
    const semVantagem = esquemaRegras.parse({ dado: 20, vantagem: false });
    const r = resolverTeste(semVantagem, { rotulo: "X", atributo: 1, modo: "vantagem" }, fila(4, 19));
    expect(r.teste.dados).toEqual([4]);
  });
});

describe("descreverTeste", () => {
  it("monta o texto da fórmula", () => {
    expect(descreverTeste(metrish, 10)).toBe("d100 + 10");
    expect(descreverTeste(metrish, 10, -2)).toBe("d100 + 10 − 2");
    expect(descreverTeste(metrish, null)).toBe("d100");
    expect(descreverTeste(esquemaRegras.parse({ modo: "abaixo", dado: 100 }), 45)).toBe("d100 ≤ 45");
  });
});
