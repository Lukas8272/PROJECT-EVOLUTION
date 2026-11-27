import { describe, expect, it } from "vitest";
import { definicaoInicial, novoBloco, todasAsChaves } from "@/lib/sistemas/definicao";
import { mudarVidaNaFicha, ordenarPorIniciativa, proximoTurno, quemJoga, tirarDaOrdem } from "./combate";
import { mapaInicial, type Mapa } from "./mapa";
import { aplicarOperacao, ErroMapa, registrarResultado, type ContextoMapa } from "./operacoes-mapa";

const personagens = [
  { id: "p-ana", donoId: "ana", nome: "Erus" },
  { id: "p-bia", donoId: "bia", nome: "Juno" },
];
const ctx = (usuarioId: string, mestre = false): ContextoMapa => ({ usuarioId, mestre, podeDesenhar: true, personagens });

function mesaComTres(): Mapa {
  let m = aplicarOperacao(mapaInicial(), { op: "colocarPersonagem", personagemId: "p-ana", x: 100, y: 100 }, ctx("ana"));
  m = aplicarOperacao(m, { op: "colocarPersonagem", personagemId: "p-bia", x: 300, y: 100 }, ctx("bia"));
  m = aplicarOperacao(m, { op: "criarToken", nome: "Zumbi", imagem: "", cor: "#ef4444", x: 500, y: 100 }, ctx("mestre", true));
  return m;
}

describe("ordem de turnos", () => {
  it("maior iniciativa primeiro; sem iniciativa vai para o fim", () => {
    const ordem = ordenarPorIniciativa([
      { tokenId: "a", iniciativa: 5 },
      { tokenId: "b", iniciativa: null },
      { tokenId: "c", iniciativa: 18 },
    ]);
    expect(ordem.map((o) => o.tokenId)).toEqual(["c", "a", "b"]);
  });

  it("passar do último começa a próxima rodada", () => {
    const c = { ativo: true, rodada: 1, vez: 1, ordem: [{ tokenId: "a", iniciativa: 1 }, { tokenId: "b", iniciativa: 1 }], log: [] };
    expect(proximoTurno(c)).toMatchObject({ vez: 0, rodada: 2 });
  });

  it("tirar alguém não pula a vez de quem está jogando", () => {
    const c = { ativo: true, rodada: 1, vez: 2, ordem: ["a", "b", "c"].map((tokenId) => ({ tokenId, iniciativa: null })), log: [] };
    const sem = tirarDaOrdem(c, "a");
    expect(sem.ordem[sem.vez].tokenId).toBe("c");
  });
});

describe("combate no mapa", () => {
  it("só o mestre inicia; a vez passa e registra no log", () => {
    const m = mesaComTres();
    const ids = m.tokens.map((t) => t.id);
    expect(() => aplicarOperacao(m, { op: "iniciarCombate", tokenIds: ids }, ctx("ana"))).toThrow(ErroMapa);
    const c = aplicarOperacao(m, { op: "iniciarCombate", tokenIds: ids }, ctx("mestre", true));
    expect(c.combate).toMatchObject({ ativo: true, rodada: 1, vez: 0 });
    expect(c.combate.log.at(-1)?.texto).toBe("Combate começou.");
  });

  it("o jogador passa a própria vez, mas não a de outro", () => {
    const m = mesaComTres();
    const c = aplicarOperacao(m, { op: "iniciarCombate", tokenIds: m.tokens.map((t) => t.id) }, ctx("mestre", true));
    expect(quemJoga(c)).toBe(m.tokens[0].id); // Erus, da Ana
    expect(() => aplicarOperacao(c, { op: "passarTurno" }, ctx("bia"))).toThrow(ErroMapa);
    const depois = aplicarOperacao(c, { op: "passarTurno" }, ctx("ana"));
    expect(quemJoga(depois)).toBe(m.tokens[1].id);
    expect(depois.combate.log.at(-1)?.texto).toContain("Juno");
  });

  it("tirar o token do mapa tira do combate", () => {
    const m = mesaComTres();
    const c = aplicarOperacao(m, { op: "iniciarCombate", tokenIds: m.tokens.map((t) => t.id) }, ctx("mestre", true));
    const sem = aplicarOperacao(c, { op: "removerToken", tokenId: m.tokens[2].id }, ctx("mestre", true));
    expect(sem.combate.ordem).toHaveLength(2);
  });

  it("vida de monstro: só o mestre define; dano registrado desconta e pode ficar negativo", () => {
    const m = mesaComTres();
    const zumbi = m.tokens[2];
    expect(() => aplicarOperacao(m, { op: "vidaToken", tokenId: zumbi.id, maximo: 30 }, ctx("ana"))).toThrow(ErroMapa);
    const comVida = aplicarOperacao(m, { op: "vidaToken", tokenId: zumbi.id, maximo: 30 }, ctx("mestre", true));
    const ferido = registrarResultado(comVida, { texto: "Golpe", detalhe: "", autorId: "ana", efeito: { tokenId: zumbi.id, valor: -50 }, vidaNpc: true });
    expect(ferido.tokens[2].vida).toEqual({ atual: -20, maximo: 30 });
    expect(ferido.combate.log.at(-1)?.efeito).toEqual({ tokenId: zumbi.id, valor: -50 });
  });

  it("personagem não ganha vida de token: a vida dele fica na ficha", () => {
    const m = mesaComTres();
    expect(() => aplicarOperacao(m, { op: "vidaToken", tokenId: m.tokens[0].id, maximo: 10 }, ctx("mestre", true))).toThrow(ErroMapa);
  });
});

describe("dano na ficha", () => {
  it("usa a primeira barra, pode ficar negativa e não passa do máximo", () => {
    const def = definicaoInicial();
    const barra = novoBloco("barra", todasAsChaves(def));
    def.paginas[0].blocos.push(barra);
    expect(mudarVidaNaFicha(def, { [barra.chave]: { atual: 40, maximo: 100 } }, -15)).toMatchObject({ antes: 40, depois: 25 });
    expect(mudarVidaNaFicha(def, { [barra.chave]: { atual: 10, maximo: 100 } }, -99)?.depois).toBe(-89);
    expect(mudarVidaNaFicha(def, {}, 500)?.depois).toBe(100);
  });

  it("sistema sem barra: não aplica", () => {
    expect(mudarVidaNaFicha(definicaoInicial(), {}, -5)).toBeNull();
  });
});
