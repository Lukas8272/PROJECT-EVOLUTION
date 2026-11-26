import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { banco, type Usuario } from "@/lib/db";
import { NOME_COOKIE } from "./constantes";
import { lerToken } from "./sessao";

/**
 * Camada de acesso: toda tela e ação do servidor que precisa saber "quem é"
 * passa por aqui. O usuário é buscado no banco a cada requisição, então quem
 * for removido pelo dono perde o acesso na hora, mesmo com o cookie válido.
 */
export const usuarioAtual = cache(async (): Promise<Usuario | null> => {
  const sessao = await lerToken((await cookies()).get(NOME_COOKIE)?.value);
  if (!sessao) return null;
  return banco().buscarUsuarioPorId(sessao.uid);
});

/**
 * No site publicado, a senha do grupo serve só para o primeiro acesso: quem
 * ainda não tem senha própria é levado a criar uma antes de usar o site, para
 * que ninguém do grupo consiga entrar como outra pessoa (nem como o dono).
 * Em desenvolvimento fica opcional (ligue com EXIGIR_SENHA_PROPRIA=1).
 */
export function senhaPropriaObrigatoria(): boolean {
  return process.env.NODE_ENV === "production" || process.env.EXIGIR_SENHA_PROPRIA === "1";
}

export const precisaCriarSenha = cache(async (usuarioId: string): Promise<boolean> => {
  if (!senhaPropriaObrigatoria()) return false;
  const { senhaHash } = await banco().buscarSeguranca(usuarioId);
  return !senhaHash;
});

export async function exigirUsuario(): Promise<Usuario> {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/login");
  if (await precisaCriarSenha(usuario.id)) redirect("/criar-senha");
  return usuario;
}

export async function exigirDono(): Promise<Usuario> {
  const usuario = await exigirUsuario();
  if (usuario.papel !== "dono") redirect("/");
  return usuario;
}
