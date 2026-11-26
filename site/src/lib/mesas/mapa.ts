import { z } from "zod";

/**
 * Mapa da mesa (VTT simples): imagem de fundo, grade, tokens e desenhos.
 * Coordenadas em pixels do mapa (não da tela). Usado no servidor e no navegador.
 */

export const CORES_MAPA = ["#ffffff", "#ef4444", "#f59e0b", "#22c55e", "#38bdf8", "#a56bff", "#e52baa", "#111116"] as const;

export const LIMITE_DESENHOS = 400;
export const LIMITE_TOKENS = 60;
export const LIMITE_FUNDO = 3_000_000;

const cor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida.");
const idCurto = z.string().regex(/^[a-zA-Z0-9-]{4,40}$/);
const coordenada = z.number().finite().min(-20_000).max(20_000);

export const esquemaToken = z.object({
  id: idCurto,
  /** Personagem da mesa (retrato e barras vêm dele). Sem personagem = token do mestre (monstro, NPC). */
  personagemId: z.string().max(60).nullable(),
  nome: z.string().trim().min(1).max(60),
  /** Imagem própria do token (tokens sem personagem): https ou data URL pequena. */
  imagem: z
    .string()
    .max(400_000)
    .refine((v) => v === "" || /^https:\/\/\S+$/.test(v) || /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v), "Imagem inválida.")
    .default(""),
  x: coordenada,
  y: coordenada,
  /** Tamanho em quadrados da grade. */
  tamanho: z.number().min(0.5).max(6).default(1),
  cor: cor.default("#a56bff"),
  /** Escondido dos jogadores (só o mestre vê). */
  oculto: z.boolean().default(false),
  /** Vida de tokens sem personagem (monstros, NPCs). Personagens usam a barra da ficha. */
  vida: z.object({ atual: z.number().finite(), maximo: z.number().finite().min(1).max(1_000_000) }).nullable().default(null),
});
export type Token = z.infer<typeof esquemaToken>;

export const LIMITE_LOG = 120;

export const esquemaEntradaLog = z.object({
  id: idCurto,
  rodada: z.number().int().min(0),
  texto: z.string().max(400),
  /** Detalhe dos dados, ex.: "2d6 [4, 5] + 3". */
  detalhe: z.string().max(400).default(""),
  autorId: z.string().max(60),
  em: z.string().max(40),
  /** Mudança de vida causada (para o número flutuante no mapa). */
  efeito: z.object({ tokenId: z.string().max(40), valor: z.number().finite() }).nullable().default(null),
});
export type EntradaLog = z.infer<typeof esquemaEntradaLog>;

export const esquemaCombate = z.object({
  ativo: z.boolean(),
  rodada: z.number().int().min(0),
  /** Posição na ordem de quem está jogando agora. */
  vez: z.number().int().min(0),
  ordem: z.array(z.object({ tokenId: z.string().max(40), iniciativa: z.number().finite().nullable() })).max(60),
  log: z.array(esquemaEntradaLog).max(LIMITE_LOG),
});
export type Combate = z.infer<typeof esquemaCombate>;

export const COMBATE_VAZIO: Combate = { ativo: false, rodada: 0, vez: 0, ordem: [], log: [] };

export const TIPOS_DESENHO = ["livre", "linha", "seta", "retangulo", "circulo"] as const;
export type TipoDesenho = (typeof TIPOS_DESENHO)[number];

export const esquemaDesenho = z
  .object({
    id: idCurto,
    tipo: z.enum(TIPOS_DESENHO),
    /** x1,y1,x2,y2… ; formas usam só o primeiro e o último ponto. */
    pontos: z.array(coordenada).min(4).max(2000),
    cor,
    espessura: z.number().min(1).max(40),
    autorId: z.string().max(60),
  })
  .refine((d) => d.pontos.length % 2 === 0, "Pontos incompletos.");
export type Desenho = z.infer<typeof esquemaDesenho>;

export const esquemaGrade = z.object({
  ativa: z.boolean(),
  tamanho: z.number().int().min(16).max(256),
  cor: cor,
  opacidade: z.number().min(0).max(1),
});
export type Grade = z.infer<typeof esquemaGrade>;

export const esquemaMapa = z.object({
  formato: z.literal(1),
  versao: z.number().int().min(0),
  fundo: z
    .string()
    .max(LIMITE_FUNDO, "Imagem de fundo grande demais.")
    .refine((v) => v === "" || /^https:\/\/\S+$/.test(v) || /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v), "Imagem inválida."),
  largura: z.number().int().min(200).max(8000),
  altura: z.number().int().min(200).max(8000),
  grade: esquemaGrade,
  tokens: z.array(esquemaToken).max(LIMITE_TOKENS),
  desenhos: z.array(esquemaDesenho).max(LIMITE_DESENHOS),
  combate: esquemaCombate.default(COMBATE_VAZIO),
});
export type Mapa = z.infer<typeof esquemaMapa>;

export function mapaInicial(): Mapa {
  return {
    formato: 1,
    versao: 0,
    fundo: "",
    largura: 1600,
    altura: 1000,
    grade: { ativa: true, tamanho: 64, cor: "#ffffff", opacidade: 0.12 },
    tokens: [],
    desenhos: [],
    combate: COMBATE_VAZIO,
  };
}

/** Lê um mapa guardado; se estiver estragado, começa um novo em vez de quebrar a página. */
export function lerMapa(bruto: unknown): Mapa {
  const lido = esquemaMapa.safeParse(bruto);
  return lido.success ? lido.data : mapaInicial();
}

/** Centro do quadrado mais próximo (para o token "encaixar" na grade). */
export function encaixar(valor: number, grade: Grade, tamanhoToken = 1): number {
  if (!grade.ativa) return Math.round(valor);
  const passo = grade.tamanho;
  // Tokens de tamanho par ficam na interseção; ímpares, no centro do quadrado.
  const deslocamento = tamanhoToken % 2 === 1 ? passo / 2 : 0;
  return Math.round((valor - deslocamento) / passo) * passo + deslocamento;
}

/** Mantém o ponto dentro do mapa. */
export function limitarAoMapa(mapa: Pick<Mapa, "largura" | "altura">, x: number, y: number) {
  return { x: Math.min(mapa.largura, Math.max(0, x)), y: Math.min(mapa.altura, Math.max(0, y)) };
}

export function novoIdMapa(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 12);
}
