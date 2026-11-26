import { z } from "zod";
import {
  encaixar,
  esquemaDesenho,
  esquemaGrade,
  esquemaMapa,
  LIMITE_DESENHOS,
  LIMITE_TOKENS,
  limitarAoMapa,
  novoIdMapa,
  type Mapa,
  type Token,
} from "./mapa";
import { adicionarLog, mudarVidaDoToken, ordenarPorIniciativa, proximoTurno, quemJoga, tirarDaOrdem } from "./combate";
import { podeMoverToken } from "./permissoes";

/** Tudo que alguém pode fazer no mapa. O servidor valida e confere a permissão de cada uma. */
export const esquemaOperacao = z.discriminatedUnion("op", [
  z.object({ op: z.literal("mover"), tokenId: z.string().max(40), x: z.number().finite(), y: z.number().finite() }),
  z.object({ op: z.literal("desenhar"), desenho: esquemaDesenho }),
  z.object({ op: z.literal("apagarDesenho"), desenhoId: z.string().max(40) }),
  z.object({ op: z.literal("limparDesenhos") }),
  z.object({
    op: z.literal("colocarPersonagem"),
    personagemId: z.string().max(60),
    x: z.number().finite(),
    y: z.number().finite(),
  }),
  z.object({
    op: z.literal("criarToken"),
    nome: z.string().trim().min(1).max(60),
    imagem: z.string().max(400_000).default(""),
    cor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#ef4444"),
    x: z.number().finite(),
    y: z.number().finite(),
  }),
  z.object({
    op: z.literal("editarToken"),
    tokenId: z.string().max(40),
    tamanho: z.number().min(0.5).max(6).optional(),
    oculto: z.boolean().optional(),
    nome: z.string().trim().min(1).max(60).optional(),
  }),
  z.object({ op: z.literal("removerToken"), tokenId: z.string().max(40) }),
  z.object({ op: z.literal("grade"), grade: esquemaGrade }),
  // ---------- combate ----------
  z.object({ op: z.literal("iniciarCombate"), tokenIds: z.array(z.string().max(40)).min(1).max(60) }),
  z.object({ op: z.literal("definirIniciativa"), tokenId: z.string().max(40), valor: z.number().finite().min(-9999).max(9999).nullable() }),
  z.object({ op: z.literal("ordenarIniciativa") }),
  z.object({ op: z.literal("passarTurno") }),
  z.object({ op: z.literal("encerrarCombate") }),
  z.object({ op: z.literal("entrarNoCombate"), tokenId: z.string().max(40) }),
  z.object({ op: z.literal("tirarDoCombate"), tokenId: z.string().max(40) }),
  /** Vida própria de monstro/NPC (null tira). */
  z.object({ op: z.literal("vidaToken"), tokenId: z.string().max(40), maximo: z.number().int().min(1).max(1_000_000).nullable() }),
  z.object({
    op: z.literal("fundo"),
    fundo: z.string(),
    largura: z.number().int().min(200).max(8000),
    altura: z.number().int().min(200).max(8000),
  }),
]);
export type Operacao = z.infer<typeof esquemaOperacao>;

export interface ContextoMapa {
  usuarioId: string;
  mestre: boolean;
  podeDesenhar: boolean;
  /** Personagens que estão na mesa. */
  personagens: { id: string; donoId: string; nome: string }[];
}

export class ErroMapa extends Error {}

/** Aplica uma operação e devolve o mapa novo (com versão +1). Lança ErroMapa se não puder. */
export function aplicarOperacao(mapa: Mapa, operacao: Operacao, ctx: ContextoMapa): Mapa {
  const proibido = () => {
    throw new ErroMapa("Você não pode fazer isso neste mapa.");
  };
  const so = (cond: boolean) => {
    if (!cond) proibido();
  };
  const novo: Mapa = { ...mapa, tokens: [...mapa.tokens], desenhos: [...mapa.desenhos], versao: mapa.versao + 1 };
  const acharToken = (id: string): Token => {
    const t = novo.tokens.find((x) => x.id === id);
    if (!t) throw new ErroMapa("Esse token não está mais no mapa.");
    return t;
  };
  const posicao = (x: number, y: number, tamanho = 1) => {
    const p = limitarAoMapa(novo, x, y);
    // Encaixar pode passar da borda (ex.: último quadrado); limita de novo.
    return limitarAoMapa(novo, encaixar(p.x, novo.grade, tamanho), encaixar(p.y, novo.grade, tamanho));
  };
  const trocarToken = (t: Token) => (novo.tokens = novo.tokens.map((x) => (x.id === t.id ? t : x)));

  switch (operacao.op) {
    case "mover": {
      const t = acharToken(operacao.tokenId);
      so(podeMoverToken(t, ctx.personagens, ctx.usuarioId, ctx.mestre));
      trocarToken({ ...t, ...posicao(operacao.x, operacao.y, t.tamanho) });
      break;
    }
    case "desenhar":
      so(ctx.podeDesenhar);
      if (novo.desenhos.length >= LIMITE_DESENHOS) throw new ErroMapa("Desenhos demais. Peça ao mestre para limpar.");
      novo.desenhos.push({ ...operacao.desenho, autorId: ctx.usuarioId });
      break;
    case "apagarDesenho": {
      const d = novo.desenhos.find((x) => x.id === operacao.desenhoId);
      if (!d) break;
      so(ctx.mestre || d.autorId === ctx.usuarioId);
      novo.desenhos = novo.desenhos.filter((x) => x.id !== d.id);
      break;
    }
    case "limparDesenhos":
      so(ctx.mestre);
      novo.desenhos = [];
      break;
    case "colocarPersonagem": {
      const p = ctx.personagens.find((x) => x.id === operacao.personagemId);
      if (!p) throw new ErroMapa("Esse personagem não está na mesa.");
      so(ctx.mestre || p.donoId === ctx.usuarioId);
      if (novo.tokens.some((t) => t.personagemId === p.id)) throw new ErroMapa("Esse personagem já está no mapa.");
      if (novo.tokens.length >= LIMITE_TOKENS) throw new ErroMapa("Tokens demais no mapa.");
      novo.tokens.push({
        id: novoIdMapa(),
        personagemId: p.id,
        nome: p.nome,
        imagem: "",
        tamanho: 1,
        cor: "#a56bff",
        oculto: false,
        vida: null,
        ...posicao(operacao.x, operacao.y),
      });
      break;
    }
    case "criarToken":
      so(ctx.mestre);
      if (novo.tokens.length >= LIMITE_TOKENS) throw new ErroMapa("Tokens demais no mapa.");
      novo.tokens.push({
        id: novoIdMapa(),
        personagemId: null,
        nome: operacao.nome,
        imagem: operacao.imagem,
        cor: operacao.cor,
        tamanho: 1,
        oculto: false,
        vida: null,
        ...posicao(operacao.x, operacao.y),
      });
      break;
    case "editarToken": {
      so(ctx.mestre);
      const t = acharToken(operacao.tokenId);
      const tamanho = operacao.tamanho ?? t.tamanho;
      trocarToken({
        ...t,
        tamanho,
        oculto: operacao.oculto ?? t.oculto,
        nome: operacao.nome ?? t.nome,
        ...(tamanho !== t.tamanho ? posicao(t.x, t.y, tamanho) : {}),
      });
      break;
    }
    case "removerToken": {
      const t = acharToken(operacao.tokenId);
      so(ctx.mestre || (t.personagemId !== null && ctx.personagens.some((p) => p.id === t.personagemId && p.donoId === ctx.usuarioId)));
      novo.tokens = novo.tokens.filter((x) => x.id !== t.id);
      novo.combate = tirarDaOrdem(novo.combate, t.id);
      break;
    }
    case "iniciarCombate": {
      so(ctx.mestre);
      const validos = [...new Set(operacao.tokenIds)].filter((id) => novo.tokens.some((t) => t.id === id));
      if (validos.length === 0) throw new ErroMapa("Escolha quem entra no combate.");
      novo.combate = { ativo: true, rodada: 1, vez: 0, ordem: validos.map((tokenId) => ({ tokenId, iniciativa: null })), log: [] };
      return validar(adicionarLog(novo, { texto: "Combate começou.", detalhe: "", autorId: ctx.usuarioId, efeito: null }));
    }
    case "definirIniciativa": {
      so(ctx.mestre);
      novo.combate = {
        ...novo.combate,
        ordem: novo.combate.ordem.map((o) => (o.tokenId === operacao.tokenId ? { ...o, iniciativa: operacao.valor } : o)),
      };
      break;
    }
    case "ordenarIniciativa": {
      so(ctx.mestre);
      const atual = quemJoga(novo);
      const ordem = ordenarPorIniciativa(novo.combate.ordem);
      // Na primeira vez da rodada 1, começa pelo primeiro da ordem nova; depois, mantém quem está jogando.
      const comeco = novo.combate.rodada <= 1 && novo.combate.vez === 0;
      const vez = comeco ? 0 : Math.max(0, ordem.findIndex((o) => o.tokenId === atual));
      novo.combate = { ...novo.combate, ordem, vez };
      break;
    }
    case "passarTurno": {
      if (!novo.combate.ativo) throw new ErroMapa("Não há combate agora.");
      const atual = novo.tokens.find((t) => t.id === quemJoga(novo));
      const dono = atual?.personagemId ? ctx.personagens.find((p) => p.id === atual.personagemId)?.donoId : undefined;
      so(ctx.mestre || dono === ctx.usuarioId);
      const antes = novo.combate.rodada;
      novo.combate = proximoTurno(novo.combate);
      const proximo = novo.tokens.find((t) => t.id === quemJoga(novo));
      const texto = novo.combate.rodada > antes ? `Rodada ${novo.combate.rodada}. Vez de ${proximo?.nome ?? "?"}.` : `Vez de ${proximo?.nome ?? "?"}.`;
      return validar(adicionarLog(novo, { texto, detalhe: "", autorId: ctx.usuarioId, efeito: null }));
    }
    case "encerrarCombate":
      so(ctx.mestre);
      if (!novo.combate.ativo) break;
      novo.combate = { ...novo.combate, ativo: false };
      return validar(adicionarLog(novo, { texto: "Combate encerrado.", detalhe: "", autorId: ctx.usuarioId, efeito: null }));
    case "entrarNoCombate":
      so(ctx.mestre);
      acharToken(operacao.tokenId);
      if (!novo.combate.ativo) throw new ErroMapa("Não há combate agora.");
      if (!novo.combate.ordem.some((o) => o.tokenId === operacao.tokenId)) {
        novo.combate = { ...novo.combate, ordem: [...novo.combate.ordem, { tokenId: operacao.tokenId, iniciativa: null }] };
      }
      break;
    case "tirarDoCombate":
      so(ctx.mestre);
      novo.combate = tirarDaOrdem(novo.combate, operacao.tokenId);
      break;
    case "vidaToken": {
      so(ctx.mestre);
      const t = acharToken(operacao.tokenId);
      if (t.personagemId) throw new ErroMapa("A vida de um personagem fica na ficha dele.");
      trocarToken({ ...t, vida: operacao.maximo === null ? null : { atual: operacao.maximo, maximo: operacao.maximo } });
      break;
    }
    case "grade":
      so(ctx.mestre);
      novo.grade = operacao.grade;
      break;
    case "fundo":
      so(ctx.mestre);
      novo.fundo = operacao.fundo;
      novo.largura = operacao.largura;
      novo.altura = operacao.altura;
      // Tokens que ficaram fora do mapa novo voltam para dentro.
      novo.tokens = novo.tokens.map((t) => ({ ...t, ...limitarAoMapa(novo, t.x, t.y) }));
      break;
  }
  return validar(novo);
}

/** Valida o resultado inteiro (tamanho do fundo, imagens, limites). */
function validar(novo: Mapa): Mapa {
  const final = esquemaMapa.safeParse(novo);
  if (!final.success) throw new ErroMapa(final.error.issues[0]?.message ?? "Mapa inválido.");
  return final.data;
}

/** Usado pelo servidor depois de calcular uma rolagem: registra no log e ajusta a vida de monstro/NPC. */
export function registrarResultado(
  mapa: Mapa,
  r: { texto: string; detalhe: string; autorId: string; efeito: { tokenId: string; valor: number } | null; vidaNpc?: boolean },
): Mapa {
  let novo: Mapa = { ...mapa, versao: mapa.versao + 1 };
  if (r.efeito && r.vidaNpc) {
    novo = {
      ...novo,
      tokens: novo.tokens.map((t) => (t.id === r.efeito!.tokenId && t.vida ? { ...t, vida: mudarVidaDoToken(t.vida, r.efeito!.valor) } : t)),
    };
  }
  return validar(adicionarLog(novo, { texto: r.texto, detalhe: r.detalhe, autorId: r.autorId, efeito: r.efeito }));
}

/** O que cada um recebe: jogadores e visitantes não veem tokens escondidos. */
export function mapaParaVer(mapa: Mapa, mestre: boolean): Mapa {
  return mestre ? mapa : { ...mapa, tokens: mapa.tokens.filter((t) => !t.oculto) };
}
