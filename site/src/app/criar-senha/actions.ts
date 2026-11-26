"use server";

import { redirect } from "next/navigation";
import { precisaCriarSenha, usuarioAtual } from "@/lib/auth/dal";
import { gerarHashSenha, problemaNaSenha } from "@/lib/auth/senha";
import { banco } from "@/lib/db";

export interface EstadoCriarSenha {
  erro?: string;
}

/** Primeiro acesso: troca a senha do grupo por uma senha só da pessoa. */
export async function criarSenhaPropria(_anterior: EstadoCriarSenha, formData: FormData): Promise<EstadoCriarSenha> {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/login");
  // Quem já tem senha própria troca pela Conta (pedindo a senha atual), nunca por aqui.
  if (!(await precisaCriarSenha(usuario.id))) redirect("/");

  const nova = String(formData.get("nova") ?? "");
  const problema = problemaNaSenha(nova);
  if (problema) return { erro: problema };
  if (nova !== String(formData.get("confirmar") ?? "")) return { erro: "A confirmação não é igual à nova senha." };

  await banco().atualizarSeguranca(usuario.id, { senhaHash: await gerarHashSenha(nova) });
  redirect("/");
}
