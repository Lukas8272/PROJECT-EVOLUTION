import { valoresSeguros } from "@/lib/personagens/validacao";
import { calcularFicha } from "@/lib/sistemas/calculos";
import type { Definicao } from "@/lib/sistemas/definicao";
import { LIMITE_LOG, novoIdMapa, type Combate, type EntradaLog, type Mapa } from "./mapa";

/**
 * Combate no mapa: ordem de turnos, rodada e registro (log).
 * Não decide regra nenhuma: quem calcula é a fórmula do sistema, e quem aplica dano é a mesa.
 */

/** Primeira barra da ficha: é nela que dano e cura entram (normalmente a vida). */
export function barraDeVida(def: Definicao | null) {
  if (!def) return null;
  for (const p of def.paginas) for (const b of p.blocos) if (b.tipo === "barra") return b;
  return null;
}

/** Soma (cura) ou tira (dano) da barra de vida; fica entre 0 e o máximo. */
export function mudarVidaNaFicha(def: Definicao | null, valores: Record<string, unknown>, delta: number) {
  const barra = barraDeVida(def);
  if (!barra) return null;
  const bruto = valores[barra.chave];
  const atualObj = bruto && typeof bruto === "object" && !Array.isArray(bruto) ? (bruto as { atual?: unknown; maximo?: unknown }) : {};
  const guardado = typeof atualObj.maximo === "number" && atualObj.maximo > 0 ? atualObj.maximo : barra.maximo;
  const maximo = barra.porcentagem ? 100 : (def ? calcularFicha(def, valoresSeguros(valores)).maximos[barra.chave] : undefined) ?? guardado;
  const antes = Math.min(maximo, Math.max(0, typeof atualObj.atual === "number" ? atualObj.atual : maximo));
  const depois = Math.min(maximo, Math.max(0, antes + delta));
  return { chave: barra.chave, rotulo: barra.rotulo, antes, depois, maximo, valor: { atual: depois, maximo } };
}

export function mudarVidaDoToken(vida: { atual: number; maximo: number }, delta: number) {
  return { ...vida, atual: Math.min(vida.maximo, Math.max(0, vida.atual + delta)) };
}

/** Maior iniciativa primeiro; quem não tem fica no fim, na ordem em que estava. */
export function ordenarPorIniciativa(ordem: Combate["ordem"]): Combate["ordem"] {
  return ordem
    .map((o, i) => ({ o, i }))
    .sort((a, b) => {
      const va = a.o.iniciativa;
      const vb = b.o.iniciativa;
      if (va === null && vb === null) return a.i - b.i;
      if (va === null) return 1;
      if (vb === null) return -1;
      return vb - va || a.i - b.i;
    })
    .map((x) => x.o);
}

/** Próximo da ordem; ao passar do último, começa a próxima rodada. */
export function proximoTurno(c: Combate): Combate {
  if (c.ordem.length === 0) return c;
  const vez = c.vez + 1;
  return vez >= c.ordem.length ? { ...c, vez: 0, rodada: c.rodada + 1 } : { ...c, vez };
}

/** Tira alguém da ordem sem pular a vez de quem está jogando. */
export function tirarDaOrdem(c: Combate, tokenId: string): Combate {
  const i = c.ordem.findIndex((o) => o.tokenId === tokenId);
  if (i < 0) return c;
  const ordem = c.ordem.filter((o) => o.tokenId !== tokenId);
  let vez = i < c.vez ? c.vez - 1 : c.vez;
  if (vez >= ordem.length) vez = 0;
  return { ...c, ordem, vez, ativo: c.ativo && ordem.length > 0 };
}

export function quemJoga(m: Pick<Mapa, "combate">): string | null {
  return m.combate.ativo ? (m.combate.ordem[m.combate.vez]?.tokenId ?? null) : null;
}

export function adicionarLog(m: Mapa, entrada: Omit<EntradaLog, "id" | "rodada" | "em">): Mapa {
  const nova: EntradaLog = { ...entrada, id: novoIdMapa(), rodada: m.combate.rodada, em: new Date().toISOString() };
  const log = [...m.combate.log, nova].slice(-LIMITE_LOG);
  return { ...m, combate: { ...m.combate, log } };
}
