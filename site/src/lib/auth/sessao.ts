import "server-only";
import { cookies } from "next/headers";
import { NOME_COOKIE, type DadosSessao } from "./constantes";
import { assinarToken, lerTokenDe } from "./tokens";

const DURACAO_MS = 30 * 24 * 60 * 60 * 1000; // 30 dias

export async function lerToken(token: string | undefined): Promise<DadosSessao | null> {
  const dados = await lerTokenDe("sessao", token);
  return dados?.uid ? { uid: dados.uid } : null;
}

export async function criarSessao(uid: string) {
  const expira = new Date(Date.now() + DURACAO_MS);
  const token = await assinarToken("sessao", { uid }, expira);

  (await cookies()).set(NOME_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expira,
  });
}

export async function encerrarSessao() {
  (await cookies()).delete(NOME_COOKIE);
}
