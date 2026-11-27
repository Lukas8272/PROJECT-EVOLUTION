"use client";

import { Dices, EyeOff, Hand, Lock, Minus, Plus, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { lerRolagensDaMesa, rolarExpressao } from "@/app/(app)/rolagens/actions";
import { DADOS_RAPIDOS, type AlvoRolagem, type RolagemDaMesa } from "@/lib/dados/registro";

interface Props {
  /** Mesa cujas rolagens aparecem (null = personagem fora de mesa: só as suas, nesta tela). */
  mesaId: string | null;
  /** Onde os dados avulsos são rolados (null = só assiste, ex.: visitante). */
  alvo: AlvoRolagem | null;
  meuId: string;
  /** Na ficha, a fórmula pode usar os campos ("d20 + Forca"). */
  naFicha?: boolean;
}

const INTERVALO_MS = 3000;

/** Rolagem feita fora de mesa: aparece só na tela de quem rolou. */
function rolagemLocal(meuId: string, rotulo: string, r: { expressao: string; detalhe: string; total: number }): RolagemDaMesa {
  const momento = new Date();
  return {
    id: `local-${momento.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    autorId: meuId,
    autor: "Você",
    personagem: null,
    rotulo,
    expressao: r.expressao,
    detalhe: r.detalhe,
    total: r.total,
    faixa: null,
    especiais: [],
    sucesso: null,
    critico: false,
    desastre: false,
    secreta: false,
    fisico: false,
    criadoEm: momento.toISOString(),
  };
}

const agoraMs = () => Date.now();

function quando(iso: string, agora: number): string {
  const s = Math.max(0, Math.round((agora - new Date(iso).getTime()) / 1000));
  if (s < 10) return "agora";
  if (s < 60) return `${s} s`;
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

/**
 * Botão flutuante "Dados" + painel com a bandeja de dados (d4 a d100, quantidade, modificador
 * ou fórmula livre) e as rolagens de todos da mesa, que chegam sozinhas a cada 3 s.
 * Quando alguém rola com o painel fechado, aparece um aviso rápido e um contador.
 */
export function PainelRolagens({ mesaId, alvo, meuId, naFicha = false }: Props) {
  const [aberto, setAberto] = useState(false);
  const [rolagens, setRolagens] = useState<RolagemDaMesa[]>([]);
  const [mestre, setMestre] = useState(false);
  const [naoVistas, setNaoVistas] = useState(0);
  const [aviso, setAviso] = useState<RolagemDaMesa | null>(null);
  const [quantidade, setQuantidade] = useState(1);
  const [modificador, setModificador] = useState(0);
  const [formula, setFormula] = useState("");
  const [secreta, setSecreta] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [rolando, setRolando] = useState(false);
  const [agora, setAgora] = useState(agoraMs);
  const conhecidas = useRef<Set<string> | null>(null);
  const abertoRef = useRef(aberto);
  useEffect(() => {
    abertoRef.current = aberto;
  }, [aberto]);

  const buscar = useCallback(async () => {
    if (!mesaId) return;
    try {
      const r = await lerRolagensDaMesa(mesaId);
      if (!r) return;
      setMestre(r.mestre);
      setAgora(agoraMs());
      const antes = conhecidas.current;
      const novasDosOutros = antes ? r.rolagens.filter((x) => !antes.has(x.id) && x.autorId !== meuId) : [];
      conhecidas.current = new Set(r.rolagens.map((x) => x.id));
      setRolagens(r.rolagens);
      if (novasDosOutros.length && !abertoRef.current) {
        setNaoVistas((n) => n + novasDosOutros.length);
        setAviso(novasDosOutros[0]);
      }
    } catch {
      // Sem conexão: tenta de novo na próxima volta.
    }
  }, [mesaId, meuId]);

  useEffect(() => {
    if (!mesaId) return;
    const primeira = setTimeout(() => void buscar(), 0);
    const relogio = setInterval(() => {
      if (document.visibilityState === "visible") void buscar();
    }, INTERVALO_MS);
    const jaRolou = () => void buscar();
    window.addEventListener("rolagem-feita", jaRolou);
    return () => {
      clearTimeout(primeira);
      clearInterval(relogio);
      window.removeEventListener("rolagem-feita", jaRolou);
    };
  }, [mesaId, buscar]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 4500);
    return () => clearTimeout(t);
  }, [aviso]);

  useEffect(() => {
    if (!aberto) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [aberto]);

  function abrir() {
    setAberto(true);
    setNaoVistas(0);
    setAviso(null);
    setAgora(agoraMs());
  }

  async function rolar(expressao: string, rotulo: string) {
    if (!alvo || rolando) return;
    setErro(null);
    setRolando(true);
    try {
      const r = await rolarExpressao(alvo, rotulo, expressao, secreta);
      if (!r.ok) {
        setErro(r.erro);
        return;
      }
      if (mesaId) {
        await buscar();
      } else {
        // Fora de mesa: guarda só nesta tela.
        const local = rolagemLocal(meuId, rotulo, r.resultado);
        setRolagens((l) => [local, ...l].slice(0, 40));
        setAgora(new Date(local.criadoEm).getTime());
      }
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(25);
    } catch {
      setErro("Sem conexão com o servidor. Tente de novo.");
    } finally {
      setRolando(false);
    }
  }

  const sufixoMod = modificador ? ` ${modificador > 0 ? "+" : "-"} ${Math.abs(modificador)}` : "";
  const rolarDado = (lados: number) => rolar(`${quantidade}d${lados}${sufixoMod}`, `${quantidade > 1 ? quantidade : ""}d${lados}`);

  return (
    <>
      {aviso && !aberto && (
        <button
          type="button"
          onClick={abrir}
          className="fixed right-4 bottom-[calc(9rem+env(safe-area-inset-bottom))] z-40 max-w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-destaque/60 bg-painel/95 px-4 py-2.5 text-left text-sm shadow-2xl backdrop-blur lg:bottom-24"
          aria-live="polite"
        >
          <span className="block truncate text-texto-suave">
            {aviso.personagem ?? aviso.autor} · {aviso.rotulo}
          </span>
          <strong className="font-titulo text-2xl">{aviso.total}</strong>
          {aviso.faixa && <span className="ml-2 text-xs text-aviso">{aviso.faixa}</span>}
        </button>
      )}

      <button
        type="button"
        onClick={() => (aberto ? setAberto(false) : abrir())}
        className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 flex h-14 w-14 items-center justify-center rounded-full border border-destaque bg-destaque text-destaque-texto shadow-2xl lg:bottom-6"
        aria-label={aberto ? "Fechar dados e rolagens" : `Abrir dados e rolagens${naoVistas ? ` (${naoVistas} novas)` : ""}`}
        aria-expanded={aberto}
      >
        <Dices className="h-6 w-6" aria-hidden />
        {naoVistas > 0 && (
          <span className="absolute -top-1 -right-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-perigo px-1.5 text-xs font-bold text-white">
            {naoVistas > 9 ? "9+" : naoVistas}
          </span>
        )}
      </button>

      {aberto && (
        <div className="fixed inset-0 z-50 flex items-end justify-end sm:items-stretch" role="presentation">
          <div className="absolute inset-0 bg-black/50 sm:bg-black/30" onClick={() => setAberto(false)} aria-hidden />
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Dados e rolagens"
            className="relative flex max-h-[88vh] w-full flex-col rounded-t-3xl border border-borda-forte bg-painel pb-[env(safe-area-inset-bottom)] shadow-2xl sm:max-h-none sm:w-[24rem] sm:rounded-none sm:border-y-0 sm:border-r-0"
          >
            <header className="flex items-center gap-2 border-b border-borda px-4 py-3">
              <Dices className="h-5 w-5 text-destaque-forte" aria-hidden />
              <h2 className="font-titulo text-lg font-semibold">Dados & rolagens</h2>
              <button
                type="button"
                onClick={() => setAberto(false)}
                className="ml-auto flex h-10 w-10 items-center justify-center rounded-full text-texto-suave hover:bg-painel-elevado"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </header>

            {alvo && (
              <div className="space-y-3 border-b border-borda p-4">
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {DADOS_RAPIDOS.map((lados) => (
                    <button
                      key={lados}
                      type="button"
                      disabled={rolando}
                      onClick={() => void rolarDado(lados)}
                      className="min-h-11 rounded-xl border border-borda-forte bg-painel-elevado text-sm font-semibold transition hover:border-destaque hover:bg-destaque/20 disabled:opacity-50"
                    >
                      d{lados}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                  <Contador rotulo="Quantos" valor={quantidade} min={1} max={20} aoMudar={setQuantidade} />
                  <Contador rotulo="Modificador" valor={modificador} min={-999} max={999} aoMudar={setModificador} />
                </div>
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (formula.trim()) void rolar(formula, "Fórmula");
                  }}
                >
                  <input
                    className="campo min-w-0 flex-1 font-mono text-sm"
                    value={formula}
                    maxLength={80}
                    onChange={(e) => setFormula(e.target.value)}
                    placeholder={naFicha ? "Fórmula: 2d6 + 3, d20 + Forca" : "Fórmula: 2d6 + 3, 4d8 - 1"}
                    aria-label="Fórmula de dados"
                  />
                  <button type="submit" className="botao shrink-0 px-4" disabled={rolando || !formula.trim()}>
                    Rolar
                  </button>
                </form>
                {mestre && mesaId && (
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-texto-suave">
                    <input type="checkbox" checked={secreta} onChange={(e) => setSecreta(e.target.checked)} className="h-4 w-4 accent-[var(--destaque)]" />
                    <EyeOff className="h-4 w-4" aria-hidden /> Rolagem secreta (só o mestre vê)
                  </label>
                )}
                {erro && (
                  <p role="alert" className="rounded-lg border border-perigo/40 bg-perigo/10 px-3 py-2 text-sm text-perigo">
                    {erro}
                  </p>
                )}
              </div>
            )}

            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              <h3 className="rotulo-secao mb-2 px-1">{mesaId ? "Rolagens da mesa" : "Suas rolagens nesta tela"}</h3>
              {!mesaId && (
                <p className="mb-2 px-1 text-xs text-texto-apagado">Este personagem não está em uma mesa: ninguém mais vê estas rolagens.</p>
              )}
              {rolagens.length === 0 ? (
                <p className="px-1 py-6 text-center text-sm text-texto-apagado">Ninguém rolou ainda.</p>
              ) : (
                <ul className="space-y-2" aria-live="polite">
                  {rolagens.map((r) => (
                    <LinhaRolagem key={r.id} r={r} minha={r.autorId === meuId} agora={agora} />
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}

function LinhaRolagem({ r, minha, agora }: { r: RolagemDaMesa; minha: boolean; agora: number }) {
  const quem = r.personagem ? `${r.personagem} (${r.autor})` : r.autor;
  return (
    <li className={`rounded-xl border p-3 ${minha ? "border-destaque/40 bg-destaque/5" : "border-borda bg-painel-elevado/50"}`}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-texto-suave">
            <strong className="text-texto">{quem}</strong> · {quando(r.criadoEm, agora)}
          </p>
          <p className="truncate text-sm font-semibold">{r.rotulo}</p>
          <p className="truncate font-mono text-xs text-texto-apagado" title={r.detalhe}>
            {r.expressao}
            {r.detalhe && ` · ${r.detalhe}`}
          </p>
        </div>
        <strong
          className={`font-titulo text-3xl leading-none tabular-nums ${r.critico ? "text-aviso" : r.desastre ? "text-perigo" : ""}`}
          title={r.critico ? "Crítico" : r.desastre ? "Desastre" : undefined}
        >
          {r.total}
        </strong>
      </div>
      {(r.faixa || r.sucesso !== null || r.especiais.length > 0 || r.secreta || r.fisico) && (
        <div className="mt-2 flex flex-wrap gap-1 text-[11px]">
          {r.faixa && <span className="rounded-full border border-aviso/50 px-2 py-0.5 text-aviso">{r.faixa}</span>}
          {r.sucesso !== null && (
            <span className={`rounded-full border px-2 py-0.5 ${r.sucesso ? "border-sucesso/50 text-sucesso" : "border-perigo/50 text-perigo"}`}>
              {r.sucesso ? "Sucesso" : "Falha"}
            </span>
          )}
          {r.especiais.map((e) => (
            <span key={e} className="rounded-full border border-destaque/50 px-2 py-0.5 text-destaque-forte">
              {e}
            </span>
          ))}
          {r.secreta && (
            <span className="inline-flex items-center gap-1 rounded-full border border-borda-forte px-2 py-0.5 text-texto-suave">
              <Lock className="h-3 w-3" aria-hidden /> secreta
            </span>
          )}
          {r.fisico && (
            <span className="inline-flex items-center gap-1 rounded-full border border-borda-forte px-2 py-0.5 text-texto-suave" title="Número digitado de um dado de verdade">
              <Hand className="h-3 w-3" aria-hidden /> dado físico
            </span>
          )}
        </div>
      )}
    </li>
  );
}

function Contador({ rotulo, valor, min, max, aoMudar }: { rotulo: string; valor: number; min: number; max: number; aoMudar: (n: number) => void }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="text-texto-suave">{rotulo}</span>
      <button
        type="button"
        className="flex h-9 w-9 items-center justify-center rounded-full bg-painel-elevado disabled:opacity-40"
        onClick={() => aoMudar(Math.max(min, valor - 1))}
        disabled={valor <= min}
        aria-label={`Diminuir ${rotulo.toLowerCase()}`}
      >
        <Minus className="h-4 w-4" aria-hidden />
      </button>
      <span className="w-9 text-center font-semibold tabular-nums" aria-live="polite">
        {rotulo === "Modificador" && valor > 0 ? `+${valor}` : valor}
      </span>
      <button
        type="button"
        className="flex h-9 w-9 items-center justify-center rounded-full bg-painel-elevado disabled:opacity-40"
        onClick={() => aoMudar(Math.min(max, valor + 1))}
        disabled={valor >= max}
        aria-label={`Aumentar ${rotulo.toLowerCase()}`}
      >
        <Plus className="h-4 w-4" aria-hidden />
      </button>
    </span>
  );
}
