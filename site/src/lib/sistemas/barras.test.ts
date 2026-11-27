import { describe, expect, it } from "vitest";
import { mudarVidaDoToken, mudarVidaNaFicha } from "@/lib/mesas/combate";
import { lerBarra, textoBarra } from "./barras";
import { aplicarAcao, esquemaDefinicao } from "./definicao";

const bloco = { maximo: 100 };

describe("barras vitais", () => {
  it("usa o atual e o máximo digitados, também em porcentagem", () => {
    const l = lerBarra(bloco, { atual: 30, maximo: 60 });
    expect(l).toMatchObject({ atual: 30, maximo: 60, porcento: 50, fracao: 0.5, negativo: false });
    expect(textoBarra(l, true)).toBe("50%");
    expect(textoBarra(l, false)).toBe("30 / 60");
  });

  it("aceita atual negativo: barra vazia, porcentagem negativa", () => {
    const l = lerBarra(bloco, { atual: -15, maximo: 50 });
    expect(l).toMatchObject({ atual: -15, fracao: 0, porcento: -30, negativo: true });
  });

  it("não passa do máximo; máximo por fórmula manda", () => {
    expect(lerBarra(bloco, { atual: 150, maximo: 100 }).atual).toBe(100);
    expect(lerBarra(bloco, { atual: 40, maximo: 100 }, 80)).toMatchObject({ atual: 40, maximo: 80, porcento: 50 });
  });

  it("valor ausente ou estranho vira barra cheia com o máximo do construtor", () => {
    expect(lerBarra({ maximo: 10 }, undefined)).toMatchObject({ atual: 10, maximo: 10 });
    expect(lerBarra({ maximo: 10 }, { atual: "x", maximo: -3 })).toMatchObject({ atual: 10, maximo: 10 });
  });

  it("dano no combate pode deixar a vida negativa (ficha e token)", () => {
    const def = esquemaDefinicao.parse({
      paginas: [{ id: "pagina-1", titulo: "Ficha", blocos: [{ id: "bloco-vida", tipo: "barra", chave: "vida", rotulo: "Vida", maximo: 20, porcentagem: true }] }],
    });
    const r = mudarVidaNaFicha(def, { vida: { atual: 5, maximo: 20 } }, -12);
    expect(r).toMatchObject({ antes: 5, depois: -7, maximo: 20 });
    expect(mudarVidaDoToken({ atual: 3, maximo: 10 }, -8).atual).toBe(-5);
    expect(mudarVidaDoToken({ atual: 9, maximo: 10 }, 8).atual).toBe(10);
  });

  it("botão de ação pode levar a barra abaixo de zero e respeita o máximo digitado", () => {
    const alvo = { tipo: "barra", chave: "vida", rotulo: "Vida", maximo: 100, porcentagem: true } as Parameters<typeof aplicarAcao>[1];
    expect(aplicarAcao({ operacao: "somar", quantidade: -10 }, alvo, { atual: 4, maximo: 40 })).toEqual({ atual: -6, maximo: 40 });
    expect(aplicarAcao({ operacao: "encher", quantidade: 0 }, alvo, { atual: 4, maximo: 40 })).toEqual({ atual: 40, maximo: 40 });
  });
});
