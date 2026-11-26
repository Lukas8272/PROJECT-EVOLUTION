import { z } from "zod";

/**
 * Validação dos dados de um personagem enviados pelo navegador.
 * Não conhece regras de nenhum sistema: só garante formato e tamanho.
 */

export const LIMITE_CHAVES = 600;
export const LIMITE_TEXTO = 20_000;
/** Tamanho máximo dos valores serializados (bate com o limite do banco). */
export const LIMITE_BYTES_VALORES = 200_000;

const valorBarra = z.object({
  atual: z.number().finite(),
  maximo: z.number().finite(),
});

const itemInventario = z.object({
  id: z.string().min(1).max(40),
  nome: z.string().max(80),
  quantidade: z.number().finite().min(0).max(99_999),
  peso: z.number().finite().min(0).max(1_000_000),
  categoria: z.string().max(40),
  descricao: z.string().max(2000),
});

const itemCartao = z.object({
  id: z.string().min(1).max(40),
  valores: z.record(z.string().max(40), z.union([z.string().max(2000), z.number().finite()])),
});

export const esquemaValorCampo = z.union([
  z.string().max(LIMITE_TEXTO),
  z.number().finite(),
  valorBarra,
  z.array(z.string().max(500)).max(200),
  z.array(itemInventario).max(300),
  z.array(itemCartao).max(100),
  z.null(),
]);

const chave = z.string().min(1).max(80).regex(/^[\p{L}\p{N}_.-]+$/u, "Chave inválida.");

export const esquemaValores = z
  .record(chave, esquemaValorCampo)
  .refine((v) => Object.keys(v).length <= LIMITE_CHAVES, "Ficha com campos demais.")
  .refine((v) => JSON.stringify(v).length <= LIMITE_BYTES_VALORES, "Ficha grande demais.");

const itemLayout = z.object({
  i: z.string().max(40),
  x: z.number().int().min(0).max(11),
  y: z.number().int().min(0).max(2000),
  w: z.number().int().min(1).max(12),
  h: z.number().int().min(1).max(60),
});
const listaLayout = z.array(itemLayout).max(200);
const idBloco = z.string().min(1).max(80);

export const esquemaEstiloCartao = z.object({
  cor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  brilho: z.number().min(0).max(2).optional(),
  cantos: z.boolean().optional(),
  fundo: z.boolean().optional(),
});

export const esquemaAparencia = z.object({
  formato: z.literal(1),
  limpo: z.boolean(),
  ocultos: z.array(idBloco).max(LIMITE_CHAVES),
  layouts: z
    .record(z.string().max(40), z.object({ computador: listaLayout.optional(), celular: listaLayout.optional() }))
    .refine((v) => Object.keys(v).length <= 20, "Páginas demais.")
    .optional(),
  encaixe: z.boolean().optional(),
  sobreposicao: z.boolean().optional(),
  compacto: z.boolean().optional(),
  estilos: z
    .record(idBloco, esquemaEstiloCartao)
    .refine((v) => Object.keys(v).length <= 300, "Estilos demais.")
    .optional(),
  minimizados: z.array(idBloco).max(LIMITE_CHAVES).optional(),
  banner: z
    .object({
      posicao: z.number().min(0).max(100),
      altura: z.enum(["baixo", "medio", "alto"]),
      escurecer: z.number().min(0).max(0.9),
      desfoque: z.number().min(0).max(12),
      modo: z.enum(["topo", "fundo"]),
    })
    .optional(),
});

/** Banner: vazio, link https ou imagem/GIF enviado (até ~1,5 MB). */
export const LIMITE_BANNER = 2_100_000;
export const esquemaBanner = z
  .string()
  .max(LIMITE_BANNER, "Imagem grande demais para o banner. Use um link ou um GIF menor (até 1,5 MB).")
  .refine(
    (v) => v === "" || /^https:\/\/\S+$/.test(v) || /^data:image\/(webp|png|jpeg|gif);base64,[A-Za-z0-9+/=]+$/.test(v),
    "Imagem inválida.",
  );

export const esquemaNomePersonagem = z.string().trim().min(1, "Dê um nome ao personagem.").max(80, "Nome longo demais.");

/** Retrato: vazio, link https ou imagem pequena já recortada no navegador. */
export const esquemaRetrato = z
  .string()
  .max(400_000, "Imagem grande demais.")
  .refine(
    (v) => v === "" || /^https:\/\/\S+$/.test(v) || /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v),
    "Imagem inválida.",
  );

export const esquemaMudanca = z
  .object({
    nome: esquemaNomePersonagem.optional(),
    retratoUrl: esquemaRetrato.optional(),
    bannerUrl: esquemaBanner.optional(),
    valores: esquemaValores.optional(),
    aparencia: esquemaAparencia.optional(),
  })
  .strict();

/**
 * Lê valores guardados sem descartar a ficha inteira por causa de um campo
 * estranho: fica com o que estiver no formato certo.
 */
export function valoresSeguros(bruto: unknown): Record<string, z.infer<typeof esquemaValorCampo>> {
  if (!bruto || typeof bruto !== "object" || Array.isArray(bruto)) return {};
  const saida: Record<string, z.infer<typeof esquemaValorCampo>> = {};
  for (const [k, v] of Object.entries(bruto)) {
    if (chave.safeParse(k).success) {
      const lido = esquemaValorCampo.safeParse(v);
      if (lido.success) saida[k] = lido.data;
    }
  }
  return saida;
}
