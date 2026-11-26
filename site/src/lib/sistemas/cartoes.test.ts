import { describe, expect, it } from "vitest";
import { esquemaMudanca } from "@/lib/personagens/validacao";
import { acoesDosCartoes, formulaDoCartao, lerCartoes, tituloDoCartao } from "./cartoes";
import { definicaoInicial, esquemaDefinicao, novoBloco, todasAsChaves, type BlocoDe } from "./definicao";

function comCartoes() {
  const def = definicaoInicial();
  const bloco = novoBloco("cartoes", todasAsChaves(def)) as BlocoDe<"cartoes">;
  def.paginas[0].blocos.push(bloco);
  const chave = (rotulo: string) => bloco.campos.find((c) => c.rotulo === rotulo)!.chave;
  return { def, bloco, chave };
}

describe("cartões (habilidades, armas…)", () => {
  it("o bloco padrão (Habilidades) é válido e tem os campos esperados", () => {
    const { def, bloco } = comCartoes();
    expect(esquemaDefinicao.safeParse(def).success).toBe(true);
    expect(bloco.campos.map((c) => c.rotulo)).toEqual(["Nome", "Categoria", "Custo", "Recarga", "Efeito", "Descrição"]);
  });

  it("recusa dois campos do cartão com o mesmo nome", () => {
    const { def, bloco } = comCartoes();
    bloco.campos[1].chave = bloco.campos[0].chave;
    expect(esquemaDefinicao.safeParse(def).success).toBe(false);
  });

  it("título é o primeiro texto curto; fórmula é a primeira preenchida", () => {
    const { bloco, chave } = comCartoes();
    const c = { id: "c1", valores: { [chave("Nome")]: "Cortes", [chave("Efeito")]: "3d50" } };
    expect(tituloDoCartao(bloco, c)).toBe("Cortes");
    expect(formulaDoCartao(bloco, c)).toBe("3d50");
    expect(tituloDoCartao(bloco, { id: "c2", valores: {} })).toBe("Sem nome");
  });

  it("só cartões com fórmula viram ações de combate, e só se o bloco permitir", () => {
    const { def, bloco, chave } = comCartoes();
    const valores = {
      [bloco.chave]: [
        { id: "c1", valores: { [chave("Nome")]: "Golpe", [chave("Efeito")]: "6d15", [chave("Descrição")]: "Ataca com seis braços" } },
        { id: "c2", valores: { [chave("Nome")]: "Aura", [chave("Efeito")]: "" } },
      ],
    };
    expect(acoesDosCartoes(def, valores)).toEqual([
      { blocoId: bloco.id, cartaoId: "c1", rotulo: "Golpe", formula: "6d15", grupo: "Habilidades", detalhe: "Ataca com seis braços" },
    ]);
    bloco.noCombate = false;
    expect(acoesDosCartoes(def, valores)).toEqual([]);
  });

  it("lerCartoes ignora o que não é cartão", () => {
    expect(lerCartoes([{ id: "a", valores: {} }, "lixo", { nome: "item" }] as never)).toHaveLength(1);
    expect(lerCartoes("texto")).toEqual([]);
  });

  it("a ficha aceita salvar cartões e recusa cartão sem id ou com valor estranho", () => {
    expect(esquemaMudanca.safeParse({ valores: { habilidades: [{ id: "c1", valores: { nome: "Cura", efeito: "20" } }] } }).success).toBe(true);
    expect(esquemaMudanca.safeParse({ valores: { habilidades: [{ valores: { nome: "x" } }] } }).success).toBe(false);
    expect(esquemaMudanca.safeParse({ valores: { habilidades: [{ id: "c1", valores: { nome: { a: 1 } } }] } }).success).toBe(false);
  });
});
