"use client";

import { startRegistration } from "@simplewebauthn/browser";
import { Fingerprint, KeyRound, Laptop, Mail, ShieldCheck, Smartphone, Trash2 } from "lucide-react";
import { useActionState, useState, useTransition } from "react";
import {
  confirmarDuasEtapas,
  desativarDuasEtapas,
  finalizarCadastroDeChave,
  iniciarCadastroDeChave,
  iniciarDuasEtapas,
  removerChave,
  salvarEmail,
  trocarSenha,
  voltarParaSenhaDoGrupo,
  type Resultado,
} from "./actions";
import { Aviso } from "./Aviso";

export interface ResumoSeguranca {
  temSenhaPropria: boolean;
  /** No site publicado a senha própria é obrigatória: não dá para voltar à do grupo. */
  senhaObrigatoria: boolean;
  email: string | null;
  duasEtapas: boolean;
  chaves: { id: string; nome: string; criadaEm: string; usadaEm: string | null }[];
}

const data = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }) : "nunca";

export function PainelSeguranca({ resumo }: { resumo: ResumoSeguranca }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <CartaoSenha temSenhaPropria={resumo.temSenhaPropria} senhaObrigatoria={resumo.senhaObrigatoria} />
      <CartaoEmail email={resumo.email} />
      <CartaoDuasEtapas ativa={resumo.duasEtapas} />
      <CartaoChaves chaves={resumo.chaves} />
    </div>
  );
}

function Cabecalho({
  icone: Icone,
  titulo,
  estado,
  ligado,
}: {
  icone: React.ComponentType<{ className?: string }>;
  titulo: string;
  estado: string;
  ligado: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destaque/20 text-destaque-forte">
        <Icone className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-titulo text-lg font-semibold">{titulo}</h2>
        <span className={`text-xs ${ligado ? "text-sucesso" : "text-texto-apagado"}`}>{estado}</span>
      </div>
    </div>
  );
}

// ---------- senha ----------

function CartaoSenha({ temSenhaPropria, senhaObrigatoria }: { temSenhaPropria: boolean; senhaObrigatoria: boolean }) {
  const [estado, acao, enviando] = useActionState<Resultado, FormData>(trocarSenha, {});
  const [estadoVoltar, acaoVoltar, voltando] = useActionState<Resultado, FormData>(voltarParaSenhaDoGrupo, {});
  return (
    <section className="painel space-y-4">
      <Cabecalho
        icone={KeyRound}
        titulo="Senha"
        ligado={temSenhaPropria}
        estado={temSenhaPropria ? "Você usa uma senha própria" : "Você entra com a senha do grupo"}
      />
      <form action={acao} className="space-y-3">
        <input name="atual" type="password" autoComplete="current-password" className="campo" placeholder="Senha atual" aria-label="Senha atual" required />
        <input name="nova" type="password" autoComplete="new-password" className="campo" placeholder="Nova senha (mínimo 8 caracteres)" aria-label="Nova senha" minLength={8} required />
        <input name="confirmar" type="password" autoComplete="new-password" className="campo" placeholder="Repita a nova senha" aria-label="Confirmar nova senha" required />
        <button type="submit" className="botao w-full sm:w-auto" disabled={enviando}>
          {temSenhaPropria ? "Trocar senha" : "Criar senha própria"}
        </button>
        <Aviso estado={estado} />
      </form>
      {temSenhaPropria && !senhaObrigatoria && (
        <details className="border-t border-borda pt-3 text-sm">
          <summary className="cursor-pointer text-texto-suave">Voltar a usar a senha do grupo</summary>
          <form action={acaoVoltar} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input name="atual" type="password" autoComplete="current-password" className="campo" placeholder="Senha atual" aria-label="Senha atual" required />
            <button type="submit" className="botao-secundario shrink-0" disabled={voltando}>
              Voltar
            </button>
          </form>
          <div className="mt-2">
            <Aviso estado={estadoVoltar} />
          </div>
        </details>
      )}
    </section>
  );
}

// ---------- e-mail ----------

function CartaoEmail({ email }: { email: string | null }) {
  const [estado, acao, enviando] = useActionState<Resultado, FormData>(salvarEmail, {});
  return (
    <section className="painel space-y-4">
      <Cabecalho icone={Mail} titulo="E-mail" ligado={Boolean(email)} estado={email ? "E-mail cadastrado (ainda não verificado)" : "Nenhum e-mail"} />
      <form action={acao} className="space-y-3">
        <input name="email" type="email" inputMode="email" autoComplete="email" className="campo" defaultValue={email ?? ""} placeholder="voce@exemplo.com" aria-label="E-mail" />
        <button type="submit" className="botao w-full sm:w-auto" disabled={enviando}>
          Salvar e-mail
        </button>
        <Aviso estado={estado} />
      </form>
      <p className="text-xs text-texto-apagado">
        Fica guardado só para o dono do site falar com você e, no futuro, recuperar a senha. A confirmação por e-mail chega quando
        o site tiver um serviço de envio.
      </p>
    </section>
  );
}

// ---------- verificação em duas etapas ----------

function CartaoDuasEtapas({ ativa }: { ativa: boolean }) {
  const [configurando, setConfigurando] = useState<{ segredo: string; svg: string } | null>(null);
  const [codigo, setCodigo] = useState("");
  const [resultado, setResultado] = useState<Resultado>({});
  const [pendente, iniciar] = useTransition();
  const [estadoDesativar, acaoDesativar, desativando] = useActionState<Resultado, FormData>(desativarDuasEtapas, {});

  function comecar() {
    setResultado({});
    iniciar(async () => {
      const r = await iniciarDuasEtapas();
      if ("erro" in r) setResultado({ erro: r.erro });
      else setConfigurando(r);
    });
  }

  function confirmar() {
    if (!configurando) return;
    iniciar(async () => {
      const r = await confirmarDuasEtapas(configurando.segredo, codigo);
      setResultado(r);
      if (r.ok) {
        setConfigurando(null);
        setCodigo("");
      }
    });
  }

  return (
    <section className="painel space-y-4">
      <Cabecalho
        icone={ShieldCheck}
        titulo="Verificação em duas etapas"
        ligado={ativa}
        estado={ativa ? "Ativa: o login pede um código do app" : "Desligada"}
      />
      {!ativa && !configurando && (
        <>
          <p className="text-sm text-texto-suave">
            Além da senha, o login pede um código de 6 dígitos de um app autenticador (Google Authenticator, Microsoft
            Authenticator, Authy, 2FAS…).
          </p>
          <button type="button" className="botao w-full sm:w-auto" onClick={comecar} disabled={pendente}>
            Ativar
          </button>
        </>
      )}

      {configurando && (
        <div className="space-y-3">
          <ol className="list-decimal space-y-1 pl-5 text-sm text-texto-suave">
            <li>Abra o app autenticador no celular.</li>
            <li>Escaneie o QR code (ou digite o código abaixo).</li>
            <li>Digite os 6 dígitos que aparecerem.</li>
          </ol>
          <div className="flex flex-col items-center gap-3 sm:flex-row">
            <div
              className="h-44 w-44 shrink-0 overflow-hidden rounded-xl bg-white p-2"
              role="img"
              aria-label="QR code para o app autenticador"
              dangerouslySetInnerHTML={{ __html: configurando.svg }}
            />
            <code className="break-all rounded-lg bg-fundo/70 px-3 py-2 font-mono text-xs text-texto-suave">{configurando.segredo}</code>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              className="campo text-center font-mono text-lg tracking-[0.4em]"
              placeholder="000000"
              aria-label="Código de 6 dígitos"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && confirmar()}
            />
            <button type="button" className="botao shrink-0" onClick={confirmar} disabled={pendente || codigo.trim().length < 6}>
              Confirmar
            </button>
          </div>
          <button type="button" className="text-sm text-texto-suave underline" onClick={() => setConfigurando(null)}>
            Cancelar
          </button>
        </div>
      )}

      {ativa && (
        <form action={acaoDesativar} className="space-y-2">
          <p className="text-sm text-texto-suave">Para desligar, confirme com um código do app.</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              name="codigo"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              className="campo text-center font-mono tracking-[0.3em]"
              placeholder="000000"
              aria-label="Código para desativar"
              required
            />
            <button type="submit" className="botao-secundario shrink-0" disabled={desativando}>
              Desativar
            </button>
          </div>
          <Aviso estado={estadoDesativar} />
        </form>
      )}
      <Aviso estado={resultado} />
      <p className="text-xs text-texto-apagado">Perdeu o celular? O dono do site pode redefinir a segurança da sua conta em Usuários.</p>
    </section>
  );
}

// ---------- chaves de acesso ----------

function CartaoChaves({ chaves }: { chaves: ResumoSeguranca["chaves"] }) {
  const [nome, setNome] = useState("");
  const [resultado, setResultado] = useState<Resultado>({});
  const [pendente, iniciar] = useTransition();
  const [estadoRemover, acaoRemover] = useActionState<Resultado, FormData>(removerChave, {});

  function cadastrar() {
    setResultado({});
    iniciar(async () => {
      try {
        const opcoes = await iniciarCadastroDeChave();
        const resposta = await startRegistration({ optionsJSON: opcoes });
        const nomePadrao = /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "Celular" : "Computador";
        setResultado(await finalizarCadastroDeChave(resposta, nome.trim() || nomePadrao));
        setNome("");
      } catch (e) {
        if (e instanceof Error && e.name === "InvalidStateError") setResultado({ erro: "Este aparelho já tem uma chave cadastrada." });
        else if (!(e instanceof Error && e.name === "NotAllowedError")) setResultado({ erro: "Este navegador ou aparelho não conseguiu criar a chave." });
      }
    });
  }

  return (
    <section className="painel space-y-4">
      <Cabecalho
        icone={Fingerprint}
        titulo="Chaves de acesso"
        ligado={chaves.length > 0}
        estado={chaves.length ? `${chaves.length} ${chaves.length === 1 ? "aparelho vinculado" : "aparelhos vinculados"}` : "Nenhum aparelho vinculado"}
      />
      <p className="text-sm text-texto-suave">
        Vincule este computador ou celular e entre com a digital, o rosto ou o PIN do aparelho, sem digitar senha. A chave fica
        guardada só no aparelho.
      </p>

      {chaves.length > 0 && (
        <ul className="space-y-2">
          {chaves.map((c) => {
            const celular = /celular|telefone|iphone|android/i.test(c.nome);
            const Icone = celular ? Smartphone : Laptop;
            return (
              <li key={c.id} className="flex items-center gap-3 rounded-xl border border-borda bg-fundo/40 px-3 py-2">
                <Icone className="h-5 w-5 shrink-0 text-destaque-forte" aria-hidden />
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block truncate font-semibold">{c.nome}</span>
                  <span className="block text-xs text-texto-apagado">
                    criada em {data(c.criadaEm)} · último uso: {data(c.usadaEm)}
                  </span>
                </span>
                <form
                  action={acaoRemover}
                  onSubmit={(e) => {
                    if (!window.confirm(`Remover a chave "${c.nome}"? Esse aparelho deixa de entrar sem senha.`)) e.preventDefault();
                  }}
                >
                  <input type="hidden" name="id" value={c.id} />
                  <button
                    type="submit"
                    className="rounded-lg p-2 text-texto-apagado hover:bg-perigo/15 hover:text-perigo"
                    aria-label={`Remover ${c.nome}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
      <Aviso estado={estadoRemover} />

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          className="campo"
          maxLength={60}
          placeholder="Nome do aparelho (ex.: Celular do Leo)"
          aria-label="Nome do aparelho"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />
        <button type="button" className="botao shrink-0" onClick={cadastrar} disabled={pendente}>
          <Fingerprint className="h-4 w-4" aria-hidden /> {pendente ? "Aguardando…" : "Vincular este aparelho"}
        </button>
      </div>
      <Aviso estado={resultado} />
    </section>
  );
}
