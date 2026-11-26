"use client";

import { ArrowDown, ArrowUp, ChevronDown, Dices, Plus, Trash2 } from "lucide-react";
import {
  chaveUnica,
  gerarChave,
  novoAtributo,
  type BlocoDe,
  type Bloco,
  type ItemAtributo,
  type Regras,
} from "@/lib/sistemas/definicao";
import { Alternador, BotaoIcone } from "./controles";

const DADOS_COMUNS = [4, 6, 8, 10, 12, 20, 100];

/** Painel com as regras de rolagem do sistema inteiro (vale para todos os atributos). */
export function PainelRegras({ regras, mudar }: { regras: Regras; mudar: (patch: Partial<Regras>) => void }) {
  const resumo = `d${regras.dado} · ${regras.modo === "somar" ? "soma o atributo" : "rolar abaixo do atributo"}${
    regras.faixas.length ? ` · ${regras.faixas.length} faixas` : ""
  }${regras.cadencia.ativo ? " · cadência" : ""}`;

  return (
    <details className="painel group/regras">
      <summary className="flex cursor-pointer list-none items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-destaque/20 text-destaque-forte">
          <Dices className="h-4 w-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="rotulo-secao block">Regras de rolagem</span>
          <span className="block truncate text-xs text-texto-apagado">{resumo}</span>
        </span>
        <ChevronDown className="h-4 w-4 text-texto-apagado transition group-open/regras:rotate-180" aria-hidden />
      </summary>

      <div className="mt-5 space-y-5">
        {/* Dado principal */}
        <div className="space-y-2">
          <span className="text-xs text-texto-suave">Dado dos testes</span>
          <div className="flex flex-wrap items-center gap-2">
            {DADOS_COMUNS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => mudar({ dado: d })}
                aria-pressed={regras.dado === d}
                className={`min-h-10 min-w-12 rounded-xl border px-2 text-sm ${
                  regras.dado === d ? "border-destaque bg-destaque text-destaque-texto" : "border-borda text-texto-suave"
                }`}
              >
                d{d}
              </button>
            ))}
            <label className="flex items-center gap-1 text-sm text-texto-suave">
              outro: d
              <input
                type="number"
                min={2}
                max={1000}
                className="campo w-20 py-2"
                value={regras.dado}
                onChange={(e) => mudar({ dado: Math.min(1000, Math.max(2, Number(e.target.value) || 2)) })}
                aria-label="Número de lados do dado"
              />
            </label>
          </div>
        </div>

        {/* Como o atributo entra */}
        <div className="space-y-2">
          <span className="text-xs text-texto-suave">Como o atributo entra no teste</span>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { v: "somar" as const, t: "Somar ao dado", d: "dado + atributo; quanto maior, melhor (Metrish, D&D)" },
              { v: "abaixo" as const, t: "Rolar abaixo", d: "sucesso se o dado ≤ atributo (Call of Cthulhu)" },
            ].map((o) => (
              <button
                key={o.v}
                type="button"
                onClick={() => mudar({ modo: o.v })}
                aria-pressed={regras.modo === o.v}
                className={`rounded-xl border p-3 text-left ${
                  regras.modo === o.v ? "border-destaque bg-destaque/15" : "border-borda"
                }`}
              >
                <span className="block text-sm font-semibold">{o.t}</span>
                <span className="block text-xs text-texto-apagado">{o.d}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Alternador ativo={regras.vantagem} onClick={() => mudar({ vantagem: !regras.vantagem })}>
            Vantagem e desvantagem
          </Alternador>
          <Alternador ativo={regras.dadoFisico} onClick={() => mudar({ dadoFisico: !regras.dadoFisico })}>
            Aceitar dado da mesa
          </Alternador>
        </div>

        {/* Faixas de leitura */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-texto-suave">Faixas de leitura (ex.: 60–70 = Bom)</span>
            <span className="ml-auto text-xs text-texto-apagado">comparar com</span>
            <select
              className="campo w-auto py-1.5 text-sm"
              value={regras.faixasLeem}
              onChange={(e) => mudar({ faixasLeem: e.target.value as Regras["faixasLeem"] })}
              aria-label="As faixas leem o dado ou o total"
            >
              <option value="total">o total</option>
              <option value="dado">só o dado</option>
            </select>
          </div>
          {regras.faixas.map((f, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="number"
                className="campo w-20 py-2 text-center"
                value={f.min}
                aria-label="De"
                onChange={(e) => mudar({ faixas: regras.faixas.map((x, j) => (j === i ? { ...x, min: Number(e.target.value) } : x)) })}
              />
              <span className="text-texto-apagado">a</span>
              <input
                type="number"
                className="campo w-20 py-2 text-center"
                value={f.max}
                aria-label="Até"
                onChange={(e) => mudar({ faixas: regras.faixas.map((x, j) => (j === i ? { ...x, max: Number(e.target.value) } : x)) })}
              />
              <input
                className="campo min-w-0 flex-1 py-2"
                value={f.rotulo}
                maxLength={40}
                placeholder="Bom"
                aria-label="Nome da faixa"
                onChange={(e) => mudar({ faixas: regras.faixas.map((x, j) => (j === i ? { ...x, rotulo: e.target.value } : x)) })}
              />
              <BotaoIcone icone={Trash2} rotulo="Apagar faixa" perigo onClick={() => mudar({ faixas: regras.faixas.filter((_, j) => j !== i) })} />
            </div>
          ))}
          <button
            type="button"
            className="botao-secundario py-2 text-sm"
            onClick={() => {
              const ultima = regras.faixas.at(-1);
              const inicio = ultima ? ultima.max + 1 : 1;
              mudar({ faixas: [...regras.faixas, { min: inicio, max: Math.min(regras.dado, inicio + 9), rotulo: "Nova faixa" }] });
            }}
          >
            <Plus className="h-4 w-4" aria-hidden /> Faixa
          </button>
        </div>

        {/* Valores especiais */}
        <div className="space-y-2">
          <span className="text-xs text-texto-suave">Valores especiais (ex.: 20 natural = crítico; 69 no total = efetividade máxima)</span>
          {regras.especiais.map((e, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <input
                type="number"
                className="campo w-20 py-2 text-center"
                value={e.valor}
                aria-label="Valor"
                onChange={(ev) =>
                  mudar({ especiais: regras.especiais.map((x, j) => (j === i ? { ...x, valor: Number(ev.target.value) } : x)) })
                }
              />
              <select
                className="campo w-auto py-2 text-sm"
                value={e.natural ? "dado" : "total"}
                aria-label="Comparar com"
                onChange={(ev) =>
                  mudar({ especiais: regras.especiais.map((x, j) => (j === i ? { ...x, natural: ev.target.value === "dado" } : x)) })
                }
              >
                <option value="dado">no dado</option>
                <option value="total">no total</option>
              </select>
              <input
                className="campo min-w-0 flex-1 py-2"
                value={e.rotulo}
                maxLength={60}
                placeholder="Crítico"
                aria-label="Descrição"
                onChange={(ev) =>
                  mudar({ especiais: regras.especiais.map((x, j) => (j === i ? { ...x, rotulo: ev.target.value } : x)) })
                }
              />
              <BotaoIcone
                icone={Trash2}
                rotulo="Apagar valor especial"
                perigo
                onClick={() => mudar({ especiais: regras.especiais.filter((_, j) => j !== i) })}
              />
            </div>
          ))}
          <button
            type="button"
            className="botao-secundario py-2 text-sm"
            onClick={() => mudar({ especiais: [...regras.especiais, { valor: regras.dado, rotulo: "Crítico", natural: true }] })}
          >
            <Plus className="h-4 w-4" aria-hidden /> Valor especial
          </button>
        </div>

        {/* Iniciativa */}
        <label className="block space-y-1.5">
          <span className="text-xs text-texto-suave">Iniciativa no combate (fórmula, opcional)</span>
          <input
            className="campo font-mono text-sm"
            value={regras.iniciativa}
            maxLength={200}
            placeholder="1d20 + agilidade"
            onChange={(e) => mudar({ iniciativa: e.target.value })}
          />
          <span className="block text-xs text-texto-apagado">
            Usa os nomes dos campos da ficha. Vazio: o mestre digita a iniciativa de cada um no mapa.
          </span>
        </label>

        {/* Cadência */}
        {regras.modo === "somar" && (
          <div className="space-y-2">
            <Alternador
              ativo={regras.cadencia.ativo}
              onClick={() => mudar({ cadencia: { ...regras.cadencia, ativo: !regras.cadencia.ativo } })}
            >
              Bônus acumulativo (cadência)
            </Alternador>
            {regras.cadencia.ativo && (
              <p className="flex flex-wrap items-center gap-2 text-sm text-texto-suave">
                Cada resultado acima de
                <input
                  type="number"
                  className="campo w-20 py-1.5 text-center"
                  value={regras.cadencia.limite}
                  aria-label="Limite da cadência"
                  onChange={(e) => mudar({ cadencia: { ...regras.cadencia, limite: Number(e.target.value) } })}
                />
                soma
                <input
                  type="number"
                  className="campo w-20 py-1.5 text-center"
                  value={regras.cadencia.passo}
                  aria-label="Bônus da cadência"
                  onChange={(e) => mudar({ cadencia: { ...regras.cadencia, passo: Number(e.target.value) } })}
                />
                à próxima rolagem; um resultado abaixo zera.
              </p>
            )}
          </div>
        )}
      </div>
    </details>
  );
}

/** Configuração de um grupo de atributos ou de perícias: a lista, as categorias (perícias) e os limites. */
export function ConfigAtributos({
  bloco,
  mudar,
  chavesOutras,
  numeroOuNulo,
}: {
  bloco: BlocoDe<"atributos" | "pericias">;
  mudar: (patch: Partial<Bloco>) => void;
  chavesOutras: string[];
  numeroOuNulo: (v: string) => number | null;
}) {
  const doGrupo = new Set(bloco.itens.map((i) => i.chave));
  // Chaves de fora do grupo + a chave do próprio bloco: um atributo não pode repetir nenhuma delas.
  const fora = [...chavesOutras.filter((c) => !doGrupo.has(c)), bloco.chave];
  const outrasPara = (item: ItemAtributo) => [...fora, ...bloco.itens.filter((i) => i.id !== item.id).map((i) => i.chave)];

  const mudarItens = (itens: ItemAtributo[]) => mudar({ itens } as Partial<Bloco>);
  const pericias = bloco.tipo === "pericias";
  const nomeItem = pericias ? "perícia" : "atributo";
  const limite = pericias ? 120 : 40;

  function renomear(item: ItemAtributo, rotulo: string) {
    const outras = outrasPara(item);
    const seguia = item.chave === chaveUnica(gerarChave(item.rotulo), outras);
    mudarItens(
      bloco.itens.map((i) => (i.id === item.id ? { ...i, rotulo, ...(seguia ? { chave: chaveUnica(gerarChave(rotulo), outras) } : {}) } : i)),
    );
  }

  function mover(indice: number, passo: -1 | 1) {
    const j = indice + passo;
    if (j < 0 || j >= bloco.itens.length) return;
    const itens = [...bloco.itens];
    [itens[indice], itens[j]] = [itens[j], itens[indice]];
    mudarItens(itens);
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <span className="text-xs text-texto-suave">{pericias ? "Perícias da lista" : "Atributos do grupo"}</span>
        {bloco.itens.map((item, i) => {
          const repetida = outrasPara(item).includes(item.chave);
          return (
            <div key={item.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-borda bg-fundo/40 p-2">
              <input
                className="campo min-w-0 flex-1 py-2"
                value={item.rotulo}
                maxLength={40}
                aria-label={`Nome da ${nomeItem}`}
                onFocus={(e) => e.target.select()}
                onChange={(e) => renomear(item, e.target.value)}
              />
              <input
                className={`campo w-36 py-2 font-mono text-xs ${repetida ? "border-perigo" : ""}`}
                value={item.chave}
                maxLength={40}
                aria-label={`Nome de ${item.rotulo} nas fórmulas`}
                title="Nome nas fórmulas"
                onChange={(e) =>
                  mudarItens(
                    bloco.itens.map((x) => (x.id === item.id ? { ...x, chave: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "_") } : x)),
                  )
                }
              />
              {pericias && (
                <input
                  className="campo w-28 py-2 text-xs"
                  value={item.categoria}
                  maxLength={40}
                  placeholder="Categoria"
                  aria-label={`Categoria de ${item.rotulo}`}
                  onChange={(e) => mudarItens(bloco.itens.map((x) => (x.id === item.id ? { ...x, categoria: e.target.value } : x)))}
                />
              )}
              <span className="flex gap-1">
                <BotaoIcone icone={ArrowUp} rotulo={`Subir ${item.rotulo}`} onClick={() => mover(i, -1)} desativado={i === 0} />
                <BotaoIcone
                  icone={ArrowDown}
                  rotulo={`Descer ${item.rotulo}`}
                  onClick={() => mover(i, 1)}
                  desativado={i === bloco.itens.length - 1}
                />
                <BotaoIcone
                  icone={Trash2}
                  rotulo={`Apagar ${item.rotulo}`}
                  perigo
                  desativado={bloco.itens.length === 1}
                  onClick={() => mudarItens(bloco.itens.filter((x) => x.id !== item.id))}
                />
              </span>
              {repetida && <span className="w-full text-xs text-perigo">Outro campo já usa esse nome nas fórmulas.</span>}
            </div>
          );
        })}
        <button
          type="button"
          className="botao-secundario py-2 text-sm"
          disabled={bloco.itens.length >= limite}
          onClick={() => mudarItens([...bloco.itens, novoAtributo(pericias ? "Nova perícia" : "Novo atributo", [...fora, ...doGrupo])])}
        >
          <Plus className="h-4 w-4" aria-hidden /> {pericias ? "Perícia" : "Atributo"}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <label className="block space-y-1.5">
          <span className="text-xs text-texto-suave">Valor inicial</span>
          <input
            type="number"
            className="campo"
            value={bloco.padrao}
            onChange={(e) => mudar({ padrao: Number(e.target.value) || 0 } as Partial<Bloco>)}
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs text-texto-suave">Mínimo</span>
          <input
            type="number"
            className="campo"
            value={bloco.min ?? ""}
            placeholder="sem"
            onChange={(e) => mudar({ min: numeroOuNulo(e.target.value) } as Partial<Bloco>)}
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs text-texto-suave">Máximo</span>
          <input
            type="number"
            className="campo"
            value={bloco.max ?? ""}
            placeholder="sem"
            onChange={(e) => mudar({ max: numeroOuNulo(e.target.value) } as Partial<Bloco>)}
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <Alternador ativo={bloco.rolavel} onClick={() => mudar({ rolavel: !bloco.rolavel } as Partial<Bloco>)}>
          Tocar no {nomeItem} rola o dado
        </Alternador>
        <Alternador ativo={bloco.bonus} onClick={() => mudar({ bonus: !bloco.bonus } as Partial<Bloco>)}>
          Base + Bônus = Total
        </Alternador>
        {bloco.bonus && (
          <Alternador ativo={bloco.bonusSoMestre} onClick={() => mudar({ bonusSoMestre: !bloco.bonusSoMestre } as Partial<Bloco>)}>
            Só o mestre muda o bônus
          </Alternador>
        )}
      </div>
      {bloco.bonus && (
        <p className="text-xs text-texto-apagado">
          O total (base + bônus) é o que vale nas rolagens e nas fórmulas. Use o bônus para classe, emblemas, itens…
        </p>
      )}
    </div>
  );
}
