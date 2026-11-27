import { describe, expect, it } from "vitest";
import type { Rolagem } from "@/lib/db/tipos";
import { calcularEstatisticas, rotularSorte } from "./estatisticas";

let n = 0;
function rolagem(parcial: Partial<Rolagem>): Rolagem {
  n++;
  return {
    id: `r${n}`,
    usuarioId: "u1",
    sistemaId: "s1",
    campanhaId: null,
    personagemId: null,
    rotulo: "Força",
    regra: "somar",
    expressao: "d20",
    detalhe: "",
    secreta: false,
    fisico: false,
    lados: 20,
    dados: [parcial.escolhido ?? 10],
    escolhido: 10,
    total: parcial.escolhido ?? 10,
    faixa: null,
    especiais: [],
    sucesso: null,
    criadoEm: new Date(2026, 10, 26, 12, 0, n).toISOString(),
    ...parcial,
  };
}

describe("calcularEstatisticas", () => {
  it("sem rolagens", () => {
    const e = calcularEstatisticas([]);
    expect(e).toMatchObject({ total: 0, criticos: 0, indiceSorte: null, rotuloSorte: "Sem rolagens ainda", favorito: null });
  });

  it("conta críticos, desastres, sequência e maior total", () => {
    const e = calcularEstatisticas([
      rolagem({ escolhido: 20, total: 25 }),
      rolagem({ escolhido: 20, total: 24 }),
      rolagem({ escolhido: 1, total: 6 }),
      rolagem({ escolhido: 100, lados: 100, total: 110, rotulo: "Foco", sistemaId: "s2", especiais: ["100 natural"] }),
    ]);
    expect(e).toMatchObject({ total: 4, criticos: 3, desastres: 1, especiais: 1, maiorSequenciaCriticos: 2 });
    expect(e.maiorTotal?.total).toBe(110);
    expect(e.favorito).toEqual({ rotulo: "Força", vezes: 3 });
    expect(e.porSistema).toEqual([
      { sistemaId: "s1", vezes: 3 },
      { sistemaId: "s2", vezes: 1 },
    ]);
  });

  it("sucesso/falha e sorte invertida no rolar abaixo", () => {
    const e = calcularEstatisticas([
      rolagem({ regra: "abaixo", lados: 100, escolhido: 1, sucesso: true }),
      rolagem({ regra: "abaixo", lados: 100, escolhido: 1, sucesso: true }),
      rolagem({ regra: "abaixo", lados: 100, escolhido: 90, sucesso: false }),
    ]);
    expect([e.sucessos, e.falhas]).toEqual([2, 1]);
    // dois 1 (ótimos no rolar abaixo) e um 90 (ruim) → bem acima de 50
    expect(e.indiceSorte).toBeGreaterThan(60);
  });

  it("índice de sorte: média do dado no meio dá 50", () => {
    const e = calcularEstatisticas([rolagem({ escolhido: 1 }), rolagem({ escolhido: 20 })]);
    expect(e.indiceSorte).toBe(50);
    expect(e.rotuloSorte).toBe("Equilibrado");
  });

  it("rótulos de sorte", () => {
    expect(rotularSorte(70)).toBe("Abençoado pelos dados");
    expect(rotularSorte(55)).toBe("Sortudo");
    expect(rotularSorte(40)).toBe("Azarado");
    expect(rotularSorte(20)).toBe("Amaldiçoado");
  });
});
