import type { Participante, PapelMesa, Personagem } from "@/lib/db/tipos";

/**
 * Regras de acesso das mesas. Funções puras: a página e as ações do servidor
 * buscam os dados e perguntam aqui.
 *
 * - mestre: vê e edita todas as fichas da mesa, convida e muda papéis, mexe em tudo no mapa;
 * - jogador: vê e edita só a própria ficha; dos outros vê nome, retrato e barras; move o próprio token;
 * - visitante: vê nomes, barras e o mapa, sem editar nada.
 */

export function papelNaMesa(participantes: Participante[], usuarioId: string): PapelMesa | null {
  return participantes.find((p) => p.usuarioId === usuarioId)?.papel ?? null;
}

/**
 * Só o mestre daquela mesa. Nem o dono do site tem exceção: a ficha de um jogador
 * é vista apenas por ele e pelo mestre da campanha em que o personagem está.
 */
export function ehMestre(papel: PapelMesa | null): boolean {
  return papel === "mestre";
}

/** Só quem foi convidado para a mesa a enxerga. */
export function podeVerMesa(papel: PapelMesa | null): boolean {
  return papel !== null;
}

/** Ficha completa: só o dono do personagem e o mestre da mesa em que ele está. */
export function podeAbrirFicha(
  personagem: Pick<Personagem, "donoId" | "campanhaId">,
  usuarioId: string,
  papelNaMesaDoPersonagem: PapelMesa | null,
): boolean {
  if (personagem.donoId === usuarioId) return true;
  return personagem.campanhaId !== null && papelNaMesaDoPersonagem === "mestre";
}

/** Mover um token: o mestre move todos; o jogador, só o dos próprios personagens. */
export function podeMoverToken(
  token: { personagemId: string | null },
  personagens: Pick<Personagem, "id" | "donoId">[],
  usuarioId: string,
  mestre: boolean,
): boolean {
  if (mestre) return true;
  if (!token.personagemId) return false;
  return personagens.some((p) => p.id === token.personagemId && p.donoId === usuarioId);
}

/** Só o mestre e os jogadores desenham no mapa; visitante só olha. */
export function podeDesenhar(papel: PapelMesa | null, mestre: boolean): boolean {
  return mestre || papel === "jogador";
}
