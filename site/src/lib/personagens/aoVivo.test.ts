import { describe, expect, it } from "vitest";
import { juntarRemoto } from "./aoVivo";

describe("ficha ao vivo", () => {
  it("traz o que mudou no servidor (ex.: dano do combate)", () => {
    const local = { vida: { atual: 100, maximo: 100 }, nome: "Erus" };
    const remoto = { vida: { atual: 80, maximo: 100 }, nome: "Erus" };
    const r = juntarRemoto<unknown>(local, remoto, new Set());
    expect(r.valores.vida).toEqual({ atual: 80, maximo: 100 });
    expect(r.mudaram).toEqual(["vida"]);
  });

  it("não apaga o que o jogador está digitando agora", () => {
    const local = { anotacoes: "escrevendo…", vida: { atual: 100, maximo: 100 } };
    const remoto = { anotacoes: "versão antiga", vida: { atual: 70, maximo: 100 } };
    const r = juntarRemoto<unknown>(local, remoto, new Set(["anotacoes"]));
    expect(r.valores.anotacoes).toBe("escrevendo…");
    expect(r.valores.vida).toEqual({ atual: 70, maximo: 100 });
  });

  it("nada mudou: não avisa", () => {
    const v = { forca: 3 };
    expect(juntarRemoto<unknown>(v, { forca: 3 }, new Set()).mudaram).toEqual([]);
  });
});
