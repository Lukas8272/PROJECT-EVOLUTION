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

export async function exigirUsuario(): Promise<Usuario> {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/login");
  return usuario;
}

export async function exigirDono(): Promise<Usuario> {
  const usuario = await exigirUsuario();
  if (usuario.papel !== "dono") redirect("/");
  return usuario;
}
