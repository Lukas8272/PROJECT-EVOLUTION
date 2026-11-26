import { Secret, TOTP } from "otpauth";
import { describe, expect, it } from "vitest";
import { conferirHashSenha, gerarHashSenha, problemaNaSenha } from "./senha";
import { codigoTotpConfere, gerarSegredoTotp } from "./totp";

describe("senha própria", () => {
  it("gera hash com sal e confere só a senha certa", async () => {
    const a = await gerarHashSenha("dragao-vermelho-42");
    const b = await gerarHashSenha("dragao-vermelho-42");
    expect(a).toMatch(/^scrypt\$16384\$8\$1\$/);
    expect(a).not.toBe(b); // sal diferente a cada vez
    expect(a).not.toContain("dragao");
    expect(await conferirHashSenha("dragao-vermelho-42", a)).toBe(true);
    expect(await conferirHashSenha("dragao-vermelho-43", a)).toBe(false);
    expect(await conferirHashSenha("qualquer", "lixo")).toBe(false);
  });

  it("regras mínimas", () => {
    process.env.SENHA_GRUPO = "1234";
    expect(problemaNaSenha("curta")).toMatch(/8 caracteres/);
    expect(problemaNaSenha("x".repeat(129))).toMatch(/128/);
    expect(problemaNaSenha("uma senha boa")).toBeNull();
  });
});

describe("verificação em duas etapas", () => {
  it("aceita o código atual e recusa códigos errados", () => {
    const segredo = gerarSegredoTotp();
    expect(segredo).toMatch(/^[A-Z2-7]{32}$/);
    const atual = new TOTP({ secret: Secret.fromBase32(segredo), digits: 6, period: 30 }).generate();
    expect(codigoTotpConfere(segredo, atual)).toBe(true);
    expect(codigoTotpConfere(segredo, `${atual.slice(0, 3)} ${atual.slice(3)}`)).toBe(true);
    expect(codigoTotpConfere(segredo, atual === "000000" ? "111111" : "000000")).toBe(false);
    expect(codigoTotpConfere(segredo, "abc")).toBe(false);
  });
});
