import { describe, expect, it } from "vitest";
import { avaliar } from "./expressao";
import { expressaoDoTeste, paraPainel, registroDeExpressao, registroDeTeste } from "./registro";
import { resolverTeste } from "./resolver";
import { regrasPadrao } from "@/lib/sistemas/definicao";

const origem = { usuarioId: "u1", sistemaId: "s1", campanhaId: "m1", personagemId: "p1", secreta: false };
const fixo = (valores: number[]) => {
  let i = 0;
  return () => valores[i++ % valores.length];
};

describe("registro de rolagens", () => {
  it("dados avulsos guardam fórmula, detalhe e total", () => {
    const r = avaliar("2d6 + 3", {}, fixo([3, 5]));
    const reg = registroDeExpressao(origem, "2d6", "2d6 + 3", r);
    expect(reg).toMatchObject({ regra: "livre", expressao: "2d6 + 3", detalhe: "2d6 [3, 5]", total: 11, lados: 6, dados: [3, 5], campanhaId: "m1" });
  });

  it("teste de atributo descreve o dado e o bônus", () => {
    const regras = { ...regrasPadrao(), dado: 100, modo: "somar" as const };
    const r = resolverTeste(regras, { rotulo: "Força", atributo: 45 }, fixo([30]));
    expect(expressaoDoTeste(r)).toBe("d100 + 45");
    const reg = registroDeTeste(origem, r, false);
    expect(reg).toMatchObject({ rotulo: "Força", expressao: "d100 + 45", detalhe: "d100 [30] + 45", total: 75, fisico: false });
  });

  it("painel marca crítico e desastre só em testes", () => {
    const base = { id: "r", criadoEm: "2026-11-26T00:00:00Z", ...origem, rotulo: "x", expressao: "d20", detalhe: "", fisico: false, faixa: null, especiais: [], sucesso: null, dados: [20], total: 20 };
    expect(paraPainel({ ...base, regra: "somar", lados: 20, escolhido: 20 }, "Ana", "Otso")).toMatchObject({ critico: true, autor: "Ana", personagem: "Otso" });
    expect(paraPainel({ ...base, regra: "livre", lados: 20, escolhido: 20 }, "Ana", null).critico).toBe(false);
  });
});
