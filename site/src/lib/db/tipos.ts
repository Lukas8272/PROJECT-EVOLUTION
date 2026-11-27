import type { ItemLayout } from "@/lib/sistemas/definicao";

/** Papel global no site. "Mestre" é um papel por campanha, não global. */
export type PapelGlobal = "dono" | "membro";

export const CORES_PERFIL = ["roxo", "vermelho", "rosa", "azul", "turquesa", "verde", "amarelo", "laranja", "cinza"] as const;
export type CorPerfil = (typeof CORES_PERFIL)[number];

export const BANNERS_PERFIL = ["nebulosa", "brasa", "abismo", "floresta", "aurora", "pergaminho"] as const;
export type BannerPerfil = (typeof BANNERS_PERFIL)[number];

/** Aparência pública da conta (o que os outros jogadores veem). */
export interface PerfilUsuario {
  descricao: string;
  avatarUrl: string;
  cor: CorPerfil;
  banner: BannerPerfil;
}

export const PERFIL_PADRAO: PerfilUsuario = { descricao: "", avatarUrl: "", cor: "roxo", banner: "nebulosa" };

/** Dados públicos do usuário. Nada de segredo aqui: pode ir para a tela. */
export interface Usuario {
  id: string;
  nome: string;
  papel: PapelGlobal;
  criadoEm: string;
  perfil: PerfilUsuario;
}

/** Chave de acesso (passkey / WebAuthn) vinculada a um computador ou celular. */
export interface ChaveAcesso {
  /** ID da credencial (base64url). */
  id: string;
  /** Chave pública (base64url). */
  chavePublica: string;
  contador: number;
  transportes: string[];
  nome: string;
  criadaEm: string;
  usadaEm: string | null;
}

/**
 * Dados de segurança. **Só o servidor lê.** Nunca passar para componentes
 * de cliente nem devolver em ações.
 */
export interface SegurancaUsuario {
  email: string | null;
  /** Senha própria (scrypt). Sem ela, o usuário entra com a senha do grupo. */
  senhaHash: string | null;
  /** Segredo TOTP (base32) da verificação em duas etapas. */
  totpSegredo: string | null;
  chaves: ChaveAcesso[];
}

export const SEGURANCA_PADRAO: SegurancaUsuario = { email: null, senhaHash: null, totpSegredo: null, chaves: [] };

/**
 * Rolagem guardada para o histórico, as estatísticas e o painel da mesa.
 * Sorteada sempre no servidor (exceto quando o sistema permite digitar o dado físico).
 * - "somar"/"abaixo": teste de atributo pelas regras do sistema;
 * - "livre": dados avulsos ou fórmula ("2d6 + 3", "d20 + Forca").
 */
export interface Rolagem {
  id: string;
  usuarioId: string;
  sistemaId: string | null;
  campanhaId: string | null;
  personagemId: string | null;
  rotulo: string;
  regra: "somar" | "abaixo" | "livre";
  /** Fórmula curta: "d100 + 45", "2d6 + 3". */
  expressao: string;
  /** Como saiu: "2d6 [3, 5] + 3". */
  detalhe: string;
  /** Só o mestre da mesa vê. */
  secreta: boolean;
  /** Número digitado de um dado de verdade (o servidor não sorteou). */
  fisico: boolean;
  lados: number;
  dados: number[];
  escolhido: number;
  total: number;
  faixa: string | null;
  especiais: string[];
  sucesso: boolean | null;
  criadoEm: string;
}

export type NovaRolagem = Omit<Rolagem, "id" | "criadoEm">;

export interface Sistema {
  id: string;
  nome: string;
  descricao: string;
  /** Definição montada no construtor (ver src/lib/sistemas/definicao.ts). Validada antes de salvar. */
  definicao: Record<string, unknown>;
  versao: number;
  criadoPor: string;
  criadoEm: string;
  alteradoEm: string;
}

export interface DadosSistema {
  nome: string;
  descricao: string;
  definicao: Record<string, unknown>;
}

/**
 * Aparência que o jogador escolheu para a própria ficha. Fica separada dos
 * valores: mudar o visual nunca apaga dados do personagem.
 */
export interface AparenciaFicha {
  formato: 1;
  /** Modo limpo: sem textos de ajuda. */
  limpo: boolean;
  /** Blocos escondidos (os valores continuam guardados). */
  ocultos: string[];
  /** Disposição própria deste personagem, por página e dispositivo (substitui a do sistema). */
  layouts?: Record<string, { computador?: ItemLayout[]; celular?: ItemLayout[] }>;
  /** false = cartões livres (não sobem para tapar buracos). */
  encaixe?: boolean;
  /** Cartões podem ficar uns sobre os outros. */
  sobreposicao?: boolean;
  /** Menos espaço entre e dentro dos cartões. */
  compacto?: boolean;
  /** Visual de cada cartão (por id do bloco). */
  estilos?: Record<string, EstiloCartao>;
  /** Cartões recolhidos: só o título aparece. */
  minimizados?: string[];
  /** Ajustes do banner (a imagem fica em Personagem.bannerUrl, para não pesar cada salvamento). */
  banner?: AjustesBanner;
}

export interface AjustesBanner {
  /** Ponto vertical da imagem que aparece (0 = topo, 100 = base). */
  posicao: number;
  altura: "baixo" | "medio" | "alto";
  /** Escurecimento por cima da imagem (0 a 0.9), para o texto ficar legível. */
  escurecer: number;
  /** Desfoque em px (0 a 12). */
  desfoque: number;
  /** "topo": só atrás do cabeçalho; "fundo": atrás da ficha inteira. */
  modo: "topo" | "fundo";
}

export const BANNER_PADRAO: AjustesBanner = { posicao: 50, altura: "medio", escurecer: 0.45, desfoque: 0, modo: "topo" };

export interface EstiloCartao {
  /** Cor de destaque (#rrggbb). */
  cor?: string;
  /** Intensidade do brilho: 0 (nenhum) a 2 (forte). */
  brilho?: number;
  /** Cantos decorados. */
  cantos?: boolean;
  /** Põe um fundo de cartão em campos simples (texto, número…). */
  fundo?: boolean;
}

export const APARENCIA_PADRAO: AparenciaFicha = { formato: 1, limpo: false, ocultos: [] };

export interface Personagem {
  id: string;
  donoId: string;
  sistemaId: string;
  /** Versão do sistema quando a ficha foi salva pela última vez. */
  versaoSistema: number;
  campanhaId: string | null;
  nome: string;
  retratoUrl: string;
  /** Banner da ficha: foto ou GIF (https ou data URL). */
  bannerUrl: string;
  /** Valores da ficha, por chave de bloco/atributo. */
  valores: Record<string, unknown>;
  aparencia: AparenciaFicha;
  /** Arquivado: some da lista principal de Fichas, mas não é apagado. */
  arquivado: boolean;
  /** Categoria livre escolhida pelo dono para organizar as fichas (ex.: "Campanha de terror"). */
  categoria: string;
  criadoEm: string;
  alteradoEm: string;
}

export interface MudancaPersonagem {
  nome?: string;
  retratoUrl?: string;
  bannerUrl?: string;
  valores?: Record<string, unknown>;
  aparencia?: AparenciaFicha;
  versaoSistema?: number;
  arquivado?: boolean;
  categoria?: string;
}

/** Papel de alguém numa mesa (campanha). Visitante só vê nomes, barras, rolagens e mapa. */
export const PAPEIS_MESA = ["mestre", "jogador", "visitante"] as const;
export type PapelMesa = (typeof PAPEIS_MESA)[number];

export interface Mesa {
  id: string;
  nome: string;
  descricao: string;
  sistemaId: string;
  criadoPor: string;
  criadoEm: string;
}

export interface Participante {
  mesaId: string;
  usuarioId: string;
  papel: PapelMesa;
}

/** Operações de dados usadas pelo site. Há uma implementação local (desenvolvimento) e uma Supabase (produção). */
export interface Banco {
  buscarUsuarioPorNome(nome: string): Promise<Usuario | null>;
  buscarUsuarioPorId(id: string): Promise<Usuario | null>;
  listarUsuarios(): Promise<Usuario[]>;
  criarUsuario(nome: string, papel: PapelGlobal): Promise<Usuario>;
  removerUsuario(id: string): Promise<void>;
  atualizarPerfil(id: string, perfil: PerfilUsuario): Promise<void>;

  buscarSeguranca(id: string): Promise<SegurancaUsuario>;
  atualizarSeguranca(id: string, patch: Partial<SegurancaUsuario>): Promise<void>;
  /** Encontra o dono de uma chave de acesso pelo ID da credencial. */
  buscarPorChaveAcesso(idCredencial: string): Promise<{ usuario: Usuario; chave: ChaveAcesso } | null>;

  registrarRolagem(rolagem: NovaRolagem): Promise<Rolagem>;
  listarRolagensDoUsuario(usuarioId: string): Promise<Rolagem[]>;
  /** Últimas rolagens da mesa, da mais nova para a mais antiga. */
  listarRolagensDaMesa(mesaId: string, limite: number): Promise<Rolagem[]>;

  listarSistemas(): Promise<Sistema[]>;
  buscarSistema(id: string): Promise<Sistema | null>;
  criarSistema(dados: DadosSistema, criadoPor: string): Promise<Sistema>;
  /** Salva e incrementa a versão. */
  atualizarSistema(id: string, dados: DadosSistema): Promise<Sistema>;

  listarPersonagensDoUsuario(donoId: string): Promise<Personagem[]>;
  buscarPersonagem(id: string): Promise<Personagem | null>;
  criarPersonagem(dados: { donoId: string; sistemaId: string; versaoSistema: number; nome: string }): Promise<Personagem>;
  atualizarPersonagem(id: string, mudanca: MudancaPersonagem): Promise<Personagem>;
  removerPersonagem(id: string): Promise<void>;
  listarPersonagensDaMesa(mesaId: string): Promise<Personagem[]>;
  /** Liga (ou desliga, com null) um personagem a uma mesa. */
  definirMesaDoPersonagem(id: string, mesaId: string | null): Promise<void>;

  listarMesasDoUsuario(usuarioId: string): Promise<{ mesa: Mesa; papel: PapelMesa }[]>;
  buscarMesa(id: string): Promise<Mesa | null>;
  /** Cria a mesa e coloca quem criou como mestre. */
  criarMesa(dados: { nome: string; descricao: string; sistemaId: string; criadoPor: string }): Promise<Mesa>;
  atualizarMesa(id: string, dados: { nome: string; descricao: string }): Promise<void>;
  removerMesa(id: string): Promise<void>;
  listarParticipantes(mesaId: string): Promise<Participante[]>;
  definirParticipante(mesaId: string, usuarioId: string, papel: PapelMesa): Promise<void>;
  removerParticipante(mesaId: string, usuarioId: string): Promise<void>;

  /** Mapa guardado da mesa (JSON validado em src/lib/mesas/mapa.ts) ou null se ainda não existe. */
  buscarMapa(mesaId: string): Promise<unknown | null>;
  /**
   * Altera o mapa sem perder mudanças de outras pessoas: lê, aplica `fn` e grava só
   * se ninguém gravou no meio (senão tenta de novo). `fn` recebe o mapa atual ou null.
   */
  alterarMapa<T>(mesaId: string, fn: (atual: unknown | null) => { mapa: unknown; resultado: T }): Promise<T>;
}

/** Nomes são comparados sem diferenciar maiúsculas/minúsculas nem espaços extras. */
export function normalizarNome(nome: string): string {
  return nome.trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");
}
