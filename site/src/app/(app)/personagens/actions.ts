"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirUsuario } from "@/lib/auth/dal";
import { banco, type Personagem, type Usuario } from "@/lib/db";
import { papelNaMesa, podeAbrirFicha } from "@/lib/mesas/permissoes";
import { esquemaMudanca, esquemaNomePersonagem, valoresSeguros } from "@/lib/personagens/validacao";

const esquemaId = z.string().min(1).max(60);

/** Só o dono apaga o personagem. */
async function meuPersonagem(usuario: Usuario, id: unknown): Promise<Personagem> {
  const personagem = await banco().buscarPersonagem(esquemaId.parse(id));
  if (!personagem || personagem.donoId !== usuario.id) throw new Error("Personagem não encontrado.");
  return personagem;
}

/** Editar a ficha: o dono ou o mestre da mesa em que o personagem está. */
async function personagemEditavel(usuario: Usuario, id: unknown): Promise<Personagem> {
  const db = banco();
  const personagem = await db.buscarPersonagem(esquemaId.parse(id));
  if (!personagem) throw new Error("Personagem não encontrado.");
  const papel = personagem.campanhaId ? papelNaMesa(await db.listarParticipantes(personagem.campanhaId), usuario.id) : null;
  if (!podeAbrirFicha(personagem, usuario.id, papel)) throw new Error("Personagem não encontrado.");
  return personagem;
}

export async function criarPersonagem(sistemaId: string, formData: FormData): Promise<void> {
  const usuario = await exigirUsuario();
  const db = banco();
  const sistema = await db.buscarSistema(esquemaId.parse(sistemaId));
  if (!sistema) throw new Error("Sistema não encontrado.");
  const nome = esquemaNomePersonagem.safeParse(formData.get("nome") || "Novo personagem");
  const personagem = await db.criarPersonagem({
    donoId: usuario.id,
    sistemaId: sistema.id,
    versaoSistema: sistema.versao,
    nome: nome.success ? nome.data : "Novo personagem",
  });
  redirect(`/personagens/${personagem.id}`);
}

export type ResultadoSalvar = { ok: true; alteradoEm: string } | { ok: false; erro: string };

/**
 * Salvamento automático da ficha: recebe só o que mudou. Os valores chegam como
 * "remendo" (só os campos alterados) e são juntados aos guardados, para não
 * desfazer o que mudou por outro caminho (dano no combate, mestre editando).
 */
export async function salvarPersonagem(id: string, mudanca: unknown): Promise<ResultadoSalvar> {
  const usuario = await exigirUsuario();
  const lida = esquemaMudanca.safeParse(mudanca);
  if (!lida.success) return { ok: false, erro: lida.error.issues[0]?.message ?? "Dados inválidos." };
  try {
    const personagem = await personagemEditavel(usuario, id);
    const db = banco();
    const sistema = lida.data.valores ? await db.buscarSistema(personagem.sistemaId) : null;
    const salvo = await db.atualizarPersonagem(personagem.id, {
      ...lida.data,
      ...(lida.data.valores ? { valores: { ...personagem.valores, ...lida.data.valores } } : {}),
      ...(sistema ? { versaoSistema: sistema.versao } : {}),
    });
    return { ok: true, alteradoEm: salvo.alteradoEm };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : "Não deu para salvar." };
  }
}

export async function removerPersonagem(id: string): Promise<void> {
  const usuario = await exigirUsuario();
  const personagem = await meuPersonagem(usuario, id);
  await banco().removerPersonagem(personagem.id);
  revalidatePath(`/sistemas/${personagem.sistemaId}`);
  redirect(`/sistemas/${personagem.sistemaId}`);
}

/** Criar a partir da aba Fichas, escolhendo o sistema num seletor. */
export async function criarPersonagemEscolhendo(formData: FormData): Promise<void> {
  await criarPersonagem(String(formData.get("sistemaId") ?? ""), formData);
}

/** Arquivar ou desarquivar: só o dono. A ficha continua salva e na mesa. */
export async function arquivarPersonagem(id: string, arquivar: boolean): Promise<void> {
  const usuario = await exigirUsuario();
  const personagem = await meuPersonagem(usuario, id);
  await banco().atualizarPersonagem(personagem.id, { arquivado: arquivar === true });
  revalidatePath("/personagens");
}

/** Categoria livre para organizar as fichas: só o dono. Vazio = sem categoria. */
export async function definirCategoria(id: string, formData: FormData): Promise<void> {
  const usuario = await exigirUsuario();
  const personagem = await meuPersonagem(usuario, id);
  const categoria = String(formData.get("categoria") ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
  await banco().atualizarPersonagem(personagem.id, { categoria });
  revalidatePath("/personagens");
}

export type AtualizacaoFicha = { alteradoEm: string; nome: string; valores: Record<string, unknown> } | null;

/**
 * Ficha ao vivo: devolve a versão guardada só se mudou desde `conhecido`
 * (o navegador pergunta de tempos em tempos). Mesmas regras de acesso da ficha.
 */
export async function lerFichaAoVivo(id: string, conhecido: string): Promise<AtualizacaoFicha> {
  const usuario = await exigirUsuario();
  try {
    const personagem = await personagemEditavel(usuario, id);
    if (personagem.alteradoEm === conhecido) return null;
    return { alteradoEm: personagem.alteradoEm, nome: personagem.nome, valores: valoresSeguros(personagem.valores) };
  } catch {
    return null;
  }
}
