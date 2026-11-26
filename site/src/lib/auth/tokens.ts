import "server-only";
import { createHmac } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";

/**
 * Tokens assinados com uma finalidade só. Cada finalidade tem a própria chave
 * (derivada de SESSION_SECRET) e a própria audiência, então um token de uma
 * etapa nunca vale em outra — por exemplo, o cookie "pre_sessao" (senha certa,
 * falta o código do 2FA) não pode ser usado como cookie de sessão.
 */
export type Finalidade = "sessao" | "pre_sessao" | "desafio_chave";

function chave(finalidade: Finalidade): Uint8Array {
  const segredo = process.env.SESSION_SECRET;
  if (!segredo || segredo.length < 32) {
    throw new Error("SESSION_SECRET precisa estar configurada com pelo menos 32 caracteres.");
  }
  return new Uint8Array(createHmac("sha256", segredo).update(`project-evolution:${finalidade}`).digest());
}

export async function assinarToken(finalidade: Finalidade, dados: Record<string, string>, expira: Date | string): Promise<string> {
  return new SignJWT(dados)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setAudience(finalidade)
    .setIssuedAt()
    .setExpirationTime(expira)
    .sign(chave(finalidade));
}

/** Devolve os campos de texto do token, ou null se ele for inválido, vencido ou de outra finalidade. */
export async function lerTokenDe(finalidade: Finalidade, token: string | undefined): Promise<Record<string, string> | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, chave(finalidade), { algorithms: ["HS256"], audience: finalidade });
    return Object.fromEntries(Object.entries(payload).filter(([, v]) => typeof v === "string")) as Record<string, string>;
  } catch {
    return null;
  }
}
