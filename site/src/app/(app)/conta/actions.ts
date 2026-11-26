"use server";

import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirUsuario, senhaPropriaObrigatoria } from "@/lib/auth/dal";
import { gerarHashSenha, problemaNaSenha, senhaDoUsuarioConfere } from "@/lib/auth/senha";
import { codigoTotpConfere, gerarSegredoTotp, qrCodeTotp } from "@/lib/auth/totp";
import { conferirCadastroChave, opcoesCadastroChave } from "@/lib/auth/webauthn";
import { banco } from "@/lib/db";
import { BANNERS_PERFIL, CORES_PERFIL } from "@/lib/db/tipos";

export interface Resultado {
  ok?: string;
  erro?: string;
}

const pronto = (ok: string): Resultado => {
  revalidatePath("/conta");
  return { ok };
};

// ---------- perfil ----------

const esquemaPerfil = z.object({
  descricao: z.string().trim().max(300, "A descrição pode ter no máximo 300 caracteres."),
  avatarUrl: z
    .string()
    .trim()
    .max(400_000, "Foto grande demais.")
    .refine(
      (v) => v === "" || /^https:\/\/\S+$/.test(v) || /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v),
      "Foto inválida.",
    ),
  cor: z.enum(CORES_PERFIL),
  banner: z.enum(BANNERS_PERFIL),
});

export async function salvarPerfil(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const usuario = await exigirUsuario();
  const dados = esquemaPerfil.safeParse(Object.fromEntries(formData));
  if (!dados.success) return { erro: dados.error.issues[0]?.message };
  await banco().atualizarPerfil(usuario.id, dados.data);
  revalidatePath("/", "layout");
  return pronto("Perfil salvo.");
}

// ---------- senha ----------

export async function trocarSenha(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const usuario = await exigirUsuario();
  const atual = String(formData.get("atual") ?? "");
  const nova = String(formData.get("nova") ?? "");
  const confirmar = String(formData.get("confirmar") ?? "");

  if (!(await senhaDoUsuarioConfere(usuario.id, atual))) return { erro: "A senha atual não confere." };
  const problema = problemaNaSenha(nova);
  if (problema) return { erro: problema };
  if (nova !== confirmar) return { erro: "A confirmação não é igual à nova senha." };

  await banco().atualizarSeguranca(usuario.id, { senhaHash: await gerarHashSenha(nova) });
  return pronto("Senha própria salva. A senha do grupo não vale mais para a sua conta.");
}

export async function voltarParaSenhaDoGrupo(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const usuario = await exigirUsuario();
  if (senhaPropriaObrigatoria()) return { erro: "Neste site cada um precisa da própria senha." };
  if (!(await senhaDoUsuarioConfere(usuario.id, String(formData.get("atual") ?? "")))) {
    return { erro: "A senha atual não confere." };
  }
  await banco().atualizarSeguranca(usuario.id, { senhaHash: null });
  return pronto("Pronto: você volta a entrar com a senha do grupo.");
}

// ---------- e-mail ----------

export async function salvarEmail(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const usuario = await exigirUsuario();
  const texto = String(formData.get("email") ?? "").trim();
  if (texto && !z.email().safeParse(texto).success) return { erro: "Esse e-mail não parece válido." };
  if (texto.length > 200) return { erro: "E-mail longo demais." };
  await banco().atualizarSeguranca(usuario.id, { email: texto || null });
  return pronto(texto ? "E-mail salvo." : "E-mail removido.");
}

// ---------- verificação em duas etapas ----------

/** Gera um segredo novo e o QR code. Só é gravado depois de confirmado com um código. */
export async function iniciarDuasEtapas(): Promise<{ segredo: string; svg: string } | { erro: string }> {
  const usuario = await exigirUsuario();
  const { totpSegredo } = await banco().buscarSeguranca(usuario.id);
  if (totpSegredo) return { erro: "A verificação em duas etapas já está ativa." };
  const segredo = gerarSegredoTotp();
  const { svg } = await qrCodeTotp(usuario.nome, segredo);
  return { segredo, svg };
}

export async function confirmarDuasEtapas(segredo: string, codigo: string): Promise<Resultado> {
  const usuario = await exigirUsuario();
  const limpo = z.string().regex(/^[A-Z2-7]{16,64}$/).safeParse(segredo);
  if (!limpo.success) return { erro: "Segredo inválido. Comece de novo." };
  if (!codigoTotpConfere(limpo.data, codigo)) return { erro: "Código incorreto. Confira o app e tente de novo." };
  await banco().atualizarSeguranca(usuario.id, { totpSegredo: limpo.data });
  return pronto("Verificação em duas etapas ativada.");
}

export async function desativarDuasEtapas(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const usuario = await exigirUsuario();
  const { totpSegredo } = await banco().buscarSeguranca(usuario.id);
  if (!totpSegredo) return { erro: "A verificação em duas etapas já está desligada." };
  if (!codigoTotpConfere(totpSegredo, String(formData.get("codigo") ?? ""))) return { erro: "Código incorreto." };
  await banco().atualizarSeguranca(usuario.id, { totpSegredo: null });
  return pronto("Verificação em duas etapas desativada.");
}

// ---------- chaves de acesso ----------

export async function iniciarCadastroDeChave() {
  const usuario = await exigirUsuario();
  const { chaves } = await banco().buscarSeguranca(usuario.id);
  if (chaves.length >= 10) throw new Error("Limite de 10 chaves por conta.");
  return opcoesCadastroChave(usuario, chaves);
}

export async function finalizarCadastroDeChave(resposta: RegistrationResponseJSON, nome: string): Promise<Resultado> {
  const usuario = await exigirUsuario();
  const nomeLimpo = z.string().trim().min(1).max(60).catch("Aparelho").parse(nome);
  const chave = await conferirCadastroChave(usuario, resposta, nomeLimpo);
  if (!chave) return { erro: "Não foi possível confirmar a chave. Tente de novo." };
  const seguranca = await banco().buscarSeguranca(usuario.id);
  if (seguranca.chaves.some((c) => c.id === chave.id)) return { erro: "Esta chave já está cadastrada." };
  await banco().atualizarSeguranca(usuario.id, { chaves: [...seguranca.chaves, chave] });
  return pronto(`Chave "${chave.nome}" cadastrada.`);
}

export async function removerChave(_anterior: Resultado, formData: FormData): Promise<Resultado> {
  const usuario = await exigirUsuario();
  const id = String(formData.get("id") ?? "");
  const seguranca = await banco().buscarSeguranca(usuario.id);
  if (!seguranca.chaves.some((c) => c.id === id)) return { erro: "Chave não encontrada." };
  await banco().atualizarSeguranca(usuario.id, { chaves: seguranca.chaves.filter((c) => c.id !== id) });
  return pronto("Chave removida.");
}
