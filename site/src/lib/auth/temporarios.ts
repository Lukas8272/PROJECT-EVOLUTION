import "server-only";
import { cookies } from "next/headers";
import { assinarToken, lerTokenDe } from "./tokens";

/**
 * Cookies curtos e assinados para etapas no meio do caminho:
 * - "pre_sessao": senha conferida, falta o código da verificação em duas etapas;
 * - "desafio_chave": desafio WebAuthn de cadastro ou login de chave de acesso.
 * Nenhum dos dois dá acesso ao site sozinho.
 */
type Proposito = "pre_sessao" | "desafio_chave";

export async function gravarTemporario(proposito: Proposito, dados: Record<string, string>, segundos = 300) {
  const token = await assinarToken(proposito, dados, `${segundos}s`);
  (await cookies()).set(proposito, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: segundos,
  });
}

export async function lerTemporario(proposito: Proposito): Promise<Record<string, string> | null> {
  return lerTokenDe(proposito, (await cookies()).get(proposito)?.value);
}

export async function apagarTemporario(proposito: Proposito) {
  (await cookies()).delete(proposito);
}
