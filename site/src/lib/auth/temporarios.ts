import "server-only";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";

/**
 * Cookies curtos e assinados para etapas no meio do caminho:
 * - "pre_sessao": senha conferida, falta o código da verificação em duas etapas;
 * - "desafio_chave": desafio WebAuthn de cadastro ou login de chave de acesso.
 * Nenhum dos dois dá acesso ao site sozinho.
 */
type Proposito = "pre_sessao" | "desafio_chave";

function chave() {
  const segredo = process.env.SESSION_SECRET;
  if (!segredo || segredo.length < 32) throw new Error("SESSION_SECRET precisa estar configurada.");
  return new TextEncoder().encode(segredo);
}

export async function gravarTemporario(proposito: Proposito, dados: Record<string, string>, segundos = 300) {
  const token = await new SignJWT({ ...dados, proposito })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${segundos}s`)
    .sign(chave());
  (await cookies()).set(proposito, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: segundos,
  });
}

export async function lerTemporario(proposito: Proposito): Promise<Record<string, string> | null> {
  const token = (await cookies()).get(proposito)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, chave(), { algorithms: ["HS256"] });
    if (payload.proposito !== proposito) return null;
    return Object.fromEntries(Object.entries(payload).filter(([, v]) => typeof v === "string")) as Record<string, string>;
  } catch {
    return null;
  }
}

export async function apagarTemporario(proposito: Proposito) {
  (await cookies()).delete(proposito);
}
