import { Crown, Fingerprint, KeyRound, ShieldCheck } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { exigirDono } from "@/lib/auth/dal";
import { banco } from "@/lib/db";
import { redefinirSeguranca, removerUsuario } from "./actions";
import { BotaoConfirmar } from "./BotaoConfirmar";
import { FormularioCadastro } from "./FormularioCadastro";

export default async function PaginaUsuarios() {
  const dono = await exigirDono();
  const db = banco();
  const usuarios = await db.listarUsuarios();
  // Só o resumo (sim/não) vai para a tela; nenhum segredo.
  const seguranca = new Map(
    await Promise.all(
      usuarios.map(async (u) => {
        const s = await db.buscarSeguranca(u.id);
        return [u.id, { senha: Boolean(s.senhaHash), duasEtapas: Boolean(s.totpSegredo), chaves: s.chaves.length }] as const;
      }),
    ),
  );

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_1.3fr]">
      <section className="painel h-fit space-y-4">
        <h1 className="rotulo-secao">Cadastrar amigo</h1>
        <p className="text-sm text-texto-suave">
          Só entra no site quem estiver nesta lista. No começo todos usam a senha do grupo; cada um pode criar a própria senha,
          ativar a verificação em duas etapas e vincular aparelhos em Conta.
        </p>
        <FormularioCadastro />
      </section>

      <section className="painel space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="rotulo-secao">Usuários</h2>
          <span className="text-xs text-texto-suave">{usuarios.length} cadastrados</span>
        </div>
        <ul className="space-y-2">
          {usuarios.map((u) => {
            const s = seguranca.get(u.id);
            const protegido = s && (s.senha || s.duasEtapas || s.chaves > 0);
            return (
              <li key={u.id} className="flex items-center gap-3 rounded-xl border border-borda bg-painel-elevado/60 px-4 py-3">
                <Avatar nome={u.nome} perfil={u.perfil} tamanho={36} />
                <span className="min-w-0 flex-1">
                  <span className="font-semibold">{u.nome}</span>
                  {u.papel === "dono" && (
                    <span className="ml-2 inline-flex items-center gap-1 text-xs text-aviso">
                      <Crown className="h-3 w-3" aria-hidden /> dono
                    </span>
                  )}
                  <span className="flex flex-wrap gap-2 text-xs text-texto-apagado">
                    {s?.senha ? (
                      <span className="inline-flex items-center gap-1 text-sucesso">
                        <KeyRound className="h-3 w-3" aria-hidden /> senha própria
                      </span>
                    ) : (
                      <span>senha do grupo</span>
                    )}
                    {s?.duasEtapas && (
                      <span className="inline-flex items-center gap-1 text-sucesso">
                        <ShieldCheck className="h-3 w-3" aria-hidden /> 2 etapas
                      </span>
                    )}
                    {Boolean(s?.chaves) && (
                      <span className="inline-flex items-center gap-1 text-sucesso">
                        <Fingerprint className="h-3 w-3" aria-hidden /> {s?.chaves} {s?.chaves === 1 ? "chave" : "chaves"}
                      </span>
                    )}
                  </span>
                </span>
                {protegido && (
                  <BotaoConfirmar
                    acao={redefinirSeguranca}
                    id={u.id}
                    tipo="redefinir"
                    rotulo={`Redefinir segurança de ${u.nome}`}
                    pergunta={`Redefinir a segurança de ${u.nome}? A senha própria, a verificação em duas etapas e as chaves de acesso serão apagadas, e a pessoa volta a entrar com a senha do grupo.`}
                  />
                )}
                {u.id !== dono.id && (
                  <BotaoConfirmar
                    acao={removerUsuario}
                    id={u.id}
                    tipo="remover"
                    rotulo={`Remover ${u.nome}`}
                    pergunta={`Remover ${u.nome}? A pessoa perde o acesso ao site na hora.`}
                  />
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
