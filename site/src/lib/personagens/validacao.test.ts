import { describe, expect, it } from "vitest";
import { esquemaMudanca, esquemaRetrato, valoresSeguros } from "./validacao";

describe("validação do personagem", () => {
  it("aceita valores de texto, número, barra e vazio", () => {
    const r = esquemaMudanca.safeParse({
      valores: { nome: "Erus", forca: 3, vida: { atual: 7, maximo: 10 }, notas: null },
    });
    expect(r.success).toBe(true);
  });

  it("recusa campos desconhecidos na mudança (não deixa trocar dono ou sistema)", () => {
    expect(esquemaMudanca.safeParse({ donoId: "outro" }).success).toBe(false);
    expect(esquemaMudanca.safeParse({ sistemaId: "x" }).success).toBe(false);
  });

  it("recusa valores em formato estranho e fichas gigantes", () => {
    expect(esquemaMudanca.safeParse({ valores: { a: [1, 2] } }).success).toBe(false);
    expect(esquemaMudanca.safeParse({ valores: { "<script>": 1 } }).success).toBe(false);
    const enorme = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`c${i}`, "x".repeat(15_000)]));
    expect(esquemaMudanca.safeParse({ valores: enorme }).success).toBe(false);
  });

  it("recusa nome vazio", () => {
    expect(esquemaMudanca.safeParse({ nome: "   " }).success).toBe(false);
  });

  it("retrato só aceita vazio, https ou imagem em data URL", () => {
    expect(esquemaRetrato.safeParse("").success).toBe(true);
    expect(esquemaRetrato.safeParse("https://exemplo.com/a.png").success).toBe(true);
    expect(esquemaRetrato.safeParse("data:image/webp;base64,AAAA").success).toBe(true);
    expect(esquemaRetrato.safeParse("javascript:alert(1)").success).toBe(false);
    expect(esquemaRetrato.safeParse("data:text/html;base64,AAAA").success).toBe(false);
  });

  it("ao ler do banco, guarda o que é válido sem perder a ficha inteira", () => {
    expect(valoresSeguros({ forca: 2, ruim: { x: 1 }, nome: "A" })).toEqual({ forca: 2, nome: "A" });
    expect(valoresSeguros(null)).toEqual({});
    expect(valoresSeguros([1, 2])).toEqual({});
  });
});
