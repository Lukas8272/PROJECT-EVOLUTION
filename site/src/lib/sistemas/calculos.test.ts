import { describe, expect, it } from "vitest";
import { mudarVidaNaFicha } from "@/lib/mesas/combate";
import { barrasPublicas } from "@/lib/mesas/resumo";
import { calcularFicha, chaveBonus, usaDados } from "./calculos";
import { definicaoInicial, esquemaDefinicao, novoBloco, todasAsChaves, type BlocoDe, type Definicao } from "./definicao";

/** Atributos (forca, agilidade…), um campo "armadura" e campos calculados com as fórmulas dadas. */
function sistema(calculados: Record<string, string>, opcoes: { bonus?: boolean; vidaFormula?: string } = {}) {
  const def: Definicao = definicaoInicial();
  const atr = novoBloco("atributos", todasAsChaves(def)) as BlocoDe<"atributos">;
  atr.bonus = Boolean(opcoes.bonus);
  def.paginas[0].blocos.push(atr);
  const armadura = { ...(novoBloco("numero", todasAsChaves(def)) as BlocoDe<"numero">), rotulo: "Armadura", chave: "armadura" };
  def.paginas[0].blocos.push(armadura);
  for (const [chave, formula] of Object.entries(calculados)) {
    const b = novoBloco("calculado", todasAsChaves(def)) as BlocoDe<"calculado">;
    def.paginas[0].blocos.push({ ...b, chave, rotulo: chave, formula });
  }
  if (opcoes.vidaFormula !== undefined) {
    const vida = novoBloco("barra", todasAsChaves(def)) as BlocoDe<"barra">;
    def.paginas[0].blocos.push({ ...vida, chave: "vida", rotulo: "Vida", formulaMaximo: opcoes.vidaFormula });
  }
  return { def, atr };
}

describe("campos calculados", () => {
  it("calcula com atributos e números da ficha", () => {
    const { def } = sistema({ defesa: "10 + agilidade + armadura" });
    const r = calcularFicha(def, { agilidade: 3, armadura: 2 });
    expect(r.calculados.defesa).toEqual({ valor: 15 });
    expect(r.variaveis.defesa).toBe(15);
  });

  it("um calculado pode usar outro, em qualquer ordem", () => {
    const { def } = sistema({ dobro: "defesa * 2", defesa: "10 + agilidade" });
    expect(calcularFicha(def, { agilidade: 1 }).calculados.dobro).toEqual({ valor: 22 });
  });

  it("detecta fórmula em círculo", () => {
    const { def } = sistema({ a: "b + 1", b: "a + 1" });
    const r = calcularFicha(def, {});
    expect(r.calculados.a).toEqual({ erro: expect.stringContaining("círculo") });
  });

  it("não deixa rolar dados num campo calculado", () => {
    const { def } = sistema({ sorteio: "1d6 + 2" });
    expect(calcularFicha(def, {}).calculados.sorteio).toEqual({ erro: expect.stringContaining("dados") });
    expect(usaDados("1d6 + 2")).toBe(true);
    expect(usaDados("d20")).toBe(true);
    expect(usaDados("defesa + 2")).toBe(false);
  });

  it("arredonda pelas casas decimais", () => {
    const { def } = sistema({ carga: "forca / 3" });
    const b = def.paginas[0].blocos.find((x) => x.tipo === "calculado") as BlocoDe<"calculado">;
    b.casas = 1;
    expect(calcularFicha(def, { forca: 10 }).calculados.carga).toEqual({ valor: 3.3 });
  });

  it("o sistema com campo calculado passa na validação", () => {
    const { def } = sistema({ defesa: "10 + agilidade" });
    expect(esquemaDefinicao.safeParse(def).success).toBe(true);
  });
});

describe("Base + Bônus = Total", () => {
  it("o total entra nas fórmulas e rolagens", () => {
    const { def, atr } = sistema({ teste: "intelecto * 1" }, { bonus: true });
    const chave = atr.itens.find((i) => i.rotulo === "Intelecto")!.chave;
    const r = calcularFicha(def, { [chave]: 5, [chaveBonus(chave)]: 5 });
    expect(r.variaveis[chave]).toBe(10);
    expect(r.partes[chave]).toEqual({ base: 5, bonus: 5 });
    expect(r.calculados.teste).toEqual({ valor: 10 });
  });

  it("sem bônus ligado, o bônus guardado é ignorado", () => {
    const { def, atr } = sistema({});
    const chave = atr.itens[0].chave;
    expect(calcularFicha(def, { [chave]: 4, [chaveBonus(chave)]: 9 }).variaveis[chave]).toBe(4);
  });

  it("nome terminado em __bonus é reservado", () => {
    const { def } = sistema({ forca__bonus: "1" });
    expect(esquemaDefinicao.safeParse(def).success).toBe(false);
  });
});

describe("máximo da barra por fórmula", () => {
  it("segue os atributos e vale no Escudo e no combate", () => {
    const { def, atr } = sistema({}, { vidaFormula: "10 + forca * 2" });
    const forca = atr.itens.find((i) => i.rotulo === "Força")!.chave;
    const valores = { [forca]: 5, vida: { atual: 30, maximo: 100 } };
    expect(calcularFicha(def, valores).maximos.vida).toBe(20);
    // A barra pública corta o atual no máximo novo.
    expect(barrasPublicas(def, valores).find((b) => b.chave === "vida")).toMatchObject({ atual: 20, maximo: 20 });
    expect(mudarVidaNaFicha(def, valores, -5)).toMatchObject({ antes: 20, depois: 15, maximo: 20 });
  });

  it("fórmula com erro: usa o máximo guardado", () => {
    const { def } = sistema({}, { vidaFormula: "10 + naoexiste" });
    expect(calcularFicha(def, { vida: { atual: 5, maximo: 40 } }).maximos.vida).toBeUndefined();
    expect(barrasPublicas(def, { vida: { atual: 5, maximo: 40 } }).find((b) => b.chave === "vida")?.maximo).toBe(40);
  });
});
