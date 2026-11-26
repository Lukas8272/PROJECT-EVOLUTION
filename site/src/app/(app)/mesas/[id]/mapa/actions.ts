"use server";

import { z } from "zod";
import { exigirUsuario } from "@/lib/auth/dal";
import { banco, type Usuario } from "@/lib/db";
import { lerMapa, type Mapa } from "@/lib/mesas/mapa";
import { avaliar, ErroExpressao } from "@/lib/dados/expressao";
import { mudarVidaNaFicha, ordenarPorIniciativa, quemJoga } from "@/lib/mesas/combate";
import { aplicarOperacao, ErroMapa, esquemaOperacao, mapaParaVer, registrarResultado } from "@/lib/mesas/operacoes-mapa";
import { valoresSeguros } from "@/lib/personagens/validacao";
import { ehMestre, papelNaMesa, podeDesenhar, podeVerMesa } from "@/lib/mesas/permissoes";
import { barrasPublicas, type BarraPublica } from "@/lib/mesas/resumo";
import { variaveisDaFicha } from "@/lib/sistemas/calculos";
import { acoesDosCartoes, formulaDoCartao, lerCartoes, tituloDoCartao, type AcaoDeCartao } from "@/lib/sistemas/cartoes";
import { esquemaDefinicao } from "@/lib/sistemas/definicao";

const esquemaId = z.string().min(1).max(60);

/** Retrato e barras dos personagens no mapa (o mesmo que qualquer um da mesa já vê). */
export interface InfoToken {
  retratoUrl: string;
  donoId: string;
  barras: BarraPublica[];
  /** Cartões com fórmula (habilidades, armas…). Só vêm para o dono e o mestre: a ficha é privada. */
  acoes: AcaoDeCartao[];
}

export type EstadoMapa = {
  versao: number;
  /** Só vem quando mudou desde a versão que o navegador já tem (o fundo pode ser grande). */
  mapa: Mapa | null;
  personagens: Record<string, InfoToken>;
};

async function contexto(usuario: Usuario, mesaId: unknown) {
  const db = banco();
  const mesa = await db.buscarMesa(esquemaId.parse(mesaId));
  if (!mesa) throw new Error("Mesa não encontrada.");
  const participantes = await db.listarParticipantes(mesa.id);
  const papel = papelNaMesa(participantes, usuario.id);
  if (!podeVerMesa(papel)) throw new Error("Mesa não encontrada.");
  const mestre = ehMestre(papel);
  return { db, mesa, papel, mestre };
}

export async function lerEstadoMapa(mesaId: string, versaoConhecida: number): Promise<EstadoMapa> {
  const usuario = await exigirUsuario();
  const { db, mesa, mestre } = await contexto(usuario, mesaId);
  const [bruto, personagens, sistema] = await Promise.all([
    db.buscarMapa(mesa.id),
    db.listarPersonagensDaMesa(mesa.id),
    db.buscarSistema(mesa.sistemaId),
  ]);
  const mapa = lerMapa(bruto);
  const lida = sistema ? esquemaDefinicao.safeParse(sistema.definicao) : null;
  const def = lida?.success ? lida.data : null;
  const info: Record<string, InfoToken> = {};
  for (const p of personagens) {
    const controla = mestre || p.donoId === usuario.id;
    info[p.id] = {
      retratoUrl: p.retratoUrl,
      donoId: p.donoId,
      barras: barrasPublicas(def, p.valores),
      acoes: controla && def ? acoesDosCartoes(def, valoresSeguros(p.valores)) : [],
    };
  }
  return { versao: mapa.versao, mapa: mapa.versao === versaoConhecida ? null : mapaParaVer(mapa, mestre), personagens: info };
}

export type ResultadoOperacao = { ok: true; versao: number } | { ok: false; erro: string };

export async function operarMapa(mesaId: string, operacao: unknown): Promise<ResultadoOperacao> {
  const usuario = await exigirUsuario();
  const op = esquemaOperacao.safeParse(operacao);
  if (!op.success) return { ok: false, erro: "Operação inválida." };
  try {
    const { db, mesa, papel, mestre } = await contexto(usuario, mesaId);
    const personagens = (await db.listarPersonagensDaMesa(mesa.id)).map((p) => ({ id: p.id, donoId: p.donoId, nome: p.nome }));
    const ctx = { usuarioId: usuario.id, mestre, podeDesenhar: podeDesenhar(papel, mestre), personagens };
    const versao = await db.alterarMapa(mesa.id, (atual) => {
      const novo = aplicarOperacao(lerMapa(atual), op.data, ctx);
      return { mapa: novo, resultado: novo.versao };
    });
    return { ok: true, versao };
  } catch (e) {
    if (e instanceof ErroMapa) return { ok: false, erro: e.message };
    return { ok: false, erro: e instanceof Error ? e.message : "Não deu para salvar no mapa." };
  }
}

// ---------- combate: rolagens e vida (calculadas aqui, nunca no navegador) ----------

const esquemaAcaoCombate = z.discriminatedUnion("acao", [
  z.object({
    acao: z.literal("usarRolagem"),
    tokenId: z.string().max(40),
    /** Botão de rolagem da ficha (bloco do sistema) ou null para uma fórmula livre. */
    blocoId: z.string().max(40).nullable(),
    /** Cartão (habilidade, arma…) do bloco de cartões indicado em blocoId. */
    cartaoId: z.string().max(40).nullable().default(null),
    formula: z.string().trim().max(200).nullable(),
    alvoId: z.string().max(40).nullable(),
    efeito: z.enum(["nenhum", "dano", "cura"]),
  }),
  z.object({ acao: z.literal("rolarIniciativa") }),
  z.object({ acao: z.literal("ajustarVida"), tokenId: z.string().max(40), delta: z.number().int().min(-1_000_000).max(1_000_000) }),
]);
export type AcaoCombate = z.infer<typeof esquemaAcaoCombate>;

export type ResultadoCombate = { ok: true; texto: string } | { ok: false; erro: string };

export async function agirNoCombate(mesaId: string, pedido: unknown): Promise<ResultadoCombate> {
  const usuario = await exigirUsuario();
  const lido = esquemaAcaoCombate.safeParse(pedido);
  if (!lido.success) return { ok: false, erro: "Pedido inválido." };
  const acao = lido.data;
  try {
    const { db, mesa, mestre } = await contexto(usuario, mesaId);
    const [bruto, personagens, sistema] = await Promise.all([
      db.buscarMapa(mesa.id),
      db.listarPersonagensDaMesa(mesa.id),
      db.buscarSistema(mesa.sistemaId),
    ]);
    const mapa = lerMapa(bruto);
    const lida = sistema ? esquemaDefinicao.safeParse(sistema.definicao) : null;
    const def = lida?.success ? lida.data : null;
    const personagemDo = (tokenId: string | null) => {
      const t = mapa.tokens.find((x) => x.id === tokenId);
      return { token: t, personagem: t?.personagemId ? personagens.find((p) => p.id === t.personagemId) : undefined };
    };
    const vez = quemJoga(mapa);

    if (acao.acao === "rolarIniciativa") {
      if (!mestre) return { ok: false, erro: "Só o mestre rola a iniciativa." };
      if (!def?.regras.iniciativa) return { ok: false, erro: "Este sistema não tem fórmula de iniciativa. Digite os valores." };
      const valores: Record<string, number> = {};
      const linhas: string[] = [];
      for (const o of mapa.combate.ordem) {
        const { token, personagem } = personagemDo(o.tokenId);
        if (!token || !personagem) continue; // monstros: o mestre digita
        const r = avaliar(def.regras.iniciativa, variaveisDaFicha(def, valoresSeguros(personagem.valores)));
        valores[o.tokenId] = r.total;
        linhas.push(`${token.nome} ${r.total}`);
      }
      await db.alterarMapa(mesa.id, (atual) => {
        const m = lerMapa(atual);
        const ordem = ordenarPorIniciativa(m.combate.ordem.map((o) => (o.tokenId in valores ? { ...o, iniciativa: valores[o.tokenId] } : o)));
        const novo = { ...m, combate: { ...m.combate, ordem, vez: 0 } };
        return { mapa: registrarResultado(novo, { texto: "Iniciativa rolada.", detalhe: linhas.join(" · "), autorId: usuario.id, efeito: null }), resultado: null };
      });
      return { ok: true, texto: linhas.join(" · ") || "Ninguém com ficha no combate." };
    }

    if (acao.acao === "ajustarVida") {
      if (!mestre) return { ok: false, erro: "Só o mestre ajusta a vida direto." };
      return await aplicarVida(acao.tokenId, acao.delta, `${acao.delta > 0 ? "Cura" : "Dano"} do mestre`, "");
    }

    // usarRolagem
    const { token, personagem } = personagemDo(acao.tokenId);
    if (!token) return { ok: false, erro: "Esse token não está no mapa." };
    const dono = personagem?.donoId === usuario.id;
    if (!mestre && !dono) return { ok: false, erro: "Você só age com o seu personagem." };
    if (!mestre && mapa.combate.ativo && vez !== token.id) return { ok: false, erro: "Espere a sua vez." };
    let formula = acao.formula ?? "";
    let nomeAcao = "Rolagem";
    if (acao.blocoId) {
      const bloco = def?.paginas.flatMap((p) => p.blocos).find((b) => b.id === acao.blocoId);
      if (bloco?.tipo === "cartoes" && acao.cartaoId) {
        // A fórmula vem do cartão guardado na ficha (no servidor), não do que o navegador mandou.
        if (!personagem) return { ok: false, erro: "Só personagens têm cartões." };
        const cartao = lerCartoes(valoresSeguros(personagem.valores)[bloco.chave]).find((c) => c.id === acao.cartaoId);
        const f = cartao ? formulaDoCartao(bloco, cartao) : null;
        if (!cartao || !f) return { ok: false, erro: "Esse cartão não existe mais ou está sem fórmula." };
        formula = f;
        nomeAcao = tituloDoCartao(bloco, cartao);
      } else if (bloco?.tipo === "rolagem") {
        formula = bloco.formula;
        nomeAcao = bloco.rotulo;
      } else {
        return { ok: false, erro: "Esse botão não existe mais na ficha." };
      }
    }
    if (!formula) return { ok: false, erro: "Escreva uma fórmula." };
    const vars = def && personagem ? variaveisDaFicha(def, valoresSeguros(personagem.valores)) : {};
    const r = avaliar(formula, vars);
    const detalhe = `${formula} → ${r.dados.map((d) => `${d.expressao} [${d.resultados.join(", ")}]`).join(" ")} = ${r.total}`;
    const texto = `${token.nome} usou ${nomeAcao}: ${r.total}`;
    if (acao.efeito !== "nenhum" && acao.alvoId) {
      const delta = acao.efeito === "dano" ? -Math.abs(r.total) : Math.abs(r.total);
      return await aplicarVida(acao.alvoId, delta, texto, detalhe);
    }
    await db.alterarMapa(mesa.id, (atual) => ({
      mapa: registrarResultado(lerMapa(atual), { texto, detalhe, autorId: usuario.id, efeito: null }),
      resultado: null,
    }));
    return { ok: true, texto: `${texto} (${detalhe})` };

    /** Dano/cura: personagem → barra de vida da ficha; monstro → vida do token. */
    async function aplicarVida(alvoId: string, delta: number, texto: string, detalhe: string): Promise<ResultadoCombate> {
      const alvo = personagemDo(alvoId);
      if (!alvo.token) return { ok: false, erro: "O alvo não está no mapa." };
      let resumo: string;
      if (alvo.personagem) {
        const mudanca = mudarVidaNaFicha(def, valoresSeguros(alvo.personagem.valores), delta);
        if (!mudanca) return { ok: false, erro: "A ficha deste sistema não tem barra de vida." };
        await db.atualizarPersonagem(alvo.personagem.id, { valores: { ...alvo.personagem.valores, [mudanca.chave]: mudanca.valor } });
        resumo = `${alvo.token.nome} ${delta > 0 ? "+" : ""}${delta} (${mudanca.rotulo} ${mudanca.depois}/${mudanca.maximo})`;
      } else {
        if (!alvo.token.vida) return { ok: false, erro: `Dê vida a ${alvo.token.nome} no mapa primeiro.` };
        resumo = `${alvo.token.nome} ${delta > 0 ? "+" : ""}${delta}`;
      }
      await db.alterarMapa(mesa.id, (atual) => ({
        mapa: registrarResultado(lerMapa(atual), {
          texto: `${texto} → ${resumo}`,
          detalhe,
          autorId: usuario.id,
          efeito: { tokenId: alvoId, valor: delta },
          vidaNpc: !alvo.personagem,
        }),
        resultado: null,
      }));
      return { ok: true, texto: `${texto} → ${resumo}` };
    }
  } catch (e) {
    if (e instanceof ErroExpressao) return { ok: false, erro: `Fórmula com erro: ${e.message}` };
    return { ok: false, erro: e instanceof Error ? e.message : "Não deu para agir agora." };
  }
}
