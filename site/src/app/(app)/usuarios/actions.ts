"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirDono } from "@/lib/auth/dal";
import { banco } from "@/lib/db";

export interface EstadoCadastro {
  erro?: string;
  ok?: string;
}

const esquemaNome = z
  .string()
  .trim()
  .min(2, "O nome precisa ter pelo menos 2 letras.")
  .max(40, "Use no máximo 40 caracteres.")
  .regex(/^[\p{L}\p{N} ._-]+$/u, "Use só letras, números, espaço, ponto, hífen ou sublinhado.");

export async function cadastrarUsuario(_anterior: EstadoCadastro, formData: FormData): Promise<EstadoCadastro> {
  await exigirDono();
  const nome = esquemaNome.safeParse(formData.get("nome"));
  if (!nome.success) return { erro: nome.error.issues[0]?.message };

  try {
    const usuario = await banco().criarUsuario(nome.data, "membro");
    revalidatePath("/usuarios");
    return { ok: `${usuario.nome} já pode entrar com a senha do grupo.` };
  } catch (e) {
    if (e instanceof Error && e.message === "NOME_EM_USO") return { erro: "Esse nome já está cadastrado." };
    throw e;
  }
}

export async function removerUsuario(formData: FormData) {
  const dono = await exigirDono();
  const id = z.string().min(1).parse(formData.get("id"));
  if (id === dono.id) return; // o dono não remove a si mesmo
  await banco().removerUsuario(id);
  revalidatePath("/usuarios");
}

/**
 * Para quem esqueceu a senha própria ou perdeu o celular do 2FA: apaga a senha
 * própria, a verificação em duas etapas e as chaves de acesso. A pessoa volta a
 * entrar com a senha do grupo e configura tudo de novo em Conta.
 */
export async function redefinirSeguranca(formData: FormData) {
  await exigirDono();
  const id = z.string().min(1).parse(formData.get("id"));
  await banco().atualizarSeguranca(id, { senhaHash: null, totpSegredo: null, chaves: [] });
  revalidatePath("/usuarios");
}
