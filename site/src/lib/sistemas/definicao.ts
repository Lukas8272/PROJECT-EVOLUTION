import { MINIMO_BARRA } from "./barras";
import { z } from "zod";

/**
 * Definição de um sistema montado no construtor: regras de rolagem + páginas
 * com blocos (campos simples e grupos de atributos roláveis). Listas
 * repetíveis e fórmulas entram nas próximas fases (docs/construtor-de-sistemas.md).
 *
 * Este arquivo é usado no servidor (validar antes de salvar) e no navegador
 * (editor e importação), por isso não importa nada de servidor.
 */

export const TIPOS_BLOCO = [
  "atributos",
  "pericias",
  "titulo",
  "texto",
  "texto_longo",
  "numero",
  "escolha",
  "barra",
  "recurso",
  "lista",
  "inventario",
  "imagem",
  "rolagem",
  "acao",
  "calculado",
  "cartoes",
] as const;
export type TipoBloco = (typeof TIPOS_BLOCO)[number];

export const INFO_TIPOS: Record<TipoBloco, { nome: string; descricao: string }> = {
  atributos: { nome: "Grupo de atributos", descricao: "Atributos roláveis: Força, Destreza…" },
  titulo: { nome: "Título de seção", descricao: "Separa a página em partes" },
  texto: { nome: "Texto curto", descricao: "Nome, raça, vulgo…" },
  texto_longo: { nome: "Texto longo", descricao: "Descrições, personalidade, anotações" },
  numero: { nome: "Número", descricao: "Idade, nível, XP…" },
  escolha: { nome: "Escolha", descricao: "Lista fechada: classe, aspecto…" },
  barra: { nome: "Barra", descricao: "Recurso com atual e máximo: vida, mana…" },
  imagem: { nome: "Imagem", descricao: "Retrato, símbolo, item" },
  pericias: { nome: "Perícias", descricao: "Lista com busca, ordem e categorias; cada uma rola" },
  recurso: { nome: "Indicador de recurso", descricao: "Marcadores: munição, cargas, pontos de sorte…" },
  lista: { nome: "Lista", descricao: "Itens soltos: idiomas, traços, anotações curtas" },
  inventario: { nome: "Inventário", descricao: "Itens com quantidade, peso, categoria e descrição" },
  rolagem: { nome: "Botão de rolagem", descricao: "Rola uma fórmula: 2d6 + forca, 1d20…" },
  acao: { nome: "Botão de ação", descricao: "Muda outro campo: gastar 1 de mana, descansar…" },
  calculado: { nome: "Campo calculado", descricao: "Valor por fórmula que se atualiza sozinho: defesa, carga…" },
  cartoes: { nome: "Cartões (habilidades, armas…)", descricao: "Lista de cartões com os campos que você definir; podem virar ações no combate" },
};

export const TIPOS_CAMPO_CARTAO = ["texto", "texto_longo", "numero", "escolha", "formula"] as const;
export type TipoCampoCartao = (typeof TIPOS_CAMPO_CARTAO)[number];
export const NOMES_CAMPO_CARTAO: Record<TipoCampoCartao, string> = {
  texto: "Texto curto",
  texto_longo: "Descrição",
  numero: "Número",
  escolha: "Escolha",
  formula: "Fórmula de dados",
};

export const CORES_BARRA = ["roxo", "verde", "azul", "vermelho", "amarelo", "rosa"] as const;
export type CorBarra = (typeof CORES_BARRA)[number];

const texto = (max: number) => z.string().trim().max(max);
const id = z.string().regex(/^[a-z0-9-]{4,40}$/, "id inválido");
/** Nome do campo usado em fórmulas: letras sem acento, números e _ (ex.: vitalidade, soul_essence). */
const chave = z.string().regex(/^[a-z_][a-z0-9_]{0,39}$/, "use letras sem acento, números e _");

const base = {
  id,
  chave,
  rotulo: texto(60).min(1, "Todo campo precisa de um nome."),
  ajuda: texto(200).default(""),
  largura: z.enum(["inteira", "metade"]).default("inteira"),
  soMestre: z.boolean().default(false),
  noCard: z.boolean().default(false),
};

export const esquemaItemAtributo = z.object({
  id,
  chave,
  rotulo: texto(40).min(1, "Todo atributo precisa de um nome."),
  /** Usado pelas perícias para filtrar (ex.: Físicas, Sociais). */
  categoria: texto(40).default(""),
});
export type ItemAtributo = z.infer<typeof esquemaItemAtributo>;

/** Um campo de cada cartão (ex.: Nome, Custo, Dano). */
export const esquemaCampoCartao = z.object({
  id,
  chave,
  rotulo: texto(40).min(1, "Todo campo do cartão precisa de um nome."),
  tipo: z.enum(TIPOS_CAMPO_CARTAO),
  opcoes: z.array(texto(40).min(1)).max(30).default([]),
});
export type CampoCartao = z.infer<typeof esquemaCampoCartao>;

export const esquemaBloco = z.discriminatedUnion("tipo", [
  z.object({
    ...base,
    tipo: z.literal("atributos"),
    itens: z.array(esquemaItemAtributo).min(1, "O grupo precisa de pelo menos um atributo.").max(40),
    min: z.number().nullable().default(0),
    max: z.number().nullable().default(null),
    padrao: z.number().default(0),
    /** Clicar no atributo abre a rolagem. */
    rolavel: z.boolean().default(true),
    /** Mostra Base + Bônus = Total (o total é o que vale nas rolagens e fórmulas). */
    bonus: z.boolean().default(false),
    /** Só o mestre muda o bônus (ex.: classe e emblemas). */
    bonusSoMestre: z.boolean().default(true),
  }),
  z.object({
    ...base,
    tipo: z.literal("pericias"),
    itens: z.array(esquemaItemAtributo).min(1, "A lista precisa de pelo menos uma perícia.").max(120),
    min: z.number().nullable().default(0),
    max: z.number().nullable().default(null),
    padrao: z.number().default(0),
    rolavel: z.boolean().default(true),
    bonus: z.boolean().default(false),
    bonusSoMestre: z.boolean().default(true),
  }),
  z.object({
    ...base,
    tipo: z.literal("recurso"),
    maximo: z.number().int().min(1).max(30).default(5),
    cor: z.enum(CORES_BARRA).default("azul"),
  }),
  z.object({ ...base, tipo: z.literal("lista") }),
  z.object({
    ...base,
    tipo: z.literal("inventario"),
    categorias: z.array(texto(40).min(1)).max(20).default([]),
    mostrarPeso: z.boolean().default(true),
  }),
  z.object({
    ...base,
    tipo: z.literal("rolagem"),
    /** Expressão de dados (ver src/lib/dados/expressao.ts). Os nomes são as chaves dos campos. */
    formula: texto(200).min(1, "O botão de rolagem precisa de uma fórmula.").default("1d20"),
  }),
  z.object({
    ...base,
    tipo: z.literal("acao"),
    /** Chave do campo que a ação muda (número, barra ou recurso). */
    alvo: z.string().max(40).default(""),
    operacao: z.enum(["somar", "encher"]).default("somar"),
    quantidade: z.number().min(-100_000).max(100_000).default(-1),
  }),
  z.object({
    ...base,
    tipo: z.literal("calculado"),
    /** Fórmula sem dados, com os nomes dos campos (ex.: "10 + agilidade + armadura"). */
    formula: texto(200).min(1, "O campo calculado precisa de uma fórmula.").default("0"),
    /** Casas decimais do resultado. */
    casas: z.number().int().min(0).max(2).default(0),
  }),
  z.object({
    ...base,
    tipo: z.literal("cartoes"),
    campos: z
      .array(esquemaCampoCartao)
      .min(1, "O cartão precisa de pelo menos um campo.")
      .max(12)
      .superRefine((campos, ctx) => {
        const vistas = new Set<string>();
        for (const c of campos) {
          if (vistas.has(c.chave)) ctx.addIssue({ code: "custom", message: `Dois campos do cartão com o mesmo nome (${c.chave}).` });
          vistas.add(c.chave);
        }
      }),
    /** Cartões com fórmula aparecem como ações no combate do mapa. */
    noCombate: z.boolean().default(true),
  }),
  z.object({ ...base, tipo: z.literal("titulo") }),
  z.object({ ...base, tipo: z.literal("texto") }),
  z.object({ ...base, tipo: z.literal("texto_longo") }),
  z.object({
    ...base,
    tipo: z.literal("numero"),
    min: z.number().nullable().default(null),
    max: z.number().nullable().default(null),
  }),
  z.object({
    ...base,
    tipo: z.literal("escolha"),
    opcoes: z.array(texto(60).min(1)).max(50).default([]),
  }),
  z.object({
    ...base,
    tipo: z.literal("barra"),
    maximo: z.number().min(1).max(100_000).default(100),
    cor: z.enum(CORES_BARRA).default("roxo"),
    /** Mostrar como porcentagem (Metrish: Vitalidade 0%). */
    porcentagem: z.boolean().default(false),
    /** Avisa o mestre no Escudo quando a barra fica abaixo desta porcentagem (0 = nunca). */
    alerta: z.number().min(0).max(100).default(25),
    /** Máximo calculado por fórmula (ex.: "10 + vigor * 2"). Vazio = o jogador digita. */
    formulaMaximo: texto(200).default(""),
  }),
  z.object({ ...base, tipo: z.literal("imagem") }),
]);

export type Bloco = z.infer<typeof esquemaBloco>;
export type BlocoDe<T extends TipoBloco> = Extract<Bloco, { tipo: T }>;

// ---------- layout em grade ----------

/** Colunas da grade em cada dispositivo. */
export const COLUNAS = { computador: 12, celular: 4 } as const;
export type Dispositivo = keyof typeof COLUNAS;
export const DISPOSITIVOS = Object.keys(COLUNAS) as Dispositivo[];

const esquemaItemLayout = z.object({
  i: id,
  x: z.number().int().min(0).max(11),
  y: z.number().int().min(0).max(2000),
  w: z.number().int().min(1).max(12),
  h: z.number().int().min(1).max(60),
});
export type ItemLayout = z.infer<typeof esquemaItemLayout>;

/**
 * Layout personalizado de uma página. Ausente = automático (segue a ordem da
 * lista e a "meia largura"). Cada dispositivo é independente.
 */
export const esquemaLayoutPagina = z.object({
  computador: z.array(esquemaItemLayout).max(200).optional(),
  celular: z.array(esquemaItemLayout).max(200).optional(),
  /** false = blocos livres (sem encaixar para cima, podem deixar espaços). Padrão: encaixe ligado. */
  encaixe: z.boolean().optional(),
});
export type LayoutPagina = z.infer<typeof esquemaLayoutPagina>;

export const esquemaPagina = z
  .object({
    id,
    titulo: texto(40).min(1, "Toda página precisa de um título."),
    blocos: z.array(esquemaBloco).max(200),
    layout: esquemaLayoutPagina.optional(),
  })
  .superRefine((pagina, ctx) => {
    for (const dispositivo of DISPOSITIVOS) {
      for (const item of pagina.layout?.[dispositivo] ?? []) {
        if (item.x + item.w > COLUNAS[dispositivo]) {
          ctx.addIssue({ code: "custom", message: `Um campo da página "${pagina.titulo}" passa da borda da grade.` });
          return;
        }
      }
    }
  });
export type Pagina = z.infer<typeof esquemaPagina>;

// ---------- regras de rolagem ----------

const esquemaFaixa = z
  .object({ min: z.number().int(), max: z.number().int(), rotulo: texto(40).min(1, "Toda faixa precisa de um nome.") })
  .refine((f) => f.min <= f.max, "Numa faixa, o início não pode ser maior que o fim.");

const esquemaEspecial = z.object({
  valor: z.number().int(),
  rotulo: texto(60).min(1, "Todo valor especial precisa de uma descrição."),
  /** true: compara com o número que saiu no dado; false: com o total. */
  natural: z.boolean().default(true),
});

/**
 * Como os testes de atributo funcionam neste sistema.
 * - "somar": total = dado + atributo + modificador; quanto maior, melhor (Metrish, ICON, D&D).
 * - "abaixo": sucesso se o dado sair menor ou igual ao atributo (Call of Cthulhu); vantagem fica com o menor.
 */
export const esquemaRegras = z.object({
  dado: z.number().int().min(2, "O dado precisa de pelo menos 2 lados.").max(1000).default(20),
  modo: z.enum(["somar", "abaixo"]).default("somar"),
  vantagem: z.boolean().default(true),
  dadoFisico: z.boolean().default(true),
  faixasLeem: z.enum(["dado", "total"]).default("total"),
  faixas: z.array(esquemaFaixa).max(30).default([]),
  especiais: z.array(esquemaEspecial).max(30).default([]),
  /** Fórmula da iniciativa no combate (ex.: "1d20 + agilidade"). Vazio = o mestre digita. */
  iniciativa: texto(200).default(""),
  cadencia: z
    .object({
      ativo: z.boolean().default(false),
      limite: z.number().default(50),
      passo: z.number().default(5),
    })
    .prefault({}),
});
export type Regras = z.infer<typeof esquemaRegras>;
export type Faixa = Regras["faixas"][number];
export type ValorEspecialRegra = Regras["especiais"][number];

export const esquemaDefinicao = z
  .object({
    formato: z.literal(1).default(1),
    regras: esquemaRegras.prefault({}),
    paginas: z.array(esquemaPagina).min(1, "O sistema precisa de pelo menos uma página.").max(20),
  })
  .superRefine((def, ctx) => {
    const vistas = new Map<string, string>();
    const registrar = (chaveCampo: string, rotulo: string) => {
      if (chaveCampo.endsWith("__bonus")) {
        ctx.addIssue({ code: "custom", message: `"${rotulo}": nomes terminados em __bonus são reservados.` });
      }
      const outro = vistas.get(chaveCampo);
      if (outro) {
        ctx.addIssue({
          code: "custom",
          message: `"${rotulo}" e "${outro}" têm o mesmo nome de campo (${chaveCampo}). Mude um deles.`,
        });
      }
      vistas.set(chaveCampo, rotulo);
    };
    for (const pagina of def.paginas) {
      for (const bloco of pagina.blocos) {
        if (bloco.tipo === "titulo") continue;
        registrar(bloco.chave, bloco.rotulo);
        if (bloco.tipo === "atributos" || bloco.tipo === "pericias") {
          for (const item of bloco.itens) registrar(item.chave, item.rotulo);
        }
      }
    }
  });
export type Definicao = z.infer<typeof esquemaDefinicao>;

/** Arquivo de exportação/importação de sistema. */
export const esquemaArquivoSistema = z.object({
  tipo: z.literal("sistema-rpg"),
  nome: texto(80).min(1),
  descricao: texto(300).default(""),
  definicao: esquemaDefinicao,
});
export type ArquivoSistema = z.infer<typeof esquemaArquivoSistema>;

// ---------- utilitários ----------

export function novoId(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 10);
}

/** "Soul Essence" → "soul_essence"; "Força" → "forca". */
export function gerarChave(rotulo: string): string {
  const limpa = rotulo
    .normalize("NFKD") // NFKD também desmonta "ª", "º", "²"
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
  if (!limpa) return "campo";
  return /^[0-9]/.test(limpa) ? `_${limpa}`.slice(0, 40) : limpa;
}

/** Garante que a chave não repita outra do sistema, acrescentando _2, _3… */
export function chaveUnica(desejada: string, existentes: Iterable<string>): string {
  const usadas = new Set(existentes);
  if (!usadas.has(desejada)) return desejada;
  for (let n = 2; ; n++) {
    const sufixo = `_${n}`;
    const candidata = desejada.slice(0, 40 - sufixo.length) + sufixo;
    if (!usadas.has(candidata)) return candidata;
  }
}

/** Todas as chaves de campo do sistema (blocos e atributos). `excetoId` ignora um bloco ou um atributo. */
export function todasAsChaves(def: Definicao, excetoId?: string): string[] {
  const chaves: string[] = [];
  for (const pagina of def.paginas) {
    for (const bloco of pagina.blocos) {
      if (bloco.tipo === "titulo") continue;
      if (bloco.id !== excetoId) chaves.push(bloco.chave);
      if (bloco.tipo === "atributos" || bloco.tipo === "pericias") {
        for (const item of bloco.itens) if (item.id !== excetoId) chaves.push(item.chave);
      }
    }
  }
  return chaves;
}

export function novoAtributo(rotulo: string, chavesExistentes: Iterable<string>): ItemAtributo {
  return { id: novoId(), rotulo, chave: chaveUnica(gerarChave(rotulo), chavesExistentes), categoria: "" };
}

export function novoBloco(tipo: TipoBloco, chavesExistentes: Iterable<string>): Bloco {
  const rotulo = tipo === "titulo" ? "Nova seção" : INFO_TIPOS[tipo].nome;
  const comum = {
    id: novoId(),
    chave: chaveUnica(gerarChave(rotulo), chavesExistentes),
    rotulo,
    ajuda: "",
    largura: tipo === "texto" || tipo === "numero" || tipo === "escolha" ? ("metade" as const) : ("inteira" as const),
    soMestre: false,
    noCard: false,
  };
  switch (tipo) {
    case "atributos": {
      const usadas = [...chavesExistentes, comum.chave];
      const itens: ItemAtributo[] = [];
      for (const nome of ["Força", "Agilidade", "Intelecto", "Carisma"]) {
        const item = novoAtributo(nome, usadas);
        usadas.push(item.chave);
        itens.push(item);
      }
      return { ...comum, rotulo: "Atributos", tipo, itens, min: 0, max: null, padrao: 0, rolavel: true, bonus: false, bonusSoMestre: true };
    }
    case "pericias": {
      const usadas = [...chavesExistentes, comum.chave];
      const itens: ItemAtributo[] = [];
      for (const nome of ["Perícia 1", "Perícia 2", "Perícia 3"]) {
        const item = novoAtributo(nome, usadas);
        usadas.push(item.chave);
        itens.push(item);
      }
      return { ...comum, tipo, itens, min: 0, max: null, padrao: 0, rolavel: true, bonus: false, bonusSoMestre: true };
    }
    case "recurso":
      return { ...comum, tipo, maximo: 5, cor: "azul" };
    case "inventario":
      return { ...comum, tipo, categorias: [], mostrarPeso: true };
    case "rolagem":
      return { ...comum, tipo, formula: "1d20" };
    case "acao":
      return { ...comum, tipo, alvo: "", operacao: "somar", quantidade: -1 };
    case "calculado":
      return { ...comum, largura: "metade", tipo, formula: "0", casas: 0 };
    case "cartoes": {
      const campo = (rotulo: string, tipo: TipoCampoCartao, opcoes: string[] = []): CampoCartao => ({
        id: novoId(),
        chave: gerarChave(rotulo),
        rotulo,
        tipo,
        opcoes,
      });
      return {
        ...comum,
        rotulo: "Habilidades",
        chave: chaveUnica("habilidades", chavesExistentes),
        tipo,
        noCombate: true,
        campos: [
          campo("Nome", "texto"),
          campo("Categoria", "escolha", ["Ataque", "Suporte", "Passiva"]),
          campo("Custo", "texto"),
          campo("Recarga", "texto"),
          campo("Efeito", "formula"),
          campo("Descrição", "texto_longo"),
        ],
      };
    }
    case "numero":
      return { ...comum, tipo, min: null, max: null };
    case "escolha":
      return { ...comum, tipo, opcoes: ["Opção 1", "Opção 2"] };
    case "barra":
      return { ...comum, tipo, maximo: 100, cor: "roxo", porcentagem: false, alerta: 25, formulaMaximo: "" };
    default:
      return { ...comum, tipo };
  }
}

export function novaPagina(titulo = "Nova página"): Pagina {
  return { id: novoId(), titulo, blocos: [] };
}

export function regrasPadrao(): Regras {
  return esquemaRegras.parse({});
}

export function definicaoInicial(): Definicao {
  return { formato: 1, regras: regrasPadrao(), paginas: [novaPagina("Personagem")] };
}

/** Primeira mensagem de erro legível de uma validação zod. */
export function primeiroErro(erro: z.ZodError): string {
  const issue = erro.issues[0];
  if (!issue) return "Dados inválidos.";
  return issue.message;
}

// ---------- valores da ficha ----------

export type ValorBarra = { atual: number; maximo: number };
/** Um cartão guardado na ficha: id + o valor de cada campo (pela chave do campo). */
export interface ItemCartao {
  id: string;
  valores: Record<string, string | number>;
}

export interface ItemInventario {
  id: string;
  nome: string;
  quantidade: number;
  peso: number;
  categoria: string;
  descricao: string;
}
export type ValorCampo = string | number | ValorBarra | string[] | ItemInventario[] | ItemCartao[] | null;
export type ValoresFicha = Record<string, ValorCampo>;

/** Valor inicial de um bloco. Atributos guardam um número por atributo (na chave do atributo), não no bloco. */
export function valorPadrao(bloco: Bloco): ValorCampo {
  switch (bloco.tipo) {
    case "barra":
      return { atual: bloco.maximo, maximo: bloco.maximo };
    case "numero":
      return bloco.min ?? 0;
    case "atributos":
    case "pericias":
      return bloco.padrao;
    case "recurso":
      return bloco.maximo;
    case "lista":
    case "inventario":
    case "cartoes":
      return [];
    case "titulo":
    case "rolagem":
    case "acao":
    case "calculado":
      return null;
    default:
      return "";
  }
}

export type BlocoAlvo = BlocoDe<"numero" | "barra" | "recurso">;

/** Blocos que um botão de ação pode mudar. */
export function alvosDeAcao(def: Definicao): BlocoAlvo[] {
  return def.paginas.flatMap((p) =>
    p.blocos.filter((b): b is BlocoAlvo => b.tipo === "numero" || b.tipo === "barra" || b.tipo === "recurso"),
  );
}

/**
 * Novo valor do alvo depois de um botão de ação. Barra não passa do máximo e pode ficar negativa;
 * recurso fica entre 0 e o máximo;
 * número respeita o mínimo e o máximo do campo.
 */
export function aplicarAcao(
  acao: Pick<BlocoDe<"acao">, "operacao" | "quantidade">,
  alvo: BlocoAlvo,
  atual: ValorCampo | undefined,
): ValorCampo {
  const limitar = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
  switch (alvo.tipo) {
    case "barra": {
      const v = atual && typeof atual === "object" && !Array.isArray(atual) ? atual : { atual: alvo.maximo, maximo: alvo.maximo };
      const maximo = v.maximo > 0 ? v.maximo : alvo.maximo;
      return { atual: acao.operacao === "encher" ? maximo : limitar(v.atual + acao.quantidade, MINIMO_BARRA, maximo), maximo };
    }
    case "recurso": {
      const v = typeof atual === "number" ? atual : alvo.maximo;
      return acao.operacao === "encher" ? alvo.maximo : limitar(v + acao.quantidade, 0, alvo.maximo);
    }
    case "numero": {
      const min = alvo.min ?? -Infinity;
      const max = alvo.max ?? Infinity;
      if (acao.operacao === "encher") return Number.isFinite(max) ? max : typeof atual === "number" ? atual : 0;
      const v = typeof atual === "number" ? atual : (alvo.min ?? 0);
      return limitar(v + acao.quantidade, min, max);
    }
  }
}
