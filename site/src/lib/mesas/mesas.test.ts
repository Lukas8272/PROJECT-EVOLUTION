import { describe, expect, it } from "vitest";
import { encaixar, mapaInicial, type Mapa } from "./mapa";
import { aplicarOperacao, ErroMapa, mapaParaVer, type ContextoMapa } from "./operacoes-mapa";
import { ehMestre, papelNaMesa, podeAbrirFicha, podeMoverToken, podeVerMesa } from "./permissoes";

const participantes = [
  { mesaId: "m1", usuarioId: "mestre", papel: "mestre" as const },
  { mesaId: "m1", usuarioId: "ana", papel: "jogador" as const },
  { mesaId: "m1", usuarioId: "bia", papel: "jogador" as const },
  { mesaId: "m1", usuarioId: "vis", papel: "visitante" as const },
];
const fichaDaAna = { donoId: "ana", campanhaId: "m1" };

describe("quem vê a ficha", () => {
  it("o dono sempre abre a própria ficha", () => {
    expect(podeAbrirFicha(fichaDaAna, "ana", papelNaMesa(participantes, "ana"))).toBe(true);
    expect(podeAbrirFicha({ donoId: "ana", campanhaId: null }, "ana", null)).toBe(true);
  });

  it("o mestre da mesa do personagem abre", () => {
    expect(podeAbrirFicha(fichaDaAna, "mestre", papelNaMesa(participantes, "mestre"))).toBe(true);
  });

  it("outro jogador, visitante e quem não está na mesa não abrem", () => {
    expect(podeAbrirFicha(fichaDaAna, "bia", papelNaMesa(participantes, "bia"))).toBe(false);
    expect(podeAbrirFicha(fichaDaAna, "vis", papelNaMesa(participantes, "vis"))).toBe(false);
    expect(podeAbrirFicha(fichaDaAna, "estranho", papelNaMesa(participantes, "estranho"))).toBe(false);
  });

  it("ficha sem mesa: nem o mestre de outra mesa abre", () => {
    expect(podeAbrirFicha({ donoId: "ana", campanhaId: null }, "mestre", "mestre")).toBe(false);
  });

  it("o dono do site não tem exceção: precisa estar na mesa", () => {
    expect(ehMestre(papelNaMesa(participantes, "dono-do-site"))).toBe(false);
    expect(podeVerMesa(papelNaMesa(participantes, "dono-do-site"))).toBe(false);
  });
});

describe("tokens", () => {
  const personagens = [{ id: "p-ana", donoId: "ana" }];
  it("jogador move só o próprio token; mestre move todos", () => {
    expect(podeMoverToken({ personagemId: "p-ana" }, personagens, "ana", false)).toBe(true);
    expect(podeMoverToken({ personagemId: "p-ana" }, personagens, "bia", false)).toBe(false);
    expect(podeMoverToken({ personagemId: null }, personagens, "ana", false)).toBe(false);
    expect(podeMoverToken({ personagemId: null }, personagens, "mestre", true)).toBe(true);
  });
});

describe("operações do mapa", () => {
  const personagens = [
    { id: "p-ana", donoId: "ana", nome: "Erus" },
    { id: "p-bia", donoId: "bia", nome: "Juno" },
  ];
  const ctx = (usuarioId: string, mestre = false, podeDesenhar = true): ContextoMapa => ({ usuarioId, mestre, podeDesenhar, personagens });
  const comAna = (): Mapa => aplicarOperacao(mapaInicial(), { op: "colocarPersonagem", personagemId: "p-ana", x: 100, y: 100 }, ctx("ana"));

  it("jogador coloca o próprio personagem, encaixado na grade, e a versão sobe", () => {
    const m = comAna();
    expect(m.tokens).toHaveLength(1);
    expect(m.tokens[0]).toMatchObject({ personagemId: "p-ana", x: 96, y: 96 });
    expect(m.versao).toBe(1);
  });

  it("jogador não coloca nem move o personagem de outro", () => {
    expect(() => aplicarOperacao(mapaInicial(), { op: "colocarPersonagem", personagemId: "p-ana", x: 0, y: 0 }, ctx("bia"))).toThrow(ErroMapa);
    const m = comAna();
    expect(() => aplicarOperacao(m, { op: "mover", tokenId: m.tokens[0].id, x: 500, y: 500 }, ctx("bia"))).toThrow(ErroMapa);
  });

  it("o token não sai do mapa", () => {
    const m = comAna();
    const movido = aplicarOperacao(m, { op: "mover", tokenId: m.tokens[0].id, x: 99_999, y: -50 }, ctx("ana"));
    expect(movido.tokens[0].x).toBeLessThanOrEqual(m.largura);
    expect(movido.tokens[0].y).toBeGreaterThanOrEqual(0);
  });

  it("só o mestre cria token de monstro, mexe na grade e no fundo", () => {
    const op = { op: "criarToken" as const, nome: "Zumbi", imagem: "", cor: "#ef4444", x: 10, y: 10 };
    expect(() => aplicarOperacao(mapaInicial(), op, ctx("ana"))).toThrow(ErroMapa);
    expect(aplicarOperacao(mapaInicial(), op, ctx("mestre", true)).tokens).toHaveLength(1);
    expect(() => aplicarOperacao(mapaInicial(), { op: "grade", grade: { ativa: false, tamanho: 64, cor: "#ffffff", opacidade: 0.1 } }, ctx("ana"))).toThrow(ErroMapa);
  });

  it("visitante não desenha; quem desenhou ou o mestre apagam", () => {
    const desenho = { id: "d1abc", tipo: "linha" as const, pontos: [0, 0, 50, 50], cor: "#ffffff", espessura: 3, autorId: "x" };
    expect(() => aplicarOperacao(mapaInicial(), { op: "desenhar", desenho }, ctx("vis", false, false))).toThrow(ErroMapa);
    const m = aplicarOperacao(mapaInicial(), { op: "desenhar", desenho }, ctx("ana"));
    expect(m.desenhos[0].autorId).toBe("ana"); // o servidor marca o autor, não confia no navegador
    expect(() => aplicarOperacao(m, { op: "apagarDesenho", desenhoId: "d1abc" }, ctx("bia"))).toThrow(ErroMapa);
    expect(aplicarOperacao(m, { op: "apagarDesenho", desenhoId: "d1abc" }, ctx("mestre", true)).desenhos).toHaveLength(0);
  });

  it("tokens escondidos não chegam aos jogadores", () => {
    let m = aplicarOperacao(mapaInicial(), { op: "criarToken", nome: "Emboscada", imagem: "", cor: "#ef4444", x: 10, y: 10 }, ctx("mestre", true));
    m = aplicarOperacao(m, { op: "editarToken", tokenId: m.tokens[0].id, oculto: true }, ctx("mestre", true));
    expect(mapaParaVer(m, false).tokens).toHaveLength(0);
    expect(mapaParaVer(m, true).tokens).toHaveLength(1);
  });

  it("recusa fundo que não é imagem", () => {
    expect(() => aplicarOperacao(mapaInicial(), { op: "fundo", fundo: "javascript:alert(1)", largura: 800, altura: 600 }, ctx("mestre", true))).toThrow(ErroMapa);
  });

  it("encaixar: tamanho ímpar no centro do quadrado, par na interseção", () => {
    const grade = { ativa: true, tamanho: 64, cor: "#ffffff", opacidade: 0.1 };
    expect(encaixar(70, grade, 1)).toBe(96);
    expect(encaixar(70, grade, 2)).toBe(64);
    expect(encaixar(70, { ...grade, ativa: false }, 1)).toBe(70);
  });
});
