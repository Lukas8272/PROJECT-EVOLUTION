/**
 * Ficha ao vivo: junta o que chegou do servidor (dano no combate, mestre editando)
 * com o que está na tela, sem apagar o que o jogador está digitando agora.
 */
export function juntarRemoto<T>(local: Record<string, T>, remoto: Record<string, T>, protegidas: Set<string>) {
  const valores: Record<string, T> = { ...local };
  const mudaram: string[] = [];
  for (const [chave, v] of Object.entries(remoto)) {
    // Campo com mudança local ainda não salva: a versão da tela vence.
    if (protegidas.has(chave)) continue;
    if (JSON.stringify(local[chave]) !== JSON.stringify(v)) {
      valores[chave] = v;
      mudaram.push(chave);
    }
  }
  return { valores, mudaram };
}
