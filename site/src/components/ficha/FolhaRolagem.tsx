"use client";

import { Dices, Minus, Plus, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ErroExpressao } from "@/lib/dados/expressao";
import { descreverTeste, resolverTeste, type PedidoTeste, type ResultadoResolvido } from "@/lib/dados/resolver";
import { quantidadeDeDados, type Modo } from "@/lib/dados/teste";
import type { Regras } from "@/lib/sistemas/definicao";

interface Props {
  regras: Regras;
  rotulo: string;
  atributo: number | null;
  cadencia: number;
  historico: ResultadoResolvido[];
  aoRolar: (resultado: ResultadoResolvido) => void;
  aoFechar: () => void;
  /** Sorteio no servidor (a mesa vê). Sem ele, rola só no navegador (prévia do construtor). */
  rolarNoServidor?: (pedido: PedidoTeste) => Promise<{ ok: true; resultado: ResultadoResolvido } | { ok: false; erro: string }>;
}

/**
 * Janela de rolagem: no celular sobe de baixo (ao alcance do polegar);
 * no computador aparece centralizada. Fecha com Esc ou tocando fora.
 */
export function FolhaRolagem({ regras, rotulo, atributo, cadencia, historico, aoRolar, aoFechar, rolarNoServidor }: Props) {
  const [modo, setModo] = useState<Modo>("normal");
  const [modificador, setModificador] = useState(0);
  const [fisico, setFisico] = useState(false);
  const [dadosDigitados, setDadosDigitados] = useState<string[]>([""]);
  const [resultado, setResultado] = useState<ResultadoResolvido | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const botaoRolar = useRef<HTMLButtonElement>(null);

  const quantidade = quantidadeDeDados(regras.vantagem ? modo : "normal");

  useEffect(() => {
    botaoRolar.current?.focus();
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && aoFechar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [aoFechar]);

  function trocarModo(m: Modo) {
    setModo(m);
    // Vantagem/desvantagem pedem mais de um dado da mesa.
    setDadosDigitados((d) => Array.from({ length: quantidadeDeDados(m) }, (_, i) => d[i] ?? ""));
  }

  async function rolar() {
    if (enviando) return;
    setErro(null);
    try {
      const dadosFisicos = fisico ? dadosDigitados.map((d) => Number(d)) : undefined;
      if (fisico && dadosDigitados.some((d) => d.trim() === "")) {
        setErro(quantidade === 1 ? "Digite o número que saiu no dado." : "Digite os números que saíram nos dados.");
        return;
      }
      const pedido: PedidoTeste = { rotulo, atributo, modificador, modo, dadosFisicos, cadencia };
      let r: ResultadoResolvido;
      if (rolarNoServidor) {
        setEnviando(true);
        const resposta = await rolarNoServidor(pedido).finally(() => setEnviando(false));
        if (!resposta.ok) {
          setErro(resposta.erro);
          return;
        }
        r = resposta.resultado;
      } else {
        r = resolverTeste(regras, pedido);
      }
      setResultado(r);
      aoRolar(r);
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(30);
      if (fisico) setDadosDigitados(Array.from({ length: quantidade }, () => ""));
    } catch (e) {
      setErro(e instanceof ErroExpressao ? e.message : rolarNoServidor ? "Sem conexão com o servidor. Tente de novo." : "Não foi possível rolar.");
    }
  }

  const anteriores = historico.filter((h) => h !== resultado).slice(0, 5);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="presentation">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={aoFechar} aria-hidden />
      <section
        role="dialog"
        aria-modal="true"
        aria-label={`Rolar ${rotulo}`}
        className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-borda-forte bg-painel p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl sm:max-w-md sm:rounded-3xl"
      >
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-borda-forte sm:hidden" aria-hidden />
        <header className="mb-4 flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-destaque/20 text-destaque-forte">
            <Dices className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-titulo text-xl font-semibold">{rotulo}</h2>
            <p className="font-mono text-sm text-texto-suave">{descreverTeste(regras, atributo, modificador)}</p>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            className="flex h-10 w-10 items-center justify-center rounded-full text-texto-suave hover:bg-painel-elevado"
            aria-label="Fechar"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </header>

        <div className="space-y-4">
          {regras.vantagem && (
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-borda bg-fundo/60 p-1" role="radiogroup" aria-label="Modo">
              {(["normal", "vantagem", "desvantagem"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={modo === m}
                  onClick={() => trocarModo(m)}
                  className={`min-h-10 rounded-lg text-sm capitalize ${modo === m ? "bg-destaque text-destaque-texto" : "text-texto-suave"}`}
                >
                  {m}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-texto-suave">Modificador</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-painel-elevado"
                onClick={() => setModificador((m) => m - 1)}
                aria-label="Diminuir modificador"
              >
                <Minus className="h-4 w-4" aria-hidden />
              </button>
              <input
                type="number"
                inputMode="numeric"
                className="campo w-20 text-center"
                value={modificador}
                onChange={(e) => setModificador(Number(e.target.value) || 0)}
                aria-label="Modificador"
              />
              <button
                type="button"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-painel-elevado"
                onClick={() => setModificador((m) => m + 1)}
                aria-label="Aumentar modificador"
              >
                <Plus className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>

          {regras.dadoFisico && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-borda bg-fundo/60 p-1" role="radiogroup" aria-label="Origem do dado">
                {[
                  { v: false, t: "Sortear aqui" },
                  { v: true, t: "Dado da mesa" },
                ].map((o) => (
                  <button
                    key={o.t}
                    type="button"
                    role="radio"
                    aria-checked={fisico === o.v}
                    onClick={() => setFisico(o.v)}
                    className={`min-h-10 rounded-lg text-sm ${fisico === o.v ? "bg-destaque text-destaque-texto" : "text-texto-suave"}`}
                  >
                    {o.t}
                  </button>
                ))}
              </div>
              {fisico && (
                <div className="flex gap-2">
                  {dadosDigitados.map((valor, i) => (
                    <input
                      key={i}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={regras.dado}
                      placeholder={`1 a ${regras.dado}`}
                      aria-label={`Dado ${i + 1}`}
                      className="campo text-center text-lg"
                      value={valor}
                      autoFocus={i === 0}
                      onChange={(e) => setDadosDigitados((d) => d.map((x, j) => (j === i ? e.target.value : x)))}
                      onKeyDown={(e) => e.key === "Enter" && rolar()}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {regras.cadencia.ativo && regras.modo === "somar" && cadencia > 0 && (
            <p className="flex items-center gap-2 rounded-xl border border-aviso/40 bg-aviso/10 px-3 py-2 text-sm text-aviso">
              <Sparkles className="h-4 w-4" aria-hidden /> Cadência: +{cadencia} nesta rolagem
            </p>
          )}

          {erro && (
            <p role="alert" className="text-sm text-perigo">
              {erro}
            </p>
          )}

          <button ref={botaoRolar} type="button" onClick={rolar} disabled={enviando} className="botao w-full py-4 text-lg disabled:opacity-70">
            <Dices className="h-5 w-5" aria-hidden /> Rolar
          </button>

          {resultado && <CartaoResultado r={resultado} destaque />}

          {anteriores.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs uppercase tracking-wider text-texto-apagado">Rolagens anteriores</h3>
              {anteriores.map((r) => (
                <CartaoResultado key={r.feitoEm} r={r} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export function CartaoResultado({ r, destaque = false }: { r: ResultadoResolvido; destaque?: boolean }) {
  const cor = r.sucesso === true ? "text-sucesso" : r.sucesso === false ? "text-perigo" : "text-texto";
  return (
    <div
      role={destaque ? "status" : undefined}
      aria-live={destaque ? "polite" : undefined}
      className={`rounded-2xl border ${destaque ? "border-destaque bg-destaque/10 p-4" : "border-borda bg-fundo/40 px-3 py-2"}`}
    >
      <div className="flex items-center gap-3">
        <span className={`font-titulo font-bold tabular-nums ${destaque ? "text-5xl" : "text-2xl"} ${cor}`}>{r.total}</span>
        <div className="min-w-0 flex-1 text-sm">
          {!destaque && <p className="truncate font-semibold">{r.rotulo}</p>}
          {r.leitura.faixa && <p className={destaque ? "text-lg font-semibold" : "text-texto-suave"}>{r.leitura.faixa}</p>}
          {r.sucesso !== null && <p className={`font-semibold ${cor}`}>{r.sucesso ? "Sucesso" : "Falha"}</p>}
          <p className="text-xs text-texto-apagado">
            {r.teste.dados.length > 1 ? `dados ${r.teste.dados.join(" e ")}, vale ${r.teste.escolhido}` : `dado ${r.teste.escolhido}`}
            {r.regra === "somar" && r.atributo !== null && ` + ${r.atributo}`}
            {r.modificador !== 0 && ` ${r.modificador > 0 ? "+" : "−"} ${Math.abs(r.modificador)}`}
            {r.cadenciaAplicada > 0 && ` + ${r.cadenciaAplicada} cadência`}
            {r.alvo !== null && ` (alvo ${r.alvo})`}
            {r.teste.fisico && " · dado da mesa"}
            {r.teste.modo !== "normal" && ` · ${r.teste.modo}`}
          </p>
        </div>
      </div>
      {r.leitura.especiais.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {r.leitura.especiais.map((e) => (
            <span key={e} className="rounded-full border border-aviso/50 bg-aviso/10 px-2.5 py-0.5 text-xs font-semibold text-aviso">
              ★ {e}
            </span>
          ))}
        </div>
      )}
      {destaque && r.proximaCadencia > 0 && (
        <p className="mt-2 text-xs text-aviso">Próxima rolagem com cadência +{r.proximaCadencia}</p>
      )}
    </div>
  );
}
