import { BookOpen, Crown, Dices, Flame, Skull, Sparkles, Swords, Target, Trophy, Zap } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { exigirUsuario, senhaPropriaObrigatoria } from "@/lib/auth/dal";
import { BANNER_PERFIL, COR_PERFIL } from "@/lib/conta/aparencia";
import { calcularEstatisticas } from "@/lib/conta/estatisticas";
import { banco } from "@/lib/db";
import { Abas } from "./Abas";
import { FormularioPerfil } from "./FormularioPerfil";
import { PainelSeguranca } from "./PainelSeguranca";

const formatarData = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
const formatarHora = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export default async function PaginaConta() {
  const usuario = await exigirUsuario();
  const db = banco();
  const [seguranca, rolagens, sistemas, personagens] = await Promise.all([
    db.buscarSeguranca(usuario.id),
    db.listarRolagensDoUsuario(usuario.id),
    db.listarSistemas(),
    db.listarPersonagensDoUsuario(usuario.id),
  ]);
  const est = calcularEstatisticas(rolagens);
  const nomeSistema = new Map(sistemas.map((s) => [s.id, s.nome]));
  const cor = COR_PERFIL[usuario.perfil.cor];

  // Para o navegador vai só o necessário: nada de hash de senha, segredo do 2FA ou chave pública.
  const resumoSeguranca = {
    temSenhaPropria: Boolean(seguranca.senhaHash),
    senhaObrigatoria: senhaPropriaObrigatoria(),
    email: seguranca.email,
    duasEtapas: Boolean(seguranca.totpSegredo),
    chaves: seguranca.chaves.map((c) => ({ id: c.id, nome: c.nome, criadaEm: c.criadaEm, usadaEm: c.usadaEm })),
  };
  const nivelSeguranca =
    (resumoSeguranca.temSenhaPropria ? 1 : 0) + (resumoSeguranca.duasEtapas ? 1 : 0) + (resumoSeguranca.chaves.length ? 1 : 0);

  return (
    <div className="space-y-4" style={{ ["--cor-perfil" as string]: cor }}>
      {/* ---------- Banner ---------- */}
      <section className="relative overflow-hidden rounded-3xl border border-borda-forte" style={{ background: BANNER_PERFIL[usuario.perfil.banner].css }}>
        <div className="absolute inset-0 bg-gradient-to-t from-fundo/80 via-fundo/10 to-transparent" aria-hidden />
        <div className="relative flex flex-col gap-5 p-6 sm:flex-row sm:items-end sm:p-8">
          <Avatar nome={usuario.nome} perfil={usuario.perfil} tamanho={104} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-titulo text-3xl font-semibold sm:text-4xl">{usuario.nome}</h1>
              {usuario.papel === "dono" && (
                <span className="inline-flex items-center gap-1 rounded-full border border-aviso/50 bg-fundo/50 px-2.5 py-0.5 text-xs text-aviso">
                  <Crown className="h-3 w-3" aria-hidden /> dono
                </span>
              )}
            </div>
            <p className="mt-2 max-w-2xl rounded-xl bg-fundo/40 px-3 py-2 text-sm text-texto backdrop-blur-sm">
              {usuario.perfil.descricao || "Sem descrição ainda. Conte algo sobre você na aba Perfil."}
            </p>
            <p className="mt-2 text-xs text-texto-suave">Na mesa desde {formatarData(usuario.criadoEm)}</p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center sm:w-72">
            <Contador valor={est.total} rotulo="rolagens" />
            <Contador valor={personagens.length} rotulo="personagens" />
            <Contador valor={0} rotulo="campanhas" />
          </div>
        </div>
      </section>

      <Abas
        abas={[
          {
            id: "resumo",
            rotulo: "Resumo",
            conteudo: (
              <div className="space-y-4">
                {/* ---------- Estatísticas ---------- */}
                <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  <Cartao icone={Dices} rotulo="Rolagens" valor={est.total} />
                  <Cartao icone={Flame} rotulo="Críticos" valor={est.criticos} detalhe="dado no valor máximo" cor="var(--aviso)" />
                  <Cartao icone={Skull} rotulo="Desastres" valor={est.desastres} detalhe="dado saiu 1" cor="var(--perigo)" />
                  <Cartao icone={Sparkles} rotulo="Especiais" valor={est.especiais} detalhe="69, 99… do sistema" cor="var(--info)" />
                  <Cartao
                    icone={Target}
                    rotulo="Testes"
                    valor={est.sucessos + est.falhas ? `${est.sucessos}/${est.sucessos + est.falhas}` : "—"}
                    detalhe="sucessos (rolar abaixo)"
                    cor="var(--sucesso)"
                  />
                  <Cartao icone={Trophy} rotulo="Maior total" valor={est.maiorTotal?.total ?? "—"} detalhe={est.maiorTotal?.rotulo} />
                  <Cartao icone={Zap} rotulo="Críticos seguidos" valor={est.maiorSequenciaCriticos} detalhe="maior sequência" />
                  <Cartao icone={Swords} rotulo="Atributo favorito" valor={est.favorito?.rotulo ?? "—"} detalhe={est.favorito ? `${est.favorito.vezes} rolagens` : undefined} />
                </section>

                <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
                  {/* Sorte */}
                  <section className="painel space-y-3">
                    <h2 className="rotulo-secao">Sorte nos dados</h2>
                    <p className="font-titulo text-2xl font-semibold" style={{ color: cor }}>
                      {est.rotuloSorte}
                    </p>
                    <div className="relative h-3 overflow-hidden rounded-full bg-gradient-to-r from-perigo/70 via-painel-elevado to-sucesso/70">
                      {est.indiceSorte !== null && (
                        <span
                          className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-texto bg-fundo"
                          style={{ left: `${est.indiceSorte}%` }}
                          aria-label={`Índice de sorte ${est.indiceSorte} de 100`}
                        />
                      )}
                    </div>
                    <div className="flex justify-between text-xs text-texto-apagado">
                      <span>amaldiçoado</span>
                      <span>equilibrado</span>
                      <span>abençoado</span>
                    </div>
                    <p className="text-xs text-texto-apagado">
                      Compara a média dos seus dados com a média esperada. Vale para qualquer sistema e dado.
                    </p>
                    {est.porSistema.length > 0 && (
                      <ul className="space-y-1.5 border-t border-borda pt-3 text-sm">
                        {est.porSistema.map((s) => (
                          <li key={s.sistemaId ?? "sem"} className="flex justify-between gap-2">
                            <span className="truncate text-texto-suave">{s.sistemaId ? (nomeSistema.get(s.sistemaId) ?? "Sistema apagado") : "Sem sistema"}</span>
                            <span className="tabular-nums">{s.vezes} rolagens</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  {/* Últimas rolagens */}
                  <section className="painel space-y-3">
                    <h2 className="rotulo-secao">Últimas rolagens</h2>
                    {rolagens.length === 0 ? (
                      <p className="text-sm text-texto-suave">
                        Nenhuma rolagem ainda. Abra uma ficha em <Link href="/" className="underline">Jogar</Link> e toque num atributo.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {rolagens.slice(0, 8).map((r) => (
                          <li key={r.id} className="flex items-center gap-3 rounded-xl border border-borda bg-fundo/40 px-3 py-2">
                            <span
                              className={`w-12 text-center font-titulo text-xl font-bold tabular-nums ${
                                r.escolhido === r.lados ? "text-aviso" : r.escolhido === 1 ? "text-perigo" : ""
                              }`}
                            >
                              {r.total}
                            </span>
                            <span className="min-w-0 flex-1 text-sm">
                              <span className="block truncate font-semibold">{r.rotulo}</span>
                              <span className="block truncate text-xs text-texto-apagado">
                                d{r.lados}: {r.escolhido}
                                {r.faixa && ` · ${r.faixa}`}
                                {r.sucesso !== null && (r.sucesso ? " · sucesso" : " · falha")}
                                {r.sistemaId && nomeSistema.get(r.sistemaId) && ` · ${nomeSistema.get(r.sistemaId)}`}
                              </span>
                            </span>
                            <span className="shrink-0 text-xs text-texto-apagado">{formatarHora(r.criadoEm)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>

                {/* ---------- Personagens e campanhas ---------- */}
                <div className="grid gap-4 md:grid-cols-2">
                  <section className="painel space-y-2">
                    <h2 className="rotulo-secao flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-destaque-forte" aria-hidden /> Meus personagens
                    </h2>
                    {personagens.length === 0 ? (
                      <p className="text-sm text-texto-suave">Nenhum personagem ainda. Abra um sistema em Jogar e crie o seu.</p>
                    ) : (
                      <ul className="divide-y divide-borda">
                        {personagens.map((p) => (
                          <li key={p.id}>
                            <Link href={`/personagens/${p.id}`} className="flex items-center justify-between gap-3 py-2 hover:text-destaque-forte">
                              <span className="truncate font-medium">{p.nome}</span>
                              <span className="shrink-0 text-xs text-texto-apagado">{nomeSistema.get(p.sistemaId) ?? "sistema removido"}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                  <section className="painel space-y-2">
                    <h2 className="rotulo-secao flex items-center gap-2">
                      <Swords className="h-4 w-4 text-destaque-forte" aria-hidden /> Campanhas
                    </h2>
                    <p className="text-sm text-texto-suave">
                      As campanhas de que você participa (como mestre ou jogador) vão aparecer aqui quando o gerenciador de campanhas chegar.
                    </p>
                  </section>
                </div>
              </div>
            ),
          },
          {
            id: "perfil",
            rotulo: "Perfil",
            conteudo: <FormularioPerfil nome={usuario.nome} perfil={usuario.perfil} />,
          },
          {
            id: "seguranca",
            rotulo: `Segurança ${nivelSeguranca}/3`,
            conteudo: <PainelSeguranca resumo={resumoSeguranca} />,
          },
        ]}
      />
    </div>
  );
}

function Contador({ valor, rotulo }: { valor: number; rotulo: string }) {
  return (
    <div className="rounded-xl border border-borda/70 bg-fundo/50 px-2 py-2 backdrop-blur-sm">
      <span className="block font-titulo text-xl font-semibold tabular-nums">{valor}</span>
      <span className="block text-[11px] text-texto-suave">{rotulo}</span>
    </div>
  );
}

function Cartao({
  icone: Icone,
  rotulo,
  valor,
  detalhe,
  cor = "var(--cor-perfil)",
}: {
  icone: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  rotulo: string;
  valor: React.ReactNode;
  detalhe?: string;
  cor?: string;
}) {
  return (
    <div className="painel flex flex-col gap-1 p-4">
      <span className="flex items-center gap-2 text-xs text-texto-suave">
        <span style={{ color: cor }}>
          <Icone className="h-4 w-4" aria-hidden />
        </span>
        {rotulo}
      </span>
      <span className="truncate font-titulo text-2xl font-semibold tabular-nums">{valor}</span>
      {detalhe && <span className="truncate text-xs text-texto-apagado">{detalhe}</span>}
    </div>
  );
}
