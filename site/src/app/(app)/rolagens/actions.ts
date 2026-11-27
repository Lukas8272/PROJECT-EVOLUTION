"use server";

import { z } from "zod";
import { exigirUsuario } from "@/lib/auth/dal";
import { avaliar, ErroExpressao } from "@/lib/dados/expressao";
import { paraPainel, registroDeExpressao, registroDeTeste, type AlvoRolagem, type OrigemRolagem, type RolagemDaMesa } from "@/lib/dados/registro";
import { resolverTeste, type ResultadoResolvido } from "@/lib/dados/resolver";
import { banco } from "@/lib/db";
import type { Personagem, Usuario } from "@/lib/db/tipos";
import { ehMestre, papelNaMesa, podeAbrirFicha, podeVerMesa } from "@/lib/mesas/permissoes";
import { valoresSeguros } from "@/lib/personagens/validacao";
import { variaveisDaFicha } from "@/lib/sistemas/calculos";
import { esquemaDefinicao, type Definicao } from "@/lib/sistemas/definicao";

/**
 * Rolagens sorteadas no servidor e guardadas com a mesa do personagem, para todos
 * da mesa verem no painel "Rolagens". O navegador manda o pedido, nunca o resultado
 * (a única exceção é o dado físico, quando o sistema permite digitar o que saiu).
 */

const esquemaId = z.string().min(1).max(60);
const esquemaRotulo = z.string().trim().min(1).max(80);
const esquemaExpressao = z.string().trim().min(1, "Digite os dados, ex.: 2d6 + 3.").max(80, "Fórmula longa demais.");

const esquemaAlvo = z.union([z.object({ personagemId: esquemaId }), z.object({ sistemaId: esquemaId }), z.object({ mesaId: esquemaId })]);

interface Contexto {
  usuario: Usuario;
  personagem: Personagem | null;
  definicao: Definicao | null;
  mesaId: string | null;
  sistemaId: string | null;
  mestre: boolean;
}

/**
 * Quem pode rolar: o dono ou o mestre da ficha; na ficha em branco, qualquer um (fica só no histórico
 * da pessoa); direto na mesa, quem joga ou mestra (visitante só assiste).
 */
async function contexto(alvoBruto: unknown): Promise<Contexto> {
  const usuario = await exigirUsuario();
  const alvo = esquemaAlvo.parse(alvoBruto) as AlvoRolagem;
  const db = banco();

  if ("personagemId" in alvo) {
    const personagem = await db.buscarPersonagem(alvo.personagemId);
    if (!personagem) throw new Error("Personagem não encontrado.");
    const papel = personagem.campanhaId ? papelNaMesa(await db.listarParticipantes(personagem.campanhaId), usuario.id) : null;
    if (!podeAbrirFicha(personagem, usuario.id, papel)) throw new Error("Personagem não encontrado.");
    const sistema = await db.buscarSistema(personagem.sistemaId);
    const def = sistema ? esquemaDefinicao.safeParse(sistema.definicao) : null;
    return {
      usuario,
      personagem,
      definicao: def?.success ? def.data : null,
      mesaId: personagem.campanhaId,
      sistemaId: personagem.sistemaId,
      mestre: ehMestre(papel),
    };
  }

  if ("sistemaId" in alvo) {
    const sistema = await db.buscarSistema(alvo.sistemaId);
    if (!sistema) throw new Error("Sistema não encontrado.");
    const def = esquemaDefinicao.safeParse(sistema.definicao);
    return { usuario, personagem: null, definicao: def.success ? def.data : null, mesaId: null, sistemaId: sistema.id, mestre: false };
  }

  const mesa = await db.buscarMesa(alvo.mesaId);
  if (!mesa) throw new Error("Mesa não encontrada.");
  const papel = papelNaMesa(await db.listarParticipantes(mesa.id), usuario.id);
  if (papel !== "mestre" && papel !== "jogador") throw new Error("Só quem joga ou mestra a mesa pode rolar.");
  return { usuario, personagem: null, definicao: null, mesaId: mesa.id, sistemaId: mesa.sistemaId, mestre: ehMestre(papel) };
}

function origem(ctx: Contexto, secreta: boolean): OrigemRolagem {
  return {
    usuarioId: ctx.usuario.id,
    sistemaId: ctx.sistemaId,
    campanhaId: ctx.mesaId,
    personagemId: ctx.personagem?.id ?? null,
    // Só o mestre faz rolagem secreta, e só dentro de uma mesa.
    secreta: secreta && ctx.mestre && ctx.mesaId !== null,
  };
}

const esquemaPedidoTeste = z.object({
  rotulo: esquemaRotulo,
  atributo: z.number().finite().min(-100_000).max(100_000).nullable(),
  modificador: z.number().finite().min(-100_000).max(100_000).default(0),
  modo: z.enum(["normal", "vantagem", "desvantagem"]).default("normal"),
  dadosFisicos: z.array(z.number().int().min(1).max(10_000)).max(10).optional(),
  cadencia: z.number().finite().min(0).max(100_000).default(0),
  secreta: z.boolean().default(false),
});

export type PedidoTesteServidor = z.input<typeof esquemaPedidoTeste>;

/** Teste de atributo pelas regras do sistema da ficha. O dado é sorteado aqui. */
export async function rolarTeste(alvo: AlvoRolagem, pedido: PedidoTesteServidor): Promise<{ ok: true; resultado: ResultadoResolvido } | { ok: false; erro: string }> {
  try {
    const ctx = await contexto(alvo);
    if (!ctx.definicao) return { ok: false, erro: "Use uma ficha para testar atributos." };
    const p = esquemaPedidoTeste.parse(pedido);
    const regras = ctx.definicao.regras;
    const fisico = Boolean(regras.dadoFisico && p.dadosFisicos?.length);
    const resultado = resolverTeste(regras, { ...p, dadosFisicos: fisico ? p.dadosFisicos : undefined });
    await banco().registrarRolagem(registroDeTeste(origem(ctx, p.secreta), resultado, fisico));
    return { ok: true, resultado };
  } catch (e) {
    return { ok: false, erro: e instanceof ErroExpressao || e instanceof Error ? e.message : "Não foi possível rolar." };
  }
}

export interface ResultadoRolagemLivre {
  total: number;
  detalhe: string;
  expressao: string;
}

/**
 * Dados avulsos ("2d6 + 3") ou a fórmula de um campo da ficha ("1d8 + Forca").
 * Na ficha, os nomes dos campos valem com os valores guardados no servidor.
 */
export async function rolarExpressao(
  alvo: AlvoRolagem,
  rotulo: string,
  expressao: string,
  secreta = false,
): Promise<{ ok: true; resultado: ResultadoRolagemLivre } | { ok: false; erro: string }> {
  try {
    const ctx = await contexto(alvo);
    const texto = esquemaExpressao.parse(expressao);
    const variaveis = ctx.personagem && ctx.definicao ? variaveisDaFicha(ctx.definicao, valoresSeguros(ctx.personagem.valores)) : {};
    const r = avaliar(texto, variaveis);
    if (!r.dados.length) return { ok: false, erro: "A fórmula precisa de pelo menos um dado (ex.: d20)." };
    const registro = registroDeExpressao(origem(ctx, secreta === true), esquemaRotulo.catch("Dados").parse(rotulo), texto, r);
    await banco().registrarRolagem(registro);
    return { ok: true, resultado: { total: r.total, detalhe: registro.detalhe, expressao: texto } };
  } catch (e) {
    if (e instanceof z.ZodError) return { ok: false, erro: e.issues[0]?.message ?? "Pedido inválido." };
    return { ok: false, erro: e instanceof Error ? e.message : "Não foi possível rolar." };
  }
}

const LIMITE_PAINEL = 40;

/**
 * Últimas rolagens da mesa para o painel. Quem participa vê as de todos;
 * rolagens secretas só aparecem para o mestre.
 */
export async function lerRolagensDaMesa(mesaId: string): Promise<{ rolagens: RolagemDaMesa[]; mestre: boolean } | null> {
  const usuario = await exigirUsuario();
  const id = esquemaId.safeParse(mesaId);
  if (!id.success) return null;
  const db = banco();
  const papel = papelNaMesa(await db.listarParticipantes(id.data), usuario.id);
  if (!podeVerMesa(papel)) return null;
  const mestre = ehMestre(papel);

  const [rolagens, usuarios, personagens] = await Promise.all([
    db.listarRolagensDaMesa(id.data, LIMITE_PAINEL),
    db.listarUsuarios(),
    db.listarPersonagensDaMesa(id.data),
  ]);
  const nomeUsuario = new Map(usuarios.map((u) => [u.id, u.nome]));
  const nomePersonagem = new Map(personagens.map((p) => [p.id, p.nome]));
  return {
    mestre,
    rolagens: rolagens
      .filter((r) => mestre || !r.secreta)
      .map((r) => paraPainel(r, nomeUsuario.get(r.usuarioId) ?? "Alguém", r.personagemId ? (nomePersonagem.get(r.personagemId) ?? null) : null)),
  };
}
