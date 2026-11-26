"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirUsuario } from "@/lib/auth/dal";
import { banco, PAPEIS_MESA, type Mesa, type Usuario } from "@/lib/db";
import { ehMestre, papelNaMesa } from "@/lib/mesas/permissoes";

const esquemaId = z.string().min(1).max(60);
const esquemaDados = z.object({
  nome: z.string().trim().min(1, "Dê um nome à mesa.").max(80),
  descricao: z.string().trim().max(500).default(""),
});

export type Resultado = { ok: true } | { ok: false; erro: string };

/** Garante que quem chamou é mestre da mesa (ou dono do site). */
async function exigirMestre(usuario: Usuario, mesaId: unknown): Promise<Mesa> {
  const db = banco();
  const mesa = await db.buscarMesa(esquemaId.parse(mesaId));
  if (!mesa) throw new Error("Mesa não encontrada.");
  const papel = papelNaMesa(await db.listarParticipantes(mesa.id), usuario.id);
  if (!ehMestre(papel)) throw new Error("Só o mestre pode fazer isso.");
  return mesa;
}

export async function criarMesa(_: Resultado | null, formData: FormData): Promise<Resultado> {
  const usuario = await exigirUsuario();
  const dados = esquemaDados.safeParse({ nome: formData.get("nome"), descricao: formData.get("descricao") ?? "" });
  if (!dados.success) return { ok: false, erro: dados.error.issues[0].message };
  const db = banco();
  const sistema = await db.buscarSistema(esquemaId.parse(formData.get("sistemaId") || "-"));
  if (!sistema) return { ok: false, erro: "Escolha um sistema." };
  const mesa = await db.criarMesa({ ...dados.data, sistemaId: sistema.id, criadoPor: usuario.id });
  redirect(`/mesas/${mesa.id}`);
}

export async function atualizarMesa(mesaId: string, _: Resultado | null, formData: FormData): Promise<Resultado> {
  const usuario = await exigirUsuario();
  const dados = esquemaDados.safeParse({ nome: formData.get("nome"), descricao: formData.get("descricao") ?? "" });
  if (!dados.success) return { ok: false, erro: dados.error.issues[0].message };
  const mesa = await exigirMestre(usuario, mesaId);
  await banco().atualizarMesa(mesa.id, dados.data);
  revalidatePath(`/mesas/${mesa.id}`);
  return { ok: true };
}

export async function removerMesa(mesaId: string): Promise<void> {
  const usuario = await exigirUsuario();
  const mesa = await exigirMestre(usuario, mesaId);
  await banco().removerMesa(mesa.id);
  redirect("/mesas");
}

export async function convidar(mesaId: string, _: Resultado | null, formData: FormData): Promise<Resultado> {
  const usuario = await exigirUsuario();
  const mesa = await exigirMestre(usuario, mesaId);
  const papel = z.enum(PAPEIS_MESA).safeParse(formData.get("papel"));
  if (!papel.success) return { ok: false, erro: "Escolha o papel." };
  const db = banco();
  const convidado = await db.buscarUsuarioPorId(esquemaId.parse(formData.get("usuarioId") || "-"));
  if (!convidado) return { ok: false, erro: "Escolha alguém cadastrado no site." };
  await db.definirParticipante(mesa.id, convidado.id, papel.data);
  revalidatePath(`/mesas/${mesa.id}`);
  return { ok: true };
}

export async function mudarPapel(mesaId: string, usuarioId: string, papel: string): Promise<void> {
  const usuario = await exigirUsuario();
  const mesa = await exigirMestre(usuario, mesaId);
  const novo = z.enum(PAPEIS_MESA).parse(papel);
  const db = banco();
  const participantes = await db.listarParticipantes(mesa.id);
  const alvo = participantes.find((p) => p.usuarioId === esquemaId.parse(usuarioId));
  if (!alvo) throw new Error("Essa pessoa não está na mesa.");
  // A mesa nunca fica sem mestre.
  if (alvo.papel === "mestre" && novo !== "mestre" && participantes.filter((p) => p.papel === "mestre").length === 1) {
    throw new Error("A mesa precisa de pelo menos um mestre.");
  }
  await db.definirParticipante(mesa.id, alvo.usuarioId, novo);
  revalidatePath(`/mesas/${mesa.id}`);
}

/** O mestre tira alguém; qualquer um pode sair sozinho. */
export async function tirarDaMesa(mesaId: string, usuarioId: string): Promise<void> {
  const usuario = await exigirUsuario();
  const db = banco();
  const mesa = await db.buscarMesa(esquemaId.parse(mesaId));
  if (!mesa) throw new Error("Mesa não encontrada.");
  const participantes = await db.listarParticipantes(mesa.id);
  const alvoId = esquemaId.parse(usuarioId);
  const saindoSozinho = alvoId === usuario.id;
  if (!saindoSozinho && !ehMestre(papelNaMesa(participantes, usuario.id))) throw new Error("Só o mestre pode fazer isso.");
  const alvo = participantes.find((p) => p.usuarioId === alvoId);
  if (alvo?.papel === "mestre" && participantes.filter((p) => p.papel === "mestre").length === 1) {
    throw new Error("A mesa precisa de pelo menos um mestre. Passe o papel antes de sair.");
  }
  await db.removerParticipante(mesa.id, alvoId);
  revalidatePath(`/mesas/${mesa.id}`);
  if (saindoSozinho) redirect("/mesas");
}

/** Jogador (ou mestre) leva um personagem seu, do mesmo sistema, para a mesa. */
export async function levarPersonagem(mesaId: string, _: Resultado | null, formData: FormData): Promise<Resultado> {
  const usuario = await exigirUsuario();
  const db = banco();
  const mesa = await db.buscarMesa(esquemaId.parse(mesaId));
  if (!mesa) return { ok: false, erro: "Mesa não encontrada." };
  const papel = papelNaMesa(await db.listarParticipantes(mesa.id), usuario.id);
  if (papel !== "mestre" && papel !== "jogador") return { ok: false, erro: "Visitantes não levam personagens." };
  const personagem = await db.buscarPersonagem(esquemaId.parse(formData.get("personagemId") || "-"));
  if (!personagem || personagem.donoId !== usuario.id) return { ok: false, erro: "Escolha um personagem seu." };
  if (personagem.sistemaId !== mesa.sistemaId) return { ok: false, erro: "Esse personagem é de outro sistema." };
  await db.definirMesaDoPersonagem(personagem.id, mesa.id);
  revalidatePath(`/mesas/${mesa.id}`);
  return { ok: true };
}

/** Tira o personagem da mesa: o dono ou o mestre. A ficha continua existindo. */
export async function tirarPersonagem(personagemId: string): Promise<void> {
  const usuario = await exigirUsuario();
  const db = banco();
  const personagem = await db.buscarPersonagem(esquemaId.parse(personagemId));
  if (!personagem?.campanhaId) return;
  const mesaId = personagem.campanhaId;
  if (personagem.donoId !== usuario.id) await exigirMestre(usuario, mesaId);
  await db.definirMesaDoPersonagem(personagem.id, null);
  revalidatePath(`/mesas/${mesaId}`);
}
