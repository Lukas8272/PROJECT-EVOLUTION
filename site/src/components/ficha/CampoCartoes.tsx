"use client";

import { ChevronDown, Copy, Dices, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState, type CSSProperties } from "react";
import { avaliar, ErroExpressao, type ResultadoExpressao } from "@/lib/dados/expressao";
import { variaveisDaFicha } from "@/lib/sistemas/calculos";
import { formulaDoCartao, lerCartoes, tituloDoCartao } from "@/lib/sistemas/cartoes";
import { novoId, type BlocoDe, type CampoCartao, type Definicao, type ItemCartao, type ValorCampo, type ValoresFicha } from "@/lib/sistemas/definicao";

const LIMITE_CARTOES = 100;

/**
 * Cartões repetíveis (habilidades, armas, magias…): o mestre define os campos no construtor
 * e o jogador cria quantos cartões quiser. O que tem fórmula ganha um botão de rolar.
 */
export function CampoCartoes({
  bloco,
  valor,
  valores,
  definicao,
  travado,
  mudar,
  ajuda,
}: {
  bloco: BlocoDe<"cartoes">;
  valor: ValorCampo;
  valores: ValoresFicha;
  definicao?: Definicao;
  travado: boolean;
  mudar: (chave: string, valor: ValorCampo) => void;
  ajuda: React.ReactNode;
}) {
  const cartoes = lerCartoes(valor);
  const [aberto, setAberto] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<string | null>(null);
  const [resultados, setResultados] = useState<Record<string, ResultadoExpressao | { erro: string }>>({});
  const campoEscolha = bloco.campos.find((c) => c.tipo === "escolha" && c.opcoes.length > 0);
  const campoDescricao = bloco.campos.find((c) => c.tipo === "texto_longo");
  const definir = (lista: ItemCartao[]) => mudar(bloco.chave, lista);
  const mudarCampo = (id: string, chave: string, v: string | number) =>
    definir(cartoes.map((c) => (c.id === id ? { ...c, valores: { ...c.valores, [chave]: v } } : c)));

  const termo = busca.trim().toLocaleLowerCase("pt-BR");
  const visiveis = useMemo(
    () =>
      cartoes.filter((c) => {
        if (filtro && campoEscolha && c.valores[campoEscolha.chave] !== filtro) return false;
        if (!termo) return true;
        return Object.values(c.valores).some((v) => String(v).toLocaleLowerCase("pt-BR").includes(termo));
      }),
    [cartoes, filtro, campoEscolha, termo],
  );

  function adicionar() {
    if (cartoes.length >= LIMITE_CARTOES) return;
    const novo: ItemCartao = { id: novoId(), valores: filtro && campoEscolha ? { [campoEscolha.chave]: filtro } : {} };
    definir([...cartoes, novo]);
    setAberto(novo.id);
    setBusca("");
  }

  function rolar(c: ItemCartao) {
    const formula = formulaDoCartao(bloco, c);
    if (!formula) return;
    try {
      const r = avaliar(formula, definicao ? variaveisDaFicha(definicao, valores) : {});
      setResultados((x) => ({ ...x, [c.id]: r }));
    } catch (e) {
      setResultados((x) => ({ ...x, [c.id]: { erro: e instanceof ErroExpressao ? e.message : "Fórmula inválida." } }));
    }
  }

  const chip = (ativo: boolean) =>
    `shrink-0 rounded-md border px-2 py-1 text-xs transition ${ativo ? "border-destaque bg-destaque/20 text-texto" : "border-borda text-texto-suave hover:text-texto"}`;

  return (
    <div className="cartao-rpg cartao-moldura flex h-full flex-col p-3" style={{ "--acento": "var(--acento-bloco, var(--magenta))" } as CSSProperties}>
      <div className="mb-2 flex items-center gap-2">
        <h3 className="faixa-rpg" style={{ "--acento": "var(--acento-bloco, var(--magenta))" } as CSSProperties}>
          {bloco.rotulo}
        </h3>
        <span className="ml-auto text-xs text-texto-apagado">{cartoes.length}</span>
      </div>
      {ajuda}
      {cartoes.length > 3 && (
        <label className="relative mb-2 block" data-sem-selecao>
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-texto-apagado" aria-hidden />
          <input type="search" className="campo py-2 pl-8 text-sm" placeholder={`Buscar em ${bloco.rotulo.toLocaleLowerCase("pt-BR")}…`} value={busca} onChange={(e) => setBusca(e.target.value)} aria-label={`Buscar em ${bloco.rotulo}`} />
        </label>
      )}
      {campoEscolha && (
        <div className="mb-2 flex gap-1 overflow-x-auto pb-1" data-sem-selecao>
          <button type="button" className={chip(filtro === null)} aria-pressed={filtro === null} onClick={() => setFiltro(null)}>
            Todos
          </button>
          {campoEscolha.opcoes.map((o) => (
            <button key={o} type="button" className={chip(filtro === o)} aria-pressed={filtro === o} onClick={() => setFiltro(filtro === o ? null : o)}>
              {o}
            </button>
          ))}
        </div>
      )}

      <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
        {visiveis.length === 0 && (
          <li className="py-4 text-center text-sm text-texto-apagado">{cartoes.length ? "Nada encontrado." : "Nenhum cartão ainda."}</li>
        )}
        {visiveis.map((c) => {
          const expandido = aberto === c.id;
          const formula = formulaDoCartao(bloco, c);
          const categoria = campoEscolha ? c.valores[campoEscolha.chave] : undefined;
          const desc = campoDescricao ? c.valores[campoDescricao.chave] : undefined;
          const r = resultados[c.id];
          return (
            <li key={c.id} className="rounded-lg border border-borda bg-fundo/60">
              <div className="flex items-start gap-2 p-2">
                <button
                  type="button"
                  data-sem-selecao
                  onClick={() => setAberto(expandido ? null : c.id)}
                  aria-expanded={expandido}
                  className="flex min-w-0 flex-1 items-start gap-1.5 text-left"
                >
                  <ChevronDown className={`mt-0.5 h-4 w-4 shrink-0 text-texto-apagado transition ${expandido ? "" : "-rotate-90"}`} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{tituloDoCartao(bloco, c)}</span>
                    <span className="flex flex-wrap items-center gap-x-2 text-[11px] text-texto-apagado">
                      {categoria && <span className="text-magenta">{categoria}</span>}
                      {formula && <span className="font-mono">{formula}</span>}
                    </span>
                    {!expandido && typeof desc === "string" && desc && <span className="mt-0.5 line-clamp-2 block text-xs text-texto-suave">{desc}</span>}
                  </span>
                </button>
                {formula && (
                  <button
                    type="button"
                    data-sem-selecao
                    onClick={() => rolar(c)}
                    className="flex h-9 shrink-0 items-center gap-1 rounded-md border border-destaque/60 bg-destaque/15 px-2 text-xs font-semibold hover:bg-destaque/30"
                    aria-label={`Rolar ${tituloDoCartao(bloco, c)}`}
                  >
                    <Dices className="h-4 w-4" aria-hidden /> Rolar
                  </button>
                )}
              </div>
              {r && (
                <p className="border-t border-borda px-2 py-1.5 text-xs" aria-live="polite">
                  {"erro" in r ? (
                    <span className="text-perigo">{r.erro}</span>
                  ) : (
                    <>
                      <strong className="font-titulo text-lg text-texto">{r.total}</strong>{" "}
                      <span className="text-texto-apagado">{r.dados.map((d) => `${d.expressao} [${d.resultados.join(", ")}]`).join(" · ")}</span>
                    </>
                  )}
                </p>
              )}
              {expandido && (
                <div className="space-y-2 border-t border-borda p-2" data-sem-selecao>
                  {bloco.campos.map((campo) => (
                    <CampoDoCartao key={campo.id} campo={campo} valor={c.valores[campo.chave]} travado={travado} aoMudar={(v) => mudarCampo(c.id, campo.chave, v)} />
                  ))}
                  {!travado && (
                    <div className="flex gap-3 pt-1">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-xs text-texto-suave hover:text-texto"
                        disabled={cartoes.length >= LIMITE_CARTOES}
                        onClick={() => {
                          const copia = { id: novoId(), valores: { ...c.valores } };
                          definir([...cartoes, copia]);
                          setAberto(copia.id);
                        }}
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden /> Duplicar
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-xs text-perigo"
                        onClick={() => {
                          if (confirm(`Apagar "${tituloDoCartao(bloco, c)}"?`)) definir(cartoes.filter((x) => x.id !== c.id));
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden /> Apagar
                      </button>
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!travado && (
        <button type="button" className="botao-secundario mt-2 py-1.5 text-sm" onClick={adicionar} data-sem-selecao disabled={cartoes.length >= LIMITE_CARTOES}>
          <Plus className="h-4 w-4" aria-hidden /> Cartão
        </button>
      )}
    </div>
  );
}

function CampoDoCartao({ campo, valor, travado, aoMudar }: { campo: CampoCartao; valor: string | number | undefined; travado: boolean; aoMudar: (v: string | number) => void }) {
  const rotulo = <span className="mb-1 block text-[11px] text-texto-suave">{campo.rotulo}</span>;
  switch (campo.tipo) {
    case "texto_longo":
      return (
        <label className="block">
          {rotulo}
          <textarea className="campo min-h-20 resize-y py-1.5 text-sm" value={String(valor ?? "")} maxLength={2000} disabled={travado} onChange={(e) => aoMudar(e.target.value)} />
        </label>
      );
    case "numero":
      return (
        <label className="block">
          {rotulo}
          <input type="number" className="campo py-1.5 text-sm" value={typeof valor === "number" ? valor : ""} disabled={travado} onChange={(e) => aoMudar(Number(e.target.value) || 0)} />
        </label>
      );
    case "escolha":
      return (
        <label className="block">
          {rotulo}
          <select className="campo py-1.5 text-sm" value={String(valor ?? "")} disabled={travado} onChange={(e) => aoMudar(e.target.value)}>
            <option value="">—</option>
            {campo.opcoes.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </label>
      );
    case "formula":
      return (
        <label className="block">
          {rotulo}
          <input className="campo py-1.5 font-mono text-sm" placeholder="2d6 + forca" value={String(valor ?? "")} maxLength={200} disabled={travado} onChange={(e) => aoMudar(e.target.value)} />
        </label>
      );
    default:
      return (
        <label className="block">
          {rotulo}
          <input className="campo py-1.5 text-sm" value={String(valor ?? "")} maxLength={200} disabled={travado} onChange={(e) => aoMudar(e.target.value)} />
        </label>
      );
  }
}
