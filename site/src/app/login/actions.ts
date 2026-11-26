"use server";

import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { bloqueadoPorTentativas, registrarErro, senhaDoUsuarioConfere } from "@/lib/auth/senha";
import { criarSessao, encerrarSessao } from "@/lib/auth/sessao";
import { apagarTemporario, gravarTemporario, lerTemporario } from "@/lib/auth/temporarios";
import { codigoTotpConfere } from "@/lib/auth/totp";
import { conferirLoginChave, opcoesLoginChave } from "@/lib/auth/webauthn";
import { banco, normalizarNome } from "@/lib/db";

export interface EstadoLogin {
  erro?: string;
  nome?: string;
}

const esquema = z.object({
  nome: z.string().trim().min(1, "Digite o seu nome de usuário.").max(40),
  senha: z.string().min(1, "Digite a sua senha.").max(128),
});

const MSG_INVALIDO = "Nome ou senha não conferem. Peça ao dono do site para cadastrar o seu nome.";

async function ipDaRequisicao() {
  return (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

export async function entrar(_anterior: EstadoLogin, formData: FormData): Promise<EstadoLogin> {
  const dados = esquema.safeParse({ nome: formData.get("nome"), senha: formData.get("senha") });
  const nomeDigitado = String(formData.get("nome") ?? "");
  if (!dados.success) {
    return { erro: dados.error.issues[0]?.message, nome: nomeDigitado };
  }

  const ip = await ipDaRequisicao();
  if (bloqueadoPorTentativas(ip)) {
    return { erro: "Muitas tentativas erradas. Espere um minuto e tente de novo.", nome: nomeDigitado };
  }

  const db = banco();
  let usuario = await db.buscarUsuarioPorNome(dados.data.nome);

  // O dono (variável DONO_USUARIO) é criado automaticamente no primeiro acesso.
  const dono = process.env.DONO_USUARIO;
  if (!usuario && dono && normalizarNome(dono) === normalizarNome(dados.data.nome)) {
    usuario = await db.criarUsuario(dono, "dono");
  }

  // Senha própria (se o usuário criou uma) ou a senha do grupo.
  if (!usuario || !(await senhaDoUsuarioConfere(usuario.id, dados.data.senha))) {
    registrarErro(ip);
    return { erro: MSG_INVALIDO, nome: nomeDigitado };
  }

  const { totpSegredo } = await db.buscarSeguranca(usuario.id);
  if (totpSegredo) {
    await gravarTemporario("pre_sessao", { uid: usuario.id });
    redirect("/login/verificar");
  }

  await criarSessao(usuario.id);
  redirect("/");
}

export interface EstadoVerificacao {
  erro?: string;
}

/** Segunda etapa: código do app autenticador. */
export async function verificarCodigo(_anterior: EstadoVerificacao, formData: FormData): Promise<EstadoVerificacao> {
  const pre = await lerTemporario("pre_sessao");
  if (!pre?.uid) redirect("/login");

  const ip = await ipDaRequisicao();
  const chaveLimite = `${ip}:2fa`;
  if (bloqueadoPorTentativas(chaveLimite)) return { erro: "Muitas tentativas erradas. Espere um minuto." };

  const { totpSegredo } = await banco().buscarSeguranca(pre.uid);
  if (!totpSegredo || !codigoTotpConfere(totpSegredo, String(formData.get("codigo") ?? ""))) {
    registrarErro(chaveLimite);
    return { erro: "Código incorreto. Confira o app autenticador e tente de novo." };
  }

  await apagarTemporario("pre_sessao");
  await criarSessao(pre.uid);
  redirect("/");
}

// ---------- chave de acesso ----------

export async function iniciarLoginComChave() {
  return opcoesLoginChave();
}

/** Chave de acesso já vale como duas etapas (o aparelho + a digital/PIN), então não pede o código. */
export async function finalizarLoginComChave(resposta: AuthenticationResponseJSON): Promise<{ erro?: string }> {
  const ip = await ipDaRequisicao();
  if (bloqueadoPorTentativas(ip)) return { erro: "Muitas tentativas erradas. Espere um minuto." };

  const db = banco();
  const encontrado = await db.buscarPorChaveAcesso(String(resposta?.id ?? ""));
  if (!encontrado) {
    registrarErro(ip);
    return { erro: "Esta chave não está cadastrada aqui. Entre com a senha e cadastre-a em Conta." };
  }

  const ok = await conferirLoginChave(resposta, encontrado.chave);
  if (!ok) {
    registrarErro(ip);
    return { erro: "Não foi possível confirmar a chave. Tente de novo." };
  }

  const seguranca = await db.buscarSeguranca(encontrado.usuario.id);
  await db.atualizarSeguranca(encontrado.usuario.id, {
    chaves: seguranca.chaves.map((c) =>
      c.id === encontrado.chave.id ? { ...c, contador: ok.novoContador, usadaEm: new Date().toISOString() } : c,
    ),
  });
  await criarSessao(encontrado.usuario.id);
  return {};
}

export async function sair() {
  await encerrarSessao();
  redirect("/login");
}
