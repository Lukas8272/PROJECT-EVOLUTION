import { describe, expect, it } from "vitest";
import { esquemaMudanca } from "@/lib/personagens/validacao";
import {
  aplicarAcao,
  definicaoInicial,
  esquemaDefinicao,
  novoBloco,
  todasAsChaves,
  TIPOS_BLOCO,
  type BlocoDe,
  type Definicao,
} from "./definicao";
import { variaveisDaFicha } from "./calculos";

function definicaoCom(...tipos: (typeof TIPOS_BLOCO)[number][]): Definicao {
  const def = definicaoInicial();
  for (const tipo of tipos) def.paginas[0].blocos.push(novoBloco(tipo, todasAsChaves(def)));
  return def;
}

describe("novos blocos", () => {
  it("todo tipo novo gera um bloco que passa na validação", () => {
    const def = definicaoCom(...TIPOS_BLOCO);
    const r = esquemaDefinicao.safeParse(def);
    expect(r.success, r.success ? "" : r.error.issues[0].message).toBe(true);
  });

  it("perícias não podem repetir a chave de um atributo", () => {
    const def = definicaoCom("atributos", "pericias");
    const [atr, per] = def.paginas[0].blocos as [BlocoDe<"atributos">, BlocoDe<"pericias">];
    per.itens[0].chave = atr.itens[0].chave;
    expect(esquemaDefinicao.safeParse(def).success).toBe(false);
  });

  it("as fórmulas enxergam atributos, perícias, números, barras e recursos", () => {
    const def = definicaoCom("pericias", "numero", "barra", "recurso");
    const [per, num, barra, rec] = def.paginas[0].blocos as [
      BlocoDe<"pericias">,
      BlocoDe<"numero">,
      BlocoDe<"barra">,
      BlocoDe<"recurso">,
    ];
    const vars = variaveisDaFicha(def, {
      [per.itens[0].chave]: 4,
      [num.chave]: 7,
      [barra.chave]: { atual: 30, maximo: 100 },
    });
    expect(vars[per.itens[0].chave]).toBe(4);
    expect(vars[per.itens[1].chave]).toBe(0); // valor inicial
    expect(vars[num.chave]).toBe(7);
    expect(vars[barra.chave]).toBe(30);
    expect(vars[rec.chave]).toBe(rec.maximo);
  });
});

describe("botão de ação", () => {
  const def = definicaoCom("barra", "recurso", "numero");
  const [barra, recurso, numero] = def.paginas[0].blocos as [BlocoDe<"barra">, BlocoDe<"recurso">, BlocoDe<"numero">];

  it("gasta e enche uma barra: pode ficar negativa, não passa do máximo", () => {
    expect(aplicarAcao({ operacao: "somar", quantidade: -30 }, barra, { atual: 20, maximo: 100 })).toEqual({ atual: -10, maximo: 100 });
    expect(aplicarAcao({ operacao: "somar", quantidade: 50 }, barra, { atual: 80, maximo: 100 })).toEqual({ atual: 100, maximo: 100 });
    expect(aplicarAcao({ operacao: "encher", quantidade: 0 }, barra, { atual: 5, maximo: 60 })).toEqual({ atual: 60, maximo: 60 });
  });

  it("gasta um marcador de recurso", () => {
    expect(aplicarAcao({ operacao: "somar", quantidade: -1 }, recurso, 3)).toBe(2);
    expect(aplicarAcao({ operacao: "somar", quantidade: -1 }, recurso, 0)).toBe(0);
    expect(aplicarAcao({ operacao: "encher", quantidade: 0 }, recurso, 1)).toBe(recurso.maximo);
  });

  it("respeita o mínimo e o máximo de um número", () => {
    const limitado = { ...numero, min: 0, max: 10 };
    expect(aplicarAcao({ operacao: "somar", quantidade: 15 }, limitado, 2)).toBe(10);
    expect(aplicarAcao({ operacao: "somar", quantidade: -5 }, limitado, 2)).toBe(0);
  });
});

describe("valores das listas no personagem", () => {
  it("aceita lista de textos e inventário", () => {
    const r = esquemaMudanca.safeParse({
      valores: {
        idiomas: ["Comum", "Élfico"],
        mochila: [{ id: "a1", nome: "Corda", quantidade: 1, peso: 2, categoria: "", descricao: "15 m" }],
      },
    });
    expect(r.success).toBe(true);
  });

  it("recusa item de inventário com quantidade negativa ou campos faltando", () => {
    expect(
      esquemaMudanca.safeParse({ valores: { m: [{ id: "a", nome: "x", quantidade: -1, peso: 0, categoria: "", descricao: "" }] } }).success,
    ).toBe(false);
    expect(esquemaMudanca.safeParse({ valores: { m: [{ nome: "x" }] } }).success).toBe(false);
  });
});
