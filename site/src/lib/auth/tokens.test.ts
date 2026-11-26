import { SignJWT } from "jose";
import { beforeAll, describe, expect, it } from "vitest";
import { assinarToken, lerTokenDe } from "./tokens";

const daqui5min = () => new Date(Date.now() + 5 * 60_000);

describe("tokens com finalidade (AUD-001)", () => {
  beforeAll(() => {
    process.env.SESSION_SECRET = "segredo-sintetico-de-teste-".padEnd(48, "x");
  });

  it("aceita o token da própria finalidade", async () => {
    const t = await assinarToken("sessao", { uid: "u1" }, daqui5min());
    expect(await lerTokenDe("sessao", t)).toMatchObject({ uid: "u1" });
  });

  it("cookie pre_sessao (antes do código do 2FA) não vale como sessão", async () => {
    const pre = await assinarToken("pre_sessao", { uid: "u1" }, "300s");
    expect(await lerTokenDe("sessao", pre)).toBeNull();
    expect(await lerTokenDe("pre_sessao", pre)).toMatchObject({ uid: "u1" });
  });

  it("desafio de chave de acesso não vale como sessão nem como pre_sessao", async () => {
    const d = await assinarToken("desafio_chave", { uid: "u1", desafio: "x", tipo: "cadastro" }, "120s");
    expect(await lerTokenDe("sessao", d)).toBeNull();
    expect(await lerTokenDe("pre_sessao", d)).toBeNull();
  });

  it("recusa token no formato antigo (sem audiência, chave direta do segredo)", async () => {
    const antigo = await new SignJWT({ uid: "u1" })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime(daqui5min())
      .sign(new TextEncoder().encode(process.env.SESSION_SECRET));
    expect(await lerTokenDe("sessao", antigo)).toBeNull();
  });

  it("recusa token vencido, adulterado ou vazio", async () => {
    const vencido = await assinarToken("sessao", { uid: "u1" }, new Date(Date.now() - 1000));
    expect(await lerTokenDe("sessao", vencido)).toBeNull();
    const t = await assinarToken("sessao", { uid: "u1" }, daqui5min());
    expect(await lerTokenDe("sessao", t.slice(0, -2) + "xx")).toBeNull();
    expect(await lerTokenDe("sessao", undefined)).toBeNull();
  });
});
