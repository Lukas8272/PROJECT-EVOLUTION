import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  chaveUnica,
  definicaoInicial,
  esquemaArquivoSistema,
  esquemaDefinicao,
  gerarChave,
  novoBloco,
  todasAsChaves,
} from "./definicao";

describe("chaves de campo", () => {
  it("gera a partir do rótulo", () => {
    expect(gerarChave("Soul Essence")).toBe("soul_essence");
    expect(gerarChave("Força")).toBe("forca");
    expect(gerarChave("  Nível / XP ")).toBe("nivel_xp");
    expect(gerarChave("1ª Natureza")).toBe("_1a_natureza");
    expect(gerarChave("???")).toBe("campo");
  });

  it("evita repetição", () => {
    expect(chaveUnica("nome", ["nome", "nome_2"])).toBe("nome_3");
    expect(chaveUnica("raca", ["nome"])).toBe("raca");
  });
});

describe("validação da definição", () => {
  it("aceita a definição inicial com blocos novos", () => {
    const def = definicaoInicial();
    for (const tipo of ["texto", "barra", "escolha", "numero", "imagem", "titulo", "texto_longo"] as const) {
      def.paginas[0].blocos.push(novoBloco(tipo, todasAsChaves(def)));
    }
    expect(esquemaDefinicao.safeParse(def).success).toBe(true);
  });

  it("recusa chaves repetidas com mensagem clara", () => {
    const def = definicaoInicial();
    const a = novoBloco("texto", []);
    const b = { ...novoBloco("texto", []), rotulo: "Apelido" };
    def.paginas[0].blocos.push(a, b);
    const r = esquemaDefinicao.safeParse(def);
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toContain("mesmo nome de campo");
  });

  it("recusa sistema sem páginas e campo sem nome", () => {
    expect(esquemaDefinicao.safeParse({ formato: 1, paginas: [] }).success).toBe(false);
    const def = definicaoInicial();
    def.paginas[0].blocos.push({ ...novoBloco("texto", []), rotulo: "" });
    expect(esquemaDefinicao.safeParse(def).success).toBe(false);
  });

  it("o arquivo de teste do Metrish (docs/sistemas/metrish) é válido", () => {
    const caminho = path.resolve(__dirname, "../../../../docs/sistemas/metrish/metrish-teste.json");
    const r = esquemaArquivoSistema.safeParse(JSON.parse(readFileSync(caminho, "utf8")));
    expect(r.success, r.success ? "" : r.error.issues[0].message).toBe(true);
    expect(r.data?.definicao.paginas.map((p) => p.titulo)).toEqual(["Capa", "Personagem", "Atributos"]);
    expect(r.data?.definicao.regras).toMatchObject({ dado: 100, modo: "somar", cadencia: { ativo: true, passo: 5 } });
    const grupos = r.data?.definicao.paginas[2].blocos.filter((b) => b.tipo === "atributos") ?? [];
    expect(grupos.reduce((n, g) => n + (g.tipo === "atributos" ? g.itens.length : 0), 0)).toBe(34);
  });

  it("o arquivo do sistema ICON (docs/sistemas/icon) é válido", () => {
    const caminho = path.resolve(__dirname, "../../../../docs/sistemas/icon/icon.json");
    const r = esquemaArquivoSistema.safeParse(JSON.parse(readFileSync(caminho, "utf8")));
    expect(r.success, r.success ? "" : r.error.issues[0].message).toBe(true);
    expect(r.data?.definicao.paginas.map((p) => p.titulo)).toEqual(["Ficha", "Inventário", "NPCs"]);
    const barras = r.data?.definicao.paginas[0].blocos.filter((b) => b.tipo === "barra").map((b) => b.rotulo);
    expect(barras).toEqual(["Energia", "Fome", "Sono", "Ansiedade", "Medo"]);
  });

  it("sistema antigo, sem regras, recebe as regras padrão (d20, somar)", () => {
    const r = esquemaDefinicao.parse({ formato: 1, paginas: [{ id: "pag1", titulo: "Ficha", blocos: [] }] });
    expect(r.regras).toMatchObject({ dado: 20, modo: "somar", vantagem: true, faixas: [], cadencia: { ativo: false } });
  });

  it("recusa atributo com o mesmo nome de campo de outro bloco", () => {
    const def = definicaoInicial();
    const grupo = novoBloco("atributos", []);
    const texto = { ...novoBloco("texto", []), chave: grupo.tipo === "atributos" ? grupo.itens[0].chave : "x" };
    def.paginas[0].blocos.push(grupo, texto);
    expect(esquemaDefinicao.safeParse(def).success).toBe(false);
  });

  it("preenche padrões ao importar arquivo enxuto", () => {
    const r = esquemaArquivoSistema.parse({
      tipo: "sistema-rpg",
      nome: "Teste",
      definicao: {
        paginas: [{ id: "pag1", titulo: "Ficha", blocos: [{ id: "bloco1", chave: "vida", rotulo: "Vida", tipo: "barra" }] }],
      },
    });
    const barra = r.definicao.paginas[0].blocos[0];
    expect(barra).toMatchObject({ tipo: "barra", maximo: 100, cor: "roxo", largura: "inteira", soMestre: false });
  });
});
