"use client";

import { Dices, Heart, ListOrdered, ScrollText, Sparkles, Swords, X } from "lucide-react";
import { useState } from "react";
import type { AcaoCombate, InfoToken, ResultadoCombate } from "@/app/(app)/mesas/[id]/mapa/actions";
import { quemJoga } from "@/lib/mesas/combate";
import type { Mapa, Token } from "@/lib/mesas/mapa";
import type { Operacao } from "@/lib/mesas/operacoes-mapa";

export interface BotaoRolagem {
  id: string;
  rotulo: string;
  formula: string;
}

type Aba = "acoes" | "turnos" | "log";
type Efeito = "nenhum" | "dano" | "cura";

interface Props {
  mapa: Mapa;
  info: Record<string, InfoToken>;
  usuarioId: string;
  mestre: boolean;
  rolagens: BotaoRolagem[];
  temIniciativa: boolean;
  executar: (op: Operacao) => Promise<void>;
  agir: (acao: AcaoCombate) => Promise<ResultadoCombate>;
  aoFechar: () => void;
}

/** Painel de combate: ações do personagem, ordem de turnos e registro da luta. */
export function PainelCombate({ mapa, info, usuarioId, mestre, rolagens, temIniciativa, executar, agir, aoFechar }: Props) {
  const [aba, setAba] = useState<Aba>(mapa.combate.ativo ? "acoes" : "turnos");
  const vez = quemJoga(mapa);
  const controlo = (t: Token) => mestre || (t.personagemId !== null && info[t.personagemId]?.donoId === usuarioId);
  const meus = mapa.tokens.filter(controlo);
  const tokenDaVez = mapa.tokens.find((t) => t.id === vez);
  const [agenteEscolhido, setAgente] = useState<string | null>(null);
  const agente = mapa.tokens.find((t) => t.id === agenteEscolhido) ?? (tokenDaVez && controlo(tokenDaVez) ? tokenDaVez : meus[0]);
  const [alvo, setAlvo] = useState<string>("");
  const [efeito, setEfeito] = useState<Efeito>("nenhum");
  const [formula, setFormula] = useState("");
  const [ajuste, setAjuste] = useState(5);
  const [ocupado, setOcupado] = useState(false);
  const [selecao, setSelecao] = useState<string[] | null>(null);
  const [entra, setEntra] = useState("");

  const nome = (id: string) => mapa.tokens.find((t) => t.id === id)?.nome ?? "?";
  const minhaVez = !mapa.combate.ativo || mestre || (agente !== undefined && agente.id === vez);

  async function usar(blocoId: string | null, f: string | null, cartaoId: string | null = null) {
    if (!agente) return;
    setOcupado(true);
    await agir({ acao: "usarRolagem", tokenId: agente.id, blocoId, cartaoId, formula: f, alvoId: alvo || null, efeito: alvo ? efeito : "nenhum" });
    setOcupado(false);
  }
  const acoesDoAgente = agente?.personagemId ? (info[agente.personagemId]?.acoes ?? []) : [];
  const grupos = [...new Set(acoesDoAgente.map((a) => a.grupo))];

  const abaCls = (a: Aba) =>
    `flex flex-1 items-center justify-center gap-1.5 border-b-2 py-2 text-xs transition ${aba === a ? "border-destaque text-texto" : "border-transparent text-texto-suave hover:text-texto"}`;

  return (
    <aside className="absolute top-14 bottom-24 left-2 z-10 flex w-[min(21rem,calc(100%-1rem))] flex-col overflow-hidden rounded-xl border border-borda bg-painel/95 text-sm shadow-xl backdrop-blur">
      <div className="flex items-center gap-2 border-b border-borda px-3 py-2">
        <Swords className="h-4 w-4 text-destaque-forte" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] tracking-[0.18em] text-texto-apagado uppercase">
            {mapa.combate.ativo ? `Rodada ${mapa.combate.rodada}${tokenDaVez && controlo(tokenDaVez) && !mestre ? " · sua vez" : ""}` : "Sem combate"}
          </p>
          <p className="truncate font-semibold">{tokenDaVez?.nome ?? "Combate"}</p>
        </div>
        <button type="button" onClick={aoFechar} className="text-texto-apagado hover:text-texto" aria-label="Fechar combate">
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <div className="flex border-b border-borda" role="tablist">
        <button type="button" role="tab" aria-selected={aba === "acoes"} className={abaCls("acoes")} onClick={() => setAba("acoes")}>
          <Sparkles className="h-3.5 w-3.5" aria-hidden /> Ações
        </button>
        <button type="button" role="tab" aria-selected={aba === "turnos"} className={abaCls("turnos")} onClick={() => setAba("turnos")}>
          <ListOrdered className="h-3.5 w-3.5" aria-hidden /> Turnos
        </button>
        <button type="button" role="tab" aria-selected={aba === "log"} className={abaCls("log")} onClick={() => setAba("log")}>
          <ScrollText className="h-3.5 w-3.5" aria-hidden /> Log
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {/* ---------- Ações ---------- */}
        {aba === "acoes" &&
          (meus.length === 0 ? (
            <p className="text-texto-suave">Coloque seu personagem no mapa (painel do mapa) para agir.</p>
          ) : (
            <>
              <label className="block space-y-1">
                <span className="text-xs text-texto-suave">Agindo com</span>
                <select className="campo py-1.5" value={agente?.id ?? ""} onChange={(e) => setAgente(e.target.value)}>
                  {meus.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nome}
                      {t.id === vez ? " (vez dele)" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <label className="block space-y-1">
                  <span className="text-xs text-texto-suave">Alvo (opcional)</span>
                  <select className="campo py-1.5" value={alvo} onChange={(e) => setAlvo(e.target.value)}>
                    <option value="">Ninguém (só rolar)</option>
                    {mapa.tokens.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nome}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="space-y-1">
                  <span className="text-xs text-texto-suave">Efeito</span>
                  <div className="flex overflow-hidden rounded-lg border border-borda">
                    {(["dano", "cura"] as const).map((e) => (
                      <button
                        key={e}
                        type="button"
                        disabled={!alvo}
                        onClick={() => setEfeito(efeito === e ? "nenhum" : e)}
                        aria-pressed={efeito === e}
                        className={`px-2.5 py-1.5 text-xs disabled:opacity-40 ${
                          efeito === e ? (e === "dano" ? "bg-perigo/30 text-texto" : "bg-sucesso/25 text-texto") : "text-texto-suave"
                        }`}
                      >
                        {e === "dano" ? "Dano" : "Cura"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              {!minhaVez && <p className="rounded-lg border border-aviso/40 px-2 py-1.5 text-xs text-aviso">Espere a sua vez para agir.</p>}

              {grupos.map((g) => (
                <div key={g} className="space-y-1.5">
                  <span className="text-xs text-texto-suave">{g}</span>
                  {acoesDoAgente
                    .filter((a) => a.grupo === g)
                    .map((a) => (
                      <button
                        key={a.cartaoId}
                        type="button"
                        disabled={ocupado || !minhaVez}
                        onClick={() => void usar(a.blocoId, null, a.cartaoId)}
                        className="cartao-rpg flex w-full items-start gap-2 p-2.5 text-left transition hover:border-destaque disabled:opacity-50"
                      >
                        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-magenta" aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{a.rotulo}</span>
                          <span className="block truncate font-mono text-[11px] text-magenta">{a.formula}</span>
                          {a.detalhe && <span className="mt-0.5 line-clamp-2 block text-[11px] text-texto-apagado">{a.detalhe}</span>}
                        </span>
                      </button>
                    ))}
                </div>
              ))}

              <div className="space-y-1.5">
                <span className="text-xs text-texto-suave">Botões da ficha</span>
                {rolagens.length === 0 && acoesDoAgente.length === 0 && (
                  <p className="text-xs text-texto-apagado">Sem ações na ficha. Crie cartões (habilidades, armas) ou botões de rolagem, ou use a fórmula livre.</p>
                )}
                {rolagens.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    disabled={ocupado || !minhaVez}
                    onClick={() => void usar(r.id, null)}
                    className="cartao-rpg flex w-full items-center gap-2 p-2.5 text-left transition hover:border-destaque disabled:opacity-50"
                  >
                    <Dices className="h-4 w-4 shrink-0 text-magenta" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{r.rotulo}</span>
                      <span className="block truncate font-mono text-[11px] text-texto-apagado">{r.formula}</span>
                    </span>
                  </button>
                ))}
              </div>

              <form
                className="flex gap-1.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (formula.trim()) void usar(null, formula.trim());
                }}
              >
                <input className="campo py-1.5 font-mono text-xs" placeholder="Fórmula livre: 1d20 + 3" value={formula} maxLength={200} onChange={(e) => setFormula(e.target.value)} aria-label="Fórmula livre" />
                <button type="submit" className="botao shrink-0 px-3 py-1.5 text-xs" disabled={ocupado || !minhaVez}>
                  Rolar
                </button>
              </form>

              {mestre && alvo && (
                <div className="space-y-1.5 border-t border-borda pt-3">
                  <span className="text-xs text-texto-suave">Ajustar vida de {nome(alvo)} (mestre)</span>
                  <div className="flex gap-1.5">
                    <input type="number" min={1} className="campo w-20 py-1.5 text-center" value={ajuste} onChange={(e) => setAjuste(Math.max(1, Number(e.target.value) || 1))} aria-label="Quanto" />
                    <button type="button" className="botao-secundario flex-1 px-2 py-1.5 text-xs text-perigo" onClick={() => void agir({ acao: "ajustarVida", tokenId: alvo, delta: -ajuste })}>
                      − Dano
                    </button>
                    <button type="button" className="botao-secundario flex-1 px-2 py-1.5 text-xs text-sucesso" onClick={() => void agir({ acao: "ajustarVida", tokenId: alvo, delta: ajuste })}>
                      <Heart className="h-3.5 w-3.5" aria-hidden /> Cura
                    </button>
                  </div>
                </div>
              )}
            </>
          ))}

        {/* ---------- Turnos ---------- */}
        {aba === "turnos" &&
          (!mapa.combate.ativo ? (
            mestre ? (
              <div className="space-y-2">
                <p className="text-xs text-texto-suave">Quem entra no combate?</p>
                {mapa.tokens.length === 0 && <p className="text-xs text-texto-apagado">Coloque tokens no mapa primeiro.</p>}
                {mapa.tokens.map((t) => {
                  const marcados = selecao ?? mapa.tokens.map((x) => x.id);
                  return (
                    <label key={t.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={marcados.includes(t.id)}
                        onChange={(e) => setSelecao(e.target.checked ? [...marcados, t.id] : marcados.filter((x) => x !== t.id))}
                      />
                      {t.nome}
                    </label>
                  );
                })}
                <button
                  type="button"
                  className="botao w-full"
                  disabled={mapa.tokens.length === 0}
                  onClick={() => {
                    void executar({ op: "iniciarCombate", tokenIds: selecao ?? mapa.tokens.map((t) => t.id) });
                    setSelecao(null);
                  }}
                >
                  <Swords className="h-4 w-4" aria-hidden /> Iniciar combate
                </button>
              </div>
            ) : (
              <p className="text-texto-suave">Nenhum combate agora. O mestre começa um pelo mapa.</p>
            )
          ) : (
            <div className="space-y-2">
              <ol className="space-y-1">
                {mapa.combate.ordem.map((o, i) => (
                  <li
                    key={o.tokenId}
                    className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 ${i === mapa.combate.vez ? "border-destaque bg-destaque/15" : "border-borda"}`}
                    aria-current={i === mapa.combate.vez ? "step" : undefined}
                  >
                    <span className="w-4 text-xs text-texto-apagado tabular-nums">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate">{nome(o.tokenId)}</span>
                    {mestre ? (
                      <input
                        type="number"
                        className="campo w-16 py-1 text-center text-xs"
                        defaultValue={o.iniciativa ?? ""}
                        key={`${o.tokenId}-${o.iniciativa}`}
                        placeholder="ini"
                        aria-label={`Iniciativa de ${nome(o.tokenId)}`}
                        onBlur={(e) => {
                          const v = e.target.value === "" ? null : Number(e.target.value);
                          if (v !== o.iniciativa) void executar({ op: "definirIniciativa", tokenId: o.tokenId, valor: v });
                        }}
                      />
                    ) : (
                      <span className="w-10 text-right text-xs tabular-nums text-texto-suave">{o.iniciativa ?? "—"}</span>
                    )}
                    {mestre && (
                      <button type="button" className="text-texto-apagado hover:text-perigo" onClick={() => void executar({ op: "tirarDoCombate", tokenId: o.tokenId })} aria-label={`Tirar ${nome(o.tokenId)} do combate`}>
                        <X className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    )}
                  </li>
                ))}
              </ol>
              {mestre && (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {temIniciativa && (
                      <button type="button" className="botao-secundario px-2 py-1.5 text-xs" onClick={() => void agir({ acao: "rolarIniciativa" })}>
                        <Dices className="h-3.5 w-3.5" aria-hidden /> Rolar iniciativa
                      </button>
                    )}
                    <button type="button" className="botao-secundario px-2 py-1.5 text-xs" onClick={() => void executar({ op: "ordenarIniciativa" })}>
                      Ordenar
                    </button>
                    <button
                      type="button"
                      className="botao-secundario px-2 py-1.5 text-xs text-perigo"
                      onClick={() => {
                        if (confirm("Encerrar o combate?")) void executar({ op: "encerrarCombate" });
                      }}
                    >
                      Encerrar
                    </button>
                  </div>
                  {mapa.tokens.some((t) => !mapa.combate.ordem.some((o) => o.tokenId === t.id)) && (
                    <div className="flex gap-1.5">
                      <select className="campo py-1.5 text-xs" value={entra} onChange={(e) => setEntra(e.target.value)} aria-label="Quem entra">
                        <option value="">Colocar no combate…</option>
                        {mapa.tokens
                          .filter((t) => !mapa.combate.ordem.some((o) => o.tokenId === t.id))
                          .map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.nome}
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        className="botao-secundario shrink-0 px-2 py-1.5 text-xs"
                        disabled={!entra}
                        onClick={() => {
                          void executar({ op: "entrarNoCombate", tokenId: entra });
                          setEntra("");
                        }}
                      >
                        Entrar
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          ))}

        {/* ---------- Log ---------- */}
        {aba === "log" && (
          <ol className="space-y-2">
            {mapa.combate.log.length === 0 && <li className="text-texto-apagado">Nada aconteceu ainda.</li>}
            {[...mapa.combate.log].reverse().map((l) => (
              <li key={l.id} className="border-l-2 border-borda-forte pl-2">
                <p className="text-[10px] text-texto-apagado">
                  R{l.rodada} · {new Date(l.em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                </p>
                <p className={l.efeito ? (l.efeito.valor < 0 ? "text-perigo" : "text-sucesso") : ""}>{l.texto}</p>
                {l.detalhe && <p className="font-mono text-[11px] break-words text-texto-apagado">{l.detalhe}</p>}
              </li>
            ))}
          </ol>
        )}
      </div>

      {mapa.combate.ativo && tokenDaVez && (mestre || controlo(tokenDaVez)) && (
        <div className="border-t border-borda p-2">
          <button type="button" className="botao w-full" onClick={() => void executar({ op: "passarTurno" })}>
            Passar turno
          </button>
        </div>
      )}
    </aside>
  );
}
