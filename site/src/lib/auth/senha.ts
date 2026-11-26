import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { banco } from "@/lib/db";

const scryptAsync = promisify(scrypt) as (senha: string, sal: Buffer, tamanho: number, opcoes: object) => Promise<Buffer>;

/** Compara com a senha do grupo (variável SENHA_GRUPO) em tempo constante. */
export function senhaDoGrupoConfere(tentativa: string): boolean {
  const senha = process.env.SENHA_GRUPO;
  if (!senha) throw new Error("SENHA_GRUPO precisa estar configurada.");
  // Na internet, uma senha curta (como 1234) deixa qualquer um entrar adivinhando um nome cadastrado.
  if (process.env.NODE_ENV === "production" && senha.length < 10) {
    throw new Error("Em produção, SENHA_GRUPO precisa ter pelo menos 10 caracteres.");
  }
  const a = createHash("sha256").update(tentativa).digest();
  const b = createHash("sha256").update(senha).digest();
  return timingSafeEqual(a, b);
}

// ---------- senha própria (scrypt) ----------

const PARAMS = { N: 16384, r: 8, p: 1 };
const TAMANHO = 64;

/** Formato guardado: scrypt$N$r$p$sal$hash (sal e hash em base64url). */
export async function gerarHashSenha(senha: string): Promise<string> {
  const sal = randomBytes(16);
  const hash = await scryptAsync(senha.normalize("NFKC"), sal, TAMANHO, { ...PARAMS, maxmem: 64 * 1024 * 1024 });
  return ["scrypt", PARAMS.N, PARAMS.r, PARAMS.p, sal.toString("base64url"), hash.toString("base64url")].join("$");
}

export async function conferirHashSenha(senha: string, guardado: string): Promise<boolean> {
  const [alg, N, r, p, salB64, hashB64] = guardado.split("$");
  if (alg !== "scrypt" || !salB64 || !hashB64) return false;
  const esperado = Buffer.from(hashB64, "base64url");
  const calculado = await scryptAsync(senha.normalize("NFKC"), Buffer.from(salB64, "base64url"), esperado.length, {
    N: Number(N),
    r: Number(r),
    p: Number(p),
    maxmem: 64 * 1024 * 1024,
  });
  return calculado.length === esperado.length && timingSafeEqual(calculado, esperado);
}

/**
 * A senha que vale para o usuário: a própria, se ele cadastrou uma; senão, a do grupo.
 * (Quem cria senha própria deixa de entrar com a senha do grupo.)
 */
export async function senhaDoUsuarioConfere(usuarioId: string, tentativa: string): Promise<boolean> {
  const { senhaHash } = await banco().buscarSeguranca(usuarioId);
  return senhaHash ? conferirHashSenha(tentativa, senhaHash) : senhaDoGrupoConfere(tentativa);
}

/** Regras mínimas para senha própria. Devolve a mensagem de erro ou null. */
export function problemaNaSenha(senha: string): string | null {
  if (senha.length < 8) return "Use pelo menos 8 caracteres.";
  if (senha.length > 128) return "Use no máximo 128 caracteres.";
  if (senha === process.env.SENHA_GRUPO) return "A senha própria precisa ser diferente da senha do grupo.";
  return null;
}

// ---------- limite de tentativas ----------

/**
 * Limite simples de tentativas erradas, em memória: 8 erros por minuto por
 * chave (IP, ou IP + etapa). Em hospedagem serverless cada instância tem o
 * próprio contador; para um grupo pequeno é suficiente para barrar chutes.
 */
const JANELA_MS = 60_000;
const MAX_ERROS = 8;
const erros = new Map<string, number[]>();

export function bloqueadoPorTentativas(chave: string): boolean {
  const agora = Date.now();
  const recentes = (erros.get(chave) ?? []).filter((t) => agora - t < JANELA_MS);
  erros.set(chave, recentes);
  return recentes.length >= MAX_ERROS;
}

export function registrarErro(chave: string) {
  const lista = erros.get(chave) ?? [];
  lista.push(Date.now());
  erros.set(chave, lista);
}
