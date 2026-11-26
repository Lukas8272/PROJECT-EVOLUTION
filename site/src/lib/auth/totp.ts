import "server-only";
import { Secret, TOTP } from "otpauth";
import QRCode from "qrcode";
import { NOME_SITE } from "@/lib/config";

/**
 * Verificação em duas etapas (TOTP): o mesmo padrão de 6 dígitos usado por
 * Google Authenticator, Microsoft Authenticator, Authy, 2FAS, Aegis…
 */
function totp(nomeUsuario: string, segredo: string) {
  return new TOTP({
    issuer: NOME_SITE,
    label: nomeUsuario,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: Secret.fromBase32(segredo),
  });
}

export function gerarSegredoTotp(): string {
  return new Secret({ size: 20 }).base32;
}

export async function qrCodeTotp(nomeUsuario: string, segredo: string): Promise<{ uri: string; svg: string }> {
  const uri = totp(nomeUsuario, segredo).toString();
  const svg = await QRCode.toString(uri, { type: "svg", margin: 1, color: { dark: "#0e0a1f", light: "#ffffff" } });
  return { uri, svg };
}

/** Aceita o código atual e o vizinho (±30s), para relógios um pouco fora de hora. */
export function codigoTotpConfere(segredo: string, codigo: string): boolean {
  const limpo = codigo.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(limpo)) return false;
  return totp("verificacao", segredo).validate({ token: limpo, window: 1 }) !== null;
}
