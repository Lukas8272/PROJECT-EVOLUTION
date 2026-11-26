import "server-only";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { headers } from "next/headers";
import { NOME_SITE } from "@/lib/config";
import type { ChaveAcesso, Usuario } from "@/lib/db/tipos";
import { apagarTemporario, gravarTemporario, lerTemporario } from "./temporarios";

/**
 * Chaves de acesso (passkeys / WebAuthn): entrar com a digital, o rosto ou o
 * PIN do computador/celular, sem digitar senha. A chave privada nunca sai do
 * aparelho; o site guarda só a chave pública.
 */

/** Domínio e origem esperados. Em produção, defina SITE_URL (ex.: https://grimorio.vercel.app). */
async function origemEsperada(): Promise<{ rpID: string; origin: string }> {
  if (process.env.SITE_URL) {
    const url = new URL(process.env.SITE_URL);
    return { rpID: url.hostname, origin: url.origin };
  }
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return { rpID: host.split(":")[0], origin: `${proto}://${host}` };
}

export async function opcoesCadastroChave(usuario: Usuario, existentes: ChaveAcesso[]) {
  const { rpID } = await origemEsperada();
  const opcoes = await generateRegistrationOptions({
    rpName: NOME_SITE,
    rpID,
    userName: usuario.nome,
    userDisplayName: usuario.nome,
    userID: new TextEncoder().encode(usuario.id),
    attestationType: "none",
    excludeCredentials: existentes.map((c) => ({ id: c.id, transports: c.transportes })),
    authenticatorSelection: { residentKey: "required", userVerification: "preferred" },
  });
  await gravarTemporario("desafio_chave", { desafio: opcoes.challenge, tipo: "cadastro", uid: usuario.id });
  return opcoes;
}

export async function conferirCadastroChave(usuario: Usuario, resposta: RegistrationResponseJSON, nome: string): Promise<ChaveAcesso | null> {
  const temp = await lerTemporario("desafio_chave");
  await apagarTemporario("desafio_chave");
  if (!temp || temp.tipo !== "cadastro" || temp.uid !== usuario.id) return null;
  const { rpID, origin } = await origemEsperada();
  const verificacao = await verifyRegistrationResponse({
    response: resposta,
    expectedChallenge: temp.desafio,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: false,
  });
  if (!verificacao.verified || !verificacao.registrationInfo) return null;
  const { credential } = verificacao.registrationInfo;
  return {
    id: credential.id,
    chavePublica: Buffer.from(credential.publicKey).toString("base64url"),
    contador: credential.counter,
    transportes: credential.transports ?? [],
    nome,
    criadaEm: new Date().toISOString(),
    usadaEm: null,
  };
}

/** Login sem nome: o navegador oferece as chaves salvas para este site. */
export async function opcoesLoginChave() {
  const { rpID } = await origemEsperada();
  const opcoes = await generateAuthenticationOptions({ rpID, userVerification: "preferred" });
  await gravarTemporario("desafio_chave", { desafio: opcoes.challenge, tipo: "login" }, 120);
  return opcoes;
}

export async function conferirLoginChave(
  resposta: AuthenticationResponseJSON,
  chave: ChaveAcesso,
): Promise<{ novoContador: number } | null> {
  const temp = await lerTemporario("desafio_chave");
  await apagarTemporario("desafio_chave");
  if (!temp || temp.tipo !== "login") return null;
  const { rpID, origin } = await origemEsperada();
  const verificacao = await verifyAuthenticationResponse({
    response: resposta,
    expectedChallenge: temp.desafio,
    expectedOrigin: origin,
    expectedRPID: rpID,
    credential: {
      id: chave.id,
      publicKey: new Uint8Array(Buffer.from(chave.chavePublica, "base64url")),
      counter: chave.contador,
      transports: chave.transportes,
    },
    requireUserVerification: false,
  });
  return verificacao.verified ? { novoContador: verificacao.authenticationInfo.newCounter } : null;
}
