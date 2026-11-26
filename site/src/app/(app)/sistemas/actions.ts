"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirUsuario } from "@/lib/auth/dal";
import { banco } from "@/lib/db";
import {
  definicaoInicial,
  esquemaArquivoSistema,
  esquemaDefinicao,
  primeiroErro,
  type Definicao,
} from "@/lib/sistemas/definicao";
import { podeEditarSistema } from "@/lib/sistemas/permissoes";

const esquemaCabecalho = z.object({
  nome: z.string().trim().min(1, "Dê um nome ao sistema.").max(80, "Use no máximo 80 caracteres."),
  descricao: z.string().trim().max(300, "Use no máximo 300 caracteres.").default(""),
});

export interface EstadoNovoSistema {
  erro?: string;
}

/** Cria um sistema vazio, ou a partir de um arquivo exportado, e abre o construtor. */
export async function criarSistema(_anterior: EstadoNovoSistema, formData: FormData): Promise<EstadoNovoSistema> {
  const usuario = await exigirUsuario();

  let definicao: Definicao = definicaoInicial();
  let nome = formData.get("nome");
  let descricao = formData.get("descricao") ?? "";

  const arquivo = formData.get("arquivo");
  if (arquivo instanceof File && arquivo.size > 0) {
    if (arquivo.size > 512_000) return { erro: "Arquivo grande demais (máximo 500 KB)." };
    let conteudo: unknown;
    try {
      conteudo = JSON.parse(await arquivo.text());
    } catch {
      return { erro: "O arquivo não é um JSON válido." };
    }
    const importado = esquemaArquivoSistema.safeParse(conteudo);
    if (!importado.success) return { erro: `Arquivo inválido: ${primeiroErro(importado.error)}` };
    definicao = importado.data.definicao;
    if (!String(nome ?? "").trim()) nome = importado.data.nome;
    if (!String(descricao).trim()) descricao = importado.data.descricao;
  }

  const cabecalho = esquemaCabecalho.safeParse({ nome, descricao });
  if (!cabecalho.success) return { erro: primeiroErro(cabecalho.error) };

  const sistema = await banco().criarSistema({ ...cabecalho.data, definicao }, usuario.id);
  revalidatePath("/");
  redirect(`/sistemas/${sistema.id}/editar`);
}

export type ResultadoSalvar = { ok: true; versao: number } | { ok: false; erro: string };

/** Chamada pelo construtor com o sistema inteiro. Valida tudo de novo no servidor. */
export async function salvarSistema(
  id: string,
  dados: { nome: string; descricao: string; definicao: unknown },
): Promise<ResultadoSalvar> {
  const usuario = await exigirUsuario();
  const db = banco();
  const sistema = await db.buscarSistema(z.string().min(1).parse(id));
  if (!sistema) return { ok: false, erro: "Sistema não encontrado." };
  if (!podeEditarSistema(usuario, sistema)) return { ok: false, erro: "Só quem criou o sistema (ou o dono) pode editar." };

  const cabecalho = esquemaCabecalho.safeParse({ nome: dados.nome, descricao: dados.descricao });
  if (!cabecalho.success) return { ok: false, erro: primeiroErro(cabecalho.error) };
  const definicao = esquemaDefinicao.safeParse(dados.definicao);
  if (!definicao.success) return { ok: false, erro: primeiroErro(definicao.error) };

  const salvo = await db.atualizarSistema(sistema.id, { ...cabecalho.data, definicao: definicao.data });
  revalidatePath("/");
  revalidatePath(`/sistemas/${sistema.id}`);
  return { ok: true, versao: salvo.versao };
}
