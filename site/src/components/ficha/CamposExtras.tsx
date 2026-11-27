"use client";

import { ChevronDown, Dices, Minus, Plus, Search, Trash2, X, Zap } from "lucide-react";
import { useMemo, useState, type CSSProperties } from "react";
import { chaveBonus } from "@/lib/sistemas/calculos";
import { useRolarFormula, type ResultadoFormula } from "./rolagemServidor";
import { LinhaBonus } from "./LinhaBonus";
import {
  alvosDeAcao,
  aplicarAcao,
  novoId,
  type BlocoDe,
  type Definicao,
  type ItemInventario,
  type ValorCampo,
  type ValoresFicha,
} from "@/lib/sistemas/definicao";

type Mudar = (chave: string, valor: ValorCampo) => void;

/** Cabeçalho comum dos cartões: faixa com o nome + cadeado do mestre. */
function Cabecalho({ rotulo, acento, extra }: { rotulo: string; acento: string; extra?: React.ReactNode }) {
  return (
    <div className="mb-2 flex items-center gap-2">
      <h3 className="faixa-rpg" style={estiloCartao(acento)}>
        {rotulo}
      </h3>
      {extra}
    </div>
  );
}

/** A cor escolhida pelo jogador (--acento-bloco) vence a cor padrão do tipo de campo. */
const estiloCartao = (acento: string) => ({ "--acento": `var(--acento-bloco, ${acento})` }) as CSSProperties;

// ---------- Perícias ----------

type Ordem = "padrao" | "az" | "za" | "maior";
const ORDENS: { valor: Ordem; texto: string }[] = [
  { valor: "padrao", texto: "Padrão" },
  { valor: "az", texto: "A–Z" },
  { valor: "za", texto: "Z–A" },
  { valor: "maior", texto: "Maior valor" },
];

export function CampoPericias({
  bloco,
  valores,
  travado,
  mudar,
  sufixoId,
  aoRolar,
  ajuda,
  bonusTravado = true,
}: {
  bloco: BlocoDe<"pericias">;
  valores: ValoresFicha;
  travado: boolean;
  mudar: Mudar;
  sufixoId: string;
  aoRolar?: (rotulo: string, atributo: number | null) => void;
  ajuda: React.ReactNode;
  bonusTravado?: boolean;
}) {
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<Ordem>("padrao");
  const [categoria, setCategoria] = useState<string | null>(null);
  const baseDe = (chave: string) => {
    const v = valores[chave];
    return typeof v === "number" ? v : bloco.padrao;
  };
  const bonusDe = (chave: string) => {
    const v = valores[chaveBonus(chave)];
    return bloco.bonus && typeof v === "number" ? v : 0;
  };
  // Total (base + bônus): é o que vale para ordenar e rolar.
  const valorDe = (chave: string) => baseDe(chave) + bonusDe(chave);
  const limitar = (n: number) => Math.min(bloco.max ?? Infinity, Math.max(bloco.min ?? -Infinity, n));
  const categorias = useMemo(() => [...new Set(bloco.itens.map((i) => i.categoria).filter(Boolean))], [bloco.itens]);

  const termo = busca.trim().toLocaleLowerCase("pt-BR");
  const visiveis = bloco.itens
    .filter((i) => !termo || i.rotulo.toLocaleLowerCase("pt-BR").includes(termo))
    .filter((i) => !categoria || i.categoria === categoria);
  if (ordem === "az") visiveis.sort((a, b) => a.rotulo.localeCompare(b.rotulo, "pt-BR"));
  if (ordem === "za") visiveis.sort((a, b) => b.rotulo.localeCompare(a.rotulo, "pt-BR"));
  if (ordem === "maior") visiveis.sort((a, b) => valorDe(b.chave) - valorDe(a.chave));

  const chip = (ativo: boolean) =>
    `shrink-0 rounded-md border px-2 py-1 text-[11px] uppercase tracking-wide transition ${
      ativo ? "border-magenta bg-magenta/20 text-texto" : "border-borda text-texto-suave hover:text-texto"
    }`;

  return (
    <div className="cartao-rpg cartao-moldura flex h-full flex-col p-3" style={estiloCartao("var(--magenta)")}>
      <Cabecalho rotulo={bloco.rotulo} acento="var(--magenta)" />
      {ajuda}
      <label className="relative mb-2 block">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-texto-apagado" aria-hidden />
        <input
          type="search"
          className="campo py-2 pl-8 text-sm"
          placeholder={`Buscar em ${bloco.rotulo.toLocaleLowerCase("pt-BR")}…`}
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          aria-label={`Buscar em ${bloco.rotulo}`}
          data-sem-selecao
        />
      </label>
      <div className="mb-2 flex gap-1 overflow-x-auto pb-1" data-sem-selecao>
        {ORDENS.map((o) => (
          <button key={o.valor} type="button" className={chip(ordem === o.valor)} aria-pressed={ordem === o.valor} onClick={() => setOrdem(o.valor)}>
            {o.texto}
          </button>
        ))}
      </div>
      {categorias.length > 0 && (
        <div className="mb-2 flex gap-1 overflow-x-auto pb-1" data-sem-selecao>
          <button type="button" className={chip(categoria === null)} aria-pressed={categoria === null} onClick={() => setCategoria(null)}>
            Todas
          </button>
          {categorias.map((c) => (
            <button key={c} type="button" className={chip(categoria === c)} aria-pressed={categoria === c} onClick={() => setCategoria(c)}>
              {c}
            </button>
          ))}
        </div>
      )}
      <ul className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
        {visiveis.length === 0 && <li className="py-4 text-center text-sm text-texto-apagado">Nada encontrado.</li>}
        {visiveis.map((item) => {
          const valor = valorDe(item.chave);
          const idCampo = `per-${item.id}${sufixoId ? `-${sufixoId}` : ""}`;
          if (bloco.bonus) {
            return (
              <li key={item.id}>
                <LinhaBonus
                  rotulo={item.rotulo}
                  base={baseDe(item.chave)}
                  bonus={bonusDe(item.chave)}
                  travado={travado}
                  bonusTravado={bonusTravado}
                  aoBase={(n) => mudar(item.chave, limitar(n))}
                  aoBonus={(n) => mudar(chaveBonus(item.chave), n)}
                  aoRolar={bloco.rolavel && aoRolar ? () => aoRolar(item.rotulo, valor) : undefined}
                  idCampo={idCampo}
                  corIcone="text-magenta"
                />
              </li>
            );
          }
          return (
            <li key={item.id} className="flex h-11 items-stretch overflow-hidden rounded-md border border-borda bg-fundo/60">
              {bloco.rolavel && aoRolar ? (
                <button
                  type="button"
                  data-sem-selecao
                  onClick={() => aoRolar(item.rotulo, valor)}
                  className="flex min-w-0 flex-1 items-center gap-2 px-2.5 text-left transition hover:bg-magenta/15"
                  aria-label={`Rolar ${item.rotulo} (${valor})`}
                >
                  <Dices className="h-4 w-4 shrink-0 text-magenta" aria-hidden />
                  <span className="truncate text-sm">{item.rotulo}</span>
                  {item.categoria && <span className="ml-auto hidden shrink-0 text-[10px] text-texto-apagado @sm:inline">{item.categoria}</span>}
                </button>
              ) : (
                <label htmlFor={idCampo} className="flex min-w-0 flex-1 items-center px-2.5 text-sm">
                  <span className="truncate">{item.rotulo}</span>
                </label>
              )}
              <input
                id={idCampo}
                type="number"
                inputMode="numeric"
                aria-label={`Valor de ${item.rotulo}`}
                className="w-14 shrink-0 border-l border-borda bg-painel-elevado/60 text-center font-semibold text-texto outline-none focus:bg-magenta/20 disabled:opacity-70"
                value={baseDe(item.chave)}
                disabled={travado}
                onChange={(e) => mudar(item.chave, e.target.value === "" ? bloco.padrao : limitar(Number(e.target.value)))}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ---------- Indicador de recurso ----------

export function CampoRecurso({
  bloco,
  valor,
  travado,
  mudar,
  ajuda,
  cor,
}: {
  bloco: BlocoDe<"recurso">;
  valor: ValorCampo;
  travado: boolean;
  mudar: Mudar;
  ajuda: React.ReactNode;
  cor: string;
}) {
  const atual = typeof valor === "number" ? Math.min(Math.max(0, valor), bloco.maximo) : bloco.maximo;
  return (
    <div className="cartao-rpg flex h-full flex-col justify-center p-3" style={{ "--acento": cor } as CSSProperties}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="truncate text-xs tracking-wide text-texto-suave">{bloco.rotulo}</span>
        <span className="text-sm font-semibold tabular-nums">
          {atual} / {bloco.maximo}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={bloco.rotulo}>
        {Array.from({ length: bloco.maximo }, (_, i) => {
          const cheio = i < atual;
          return (
            <button
              key={i}
              type="button"
              data-sem-selecao
              disabled={travado}
              // Tocar no último cheio esvazia ele; tocar num vazio enche até ali.
              onClick={() => mudar(bloco.chave, i + 1 === atual ? i : i + 1)}
              aria-label={`${bloco.rotulo}: ${i + 1}`}
              aria-pressed={cheio}
              className="h-6 w-6 rotate-45 rounded-[3px] border-2 transition disabled:cursor-not-allowed"
              style={{
                borderColor: cor,
                background: cheio ? cor : "transparent",
                boxShadow: cheio ? `0 0 10px -2px ${cor}` : undefined,
              }}
            />
          );
        })}
      </div>
      {ajuda}
    </div>
  );
}

// ---------- Lista ----------

export function CampoLista({
  bloco,
  valor,
  travado,
  mudar,
  ajuda,
}: {
  bloco: BlocoDe<"lista">;
  valor: ValorCampo;
  travado: boolean;
  mudar: Mudar;
  ajuda: React.ReactNode;
}) {
  const itens = Array.isArray(valor) ? valor.filter((v): v is string => typeof v === "string") : [];
  const [novo, setNovo] = useState("");
  const definir = (lista: string[]) => mudar(bloco.chave, lista);
  const adicionar = () => {
    const texto = novo.trim();
    if (!texto || itens.length >= 200) return;
    definir([...itens, texto.slice(0, 500)]);
    setNovo("");
  };
  return (
    <div className="cartao-rpg flex h-full flex-col p-3" style={estiloCartao("var(--destaque)")}>
      <Cabecalho rotulo={bloco.rotulo} acento="var(--destaque)" />
      {ajuda}
      <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto">
        {itens.length === 0 && <li className="py-2 text-sm text-texto-apagado">Vazio.</li>}
        {itens.map((item, i) => (
          <li key={i} className="group flex items-center gap-1">
            <input
              className="campo py-1.5 text-sm"
              value={item}
              maxLength={500}
              disabled={travado}
              aria-label={`${bloco.rotulo}, item ${i + 1}`}
              onChange={(e) => definir(itens.map((x, j) => (j === i ? e.target.value : x)))}
            />
            {!travado && (
              <button
                type="button"
                data-sem-selecao
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-texto-apagado hover:text-perigo"
                aria-label={`Tirar "${item}"`}
                onClick={() => definir(itens.filter((_, j) => j !== i))}
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            )}
          </li>
        ))}
      </ul>
      {!travado && (
        <form
          className="mt-2 flex gap-1"
          data-sem-selecao
          onSubmit={(e) => {
            e.preventDefault();
            adicionar();
          }}
        >
          <input
            className="campo py-1.5 text-sm"
            placeholder="Adicionar…"
            value={novo}
            maxLength={500}
            onChange={(e) => setNovo(e.target.value)}
            aria-label={`Novo item em ${bloco.rotulo}`}
          />
          <button type="submit" className="botao-secundario shrink-0 px-3 py-1.5" aria-label="Adicionar">
            <Plus className="h-4 w-4" aria-hidden />
          </button>
        </form>
      )}
    </div>
  );
}

// ---------- Inventário ----------

function lerInventario(valor: ValorCampo): ItemInventario[] {
  if (!Array.isArray(valor)) return [];
  return valor.filter((v): v is ItemInventario => typeof v === "object" && v !== null && "nome" in v);
}

export function CampoInventario({
  bloco,
  valor,
  travado,
  mudar,
  ajuda,
}: {
  bloco: BlocoDe<"inventario">;
  valor: ValorCampo;
  travado: boolean;
  mudar: Mudar;
  ajuda: React.ReactNode;
}) {
  const itens = lerInventario(valor);
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState<string | null>(null);
  const [aberto, setAberto] = useState<string | null>(null);
  const [az, setAz] = useState(false);
  const definir = (lista: ItemInventario[]) => mudar(bloco.chave, lista);
  const mudarItem = (id: string, patch: Partial<ItemInventario>) => definir(itens.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const termo = busca.trim().toLocaleLowerCase("pt-BR");
  const visiveis = itens
    .filter((i) => !termo || i.nome.toLocaleLowerCase("pt-BR").includes(termo) || i.descricao.toLocaleLowerCase("pt-BR").includes(termo))
    .filter((i) => !categoria || i.categoria === categoria);
  if (az) visiveis.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const pesoTotal = itens.reduce((t, i) => t + i.peso * i.quantidade, 0);

  function adicionar() {
    if (itens.length >= 300) return;
    const item: ItemInventario = { id: novoId(), nome: "Novo item", quantidade: 1, peso: 0, categoria: categoria ?? "", descricao: "" };
    definir([...itens, item]);
    setAberto(item.id);
    setBusca("");
  }

  const chip = (ativo: boolean) =>
    `shrink-0 rounded-md border px-2 py-1 text-xs transition ${ativo ? "border-info bg-info/20 text-texto" : "border-borda text-texto-suave hover:text-texto"}`;

  return (
    <div className="cartao-rpg cartao-moldura flex h-full flex-col p-3" style={estiloCartao("var(--info)")}>
      <Cabecalho
        rotulo={bloco.rotulo}
        acento="var(--info)"
        extra={
          <span className="ml-auto text-xs text-texto-apagado">
            {itens.length} {itens.length === 1 ? "item" : "itens"}
            {bloco.mostrarPeso && ` · peso ${Math.round(pesoTotal * 100) / 100}`}
          </span>
        }
      />
      {ajuda}
      <div className="mb-2 flex gap-1" data-sem-selecao>
        <label className="relative block min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-texto-apagado" aria-hidden />
          <input
            type="search"
            className="campo py-2 pl-8 text-sm"
            placeholder={`Buscar em ${bloco.rotulo.toLocaleLowerCase("pt-BR")}…`}
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            aria-label={`Buscar em ${bloco.rotulo}`}
          />
        </label>
        <button type="button" className={chip(az)} aria-pressed={az} onClick={() => setAz(!az)}>
          A–Z
        </button>
      </div>
      {bloco.categorias.length > 0 && (
        <div className="mb-2 flex gap-1 overflow-x-auto pb-1" data-sem-selecao>
          <button type="button" className={chip(categoria === null)} onClick={() => setCategoria(null)} aria-pressed={categoria === null}>
            Todos
          </button>
          {bloco.categorias.map((c) => (
            <button key={c} type="button" className={chip(categoria === c)} onClick={() => setCategoria(c)} aria-pressed={categoria === c}>
              {c}
            </button>
          ))}
        </div>
      )}
      <ul className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
        {visiveis.length === 0 && <li className="py-4 text-center text-sm text-texto-apagado">{itens.length ? "Nada encontrado." : "Mochila vazia."}</li>}
        {visiveis.map((item) => {
          const expandido = aberto === item.id;
          return (
            <li key={item.id} className="rounded-md border border-borda bg-fundo/60">
              <div className="flex items-center gap-1 p-1.5">
                <button
                  type="button"
                  data-sem-selecao
                  className="flex min-w-0 flex-1 items-center gap-1.5 rounded px-1 text-left"
                  onClick={() => setAberto(expandido ? null : item.id)}
                  aria-expanded={expandido}
                >
                  <ChevronDown className={`h-4 w-4 shrink-0 text-texto-apagado transition ${expandido ? "" : "-rotate-90"}`} aria-hidden />
                  <span className="truncate text-sm font-medium">{item.nome || "Sem nome"}</span>
                  {item.categoria && <span className="shrink-0 text-[10px] text-texto-apagado">{item.categoria}</span>}
                </button>
                <div className="flex shrink-0 items-center" data-sem-selecao>
                  <button
                    type="button"
                    className="flex h-8 w-8 items-center justify-center rounded text-texto-suave hover:text-texto disabled:opacity-40"
                    aria-label={`Menos ${item.nome}`}
                    disabled={travado || item.quantidade <= 0}
                    onClick={() => mudarItem(item.id, { quantidade: Math.max(0, item.quantidade - 1) })}
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden />
                  </button>
                  <span className="w-7 text-center text-sm tabular-nums" aria-label={`Quantidade de ${item.nome}`}>
                    {item.quantidade}
                  </span>
                  <button
                    type="button"
                    className="flex h-8 w-8 items-center justify-center rounded text-texto-suave hover:text-texto disabled:opacity-40"
                    aria-label={`Mais ${item.nome}`}
                    disabled={travado}
                    onClick={() => mudarItem(item.id, { quantidade: Math.min(99_999, item.quantidade + 1) })}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              </div>
              {expandido && (
                <div className="space-y-2 border-t border-borda p-2" data-sem-selecao>
                  <input
                    className="campo py-1.5 text-sm"
                    value={item.nome}
                    maxLength={80}
                    disabled={travado}
                    aria-label="Nome do item"
                    onChange={(e) => mudarItem(item.id, { nome: e.target.value })}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    {bloco.mostrarPeso && (
                      <label className="text-xs text-texto-suave">
                        Peso (cada)
                        <input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          className="campo mt-1 py-1.5 text-sm"
                          value={item.peso}
                          disabled={travado}
                          onChange={(e) => mudarItem(item.id, { peso: Math.max(0, Number(e.target.value) || 0) })}
                        />
                      </label>
                    )}
                    <label className="text-xs text-texto-suave">
                      Categoria
                      {bloco.categorias.length > 0 ? (
                        <select
                          className="campo mt-1 py-1.5 text-sm"
                          value={item.categoria}
                          disabled={travado}
                          onChange={(e) => mudarItem(item.id, { categoria: e.target.value })}
                        >
                          <option value="">—</option>
                          {bloco.categorias.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          className="campo mt-1 py-1.5 text-sm"
                          value={item.categoria}
                          maxLength={40}
                          disabled={travado}
                          onChange={(e) => mudarItem(item.id, { categoria: e.target.value })}
                        />
                      )}
                    </label>
                  </div>
                  <textarea
                    className="campo min-h-16 resize-y py-1.5 text-sm"
                    placeholder="Descrição"
                    value={item.descricao}
                    maxLength={2000}
                    disabled={travado}
                    aria-label="Descrição do item"
                    onChange={(e) => mudarItem(item.id, { descricao: e.target.value })}
                  />
                  {!travado && (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 text-xs text-perigo"
                      onClick={() => definir(itens.filter((i) => i.id !== item.id))}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden /> Tirar do inventário
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!travado && (
        <button type="button" className="botao-secundario mt-2 py-1.5 text-sm" onClick={adicionar} data-sem-selecao>
          <Plus className="h-4 w-4" aria-hidden /> Item
        </button>
      )}
    </div>
  );
}

// ---------- Botão de rolagem ----------

export function CampoRolagem({
  bloco,
  definicao,
  valores,
  ajuda,
}: {
  bloco: BlocoDe<"rolagem">;
  definicao?: Definicao;
  valores: ValoresFicha;
  ajuda: React.ReactNode;
}) {
  const [resultado, setResultado] = useState<Extract<ResultadoFormula, { total: number }> | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [rolando, setRolando] = useState(false);
  const rolarFormula = useRolarFormula(definicao, valores);
  async function rolar() {
    setRolando(true);
    const r = await rolarFormula(bloco.rotulo, bloco.formula);
    setRolando(false);
    if ("erro" in r) {
      setErro(r.erro);
      setResultado(null);
    } else {
      setResultado(r);
      setErro(null);
    }
  }
  return (
    <div className="cartao-rpg flex h-full items-center gap-3 p-3">
      <button
        type="button"
        data-sem-selecao
        onClick={rolar}
        disabled={rolando}
        className="flex h-11 shrink-0 items-center gap-2 rounded-lg border border-destaque bg-destaque/20 px-3 text-sm font-semibold transition hover:bg-destaque/35 disabled:opacity-60"
      >
        <Dices className="h-4 w-4" aria-hidden /> {bloco.rotulo}
      </button>
      <div className="min-w-0 flex-1 text-sm" aria-live="polite">
        {erro ? (
          <span className="text-perigo">{erro}</span>
        ) : resultado ? (
          <span className="flex flex-wrap items-baseline gap-x-2">
            <strong className="font-titulo text-2xl">{resultado.total}</strong>
            <span className="truncate text-xs text-texto-apagado">
              {resultado.detalhe}
            </span>
          </span>
        ) : (
          <span className="font-mono text-xs text-texto-apagado">{bloco.formula}</span>
        )}
        {ajuda}
      </div>
    </div>
  );
}

// ---------- Botão de ação ----------

export function CampoAcao({
  bloco,
  definicao,
  valores,
  travado,
  mudar,
  ajuda,
}: {
  bloco: BlocoDe<"acao">;
  definicao?: Definicao;
  valores: ValoresFicha;
  travado: boolean;
  mudar: Mudar;
  ajuda: React.ReactNode;
}) {
  const alvo = definicao ? alvosDeAcao(definicao).find((b) => b.chave === bloco.alvo) : undefined;
  const descricao = !alvo
    ? "Escolha o campo no construtor"
    : bloco.operacao === "encher"
      ? `${alvo.rotulo} no máximo`
      : `${bloco.quantidade > 0 ? "+" : ""}${bloco.quantidade} em ${alvo.rotulo}`;
  return (
    <div className="cartao-rpg flex h-full items-center gap-3 p-3">
      <button
        type="button"
        data-sem-selecao
        disabled={!alvo || travado}
        onClick={() => alvo && mudar(alvo.chave, aplicarAcao(bloco, alvo, valores[alvo.chave]))}
        className="flex h-11 shrink-0 items-center gap-2 rounded-lg border border-sucesso/70 bg-sucesso/15 px-3 text-sm font-semibold transition hover:bg-sucesso/30 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Zap className="h-4 w-4 text-sucesso" aria-hidden /> {bloco.rotulo}
      </button>
      <div className="min-w-0 flex-1 text-xs text-texto-apagado">
        {descricao}
        {ajuda}
      </div>
    </div>
  );
}
