"use client";

import { COR_BARRA } from "@/components/ficha/FichaVisual";
import { validar } from "@/lib/dados/expressao";
import { usaDados } from "@/lib/sistemas/calculos";
import { ChipsVariaveis, juntar } from "./ChipsVariaveis";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import {
  chaveUnica,
  CORES_BARRA,
  gerarChave,
  NOMES_CAMPO_CARTAO,
  novoId,
  TIPOS_CAMPO_CARTAO,
  type Bloco,
  type BlocoDe,
  type CampoCartao,
  type CorBarra,
  type TipoCampoCartao,
} from "@/lib/sistemas/definicao";
import { Alternador, BotaoIcone } from "./controles";

type Mudar = (patch: Partial<Bloco>) => void;

export function SeletorCor({ cor, mudar }: { cor: CorBarra; mudar: (cor: CorBarra) => void }) {
  return (
    <div>
      <span className="mb-1.5 block text-xs text-texto-suave">Cor</span>
      <div className="flex gap-2">
        {CORES_BARRA.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => mudar(c)}
            aria-label={`Cor ${c}`}
            aria-pressed={cor === c}
            className={`h-9 w-9 rounded-full border-2 transition ${cor === c ? "scale-110 border-texto" : "border-transparent"}`}
            style={{ background: COR_BARRA[c] }}
          />
        ))}
      </div>
    </div>
  );
}

export function ConfigRecurso({ bloco, mudar }: { bloco: BlocoDe<"recurso">; mudar: Mudar }) {
  return (
    <div className="space-y-3">
      <label className="block w-40 space-y-1.5">
        <span className="text-xs text-texto-suave">Quantidade de marcadores</span>
        <input
          type="number"
          className="campo"
          min={1}
          max={30}
          value={bloco.maximo}
          onChange={(e) => mudar({ maximo: Math.min(30, Math.max(1, Math.round(Number(e.target.value)) || 1)) } as Partial<Bloco>)}
        />
      </label>
      <SeletorCor cor={bloco.cor} mudar={(cor) => mudar({ cor } as Partial<Bloco>)} />
    </div>
  );
}

export function ConfigInventario({ bloco, mudar }: { bloco: BlocoDe<"inventario">; mudar: Mudar }) {
  return (
    <div className="space-y-3">
      <label className="block space-y-1.5">
        <span className="text-xs text-texto-suave">Categorias (uma por linha, opcional)</span>
        <textarea
          className="campo min-h-24"
          placeholder={"Armas\nConsumíveis\nItens especiais"}
          value={bloco.categorias.join("\n")}
          onChange={(e) => mudar({ categorias: e.target.value.split("\n").map((c) => c.slice(0, 40)).slice(0, 20) } as Partial<Bloco>)}
          onBlur={(e) =>
            mudar({ categorias: [...new Set(e.target.value.split("\n").map((c) => c.trim()).filter(Boolean))] } as Partial<Bloco>)
          }
        />
      </label>
      <Alternador ativo={bloco.mostrarPeso} onClick={() => mudar({ mostrarPeso: !bloco.mostrarPeso } as Partial<Bloco>)}>
        Mostrar peso
      </Alternador>
    </div>
  );
}

export function ConfigRolagem({ bloco, mudar, chaves }: { bloco: BlocoDe<"rolagem">; mudar: Mudar; chaves: string[] }) {
  const erro = bloco.formula.trim() ? validar(bloco.formula, chaves) : "Escreva uma fórmula.";
  return (
    <label className="block space-y-1.5">
      <span className="text-xs text-texto-suave">Fórmula</span>
      <input
        className={`campo font-mono text-sm ${erro ? "border-perigo" : ""}`}
        value={bloco.formula}
        maxLength={200}
        placeholder="2d6 + forca"
        onChange={(e) => mudar({ formula: e.target.value } as Partial<Bloco>)}
      />
      <span className={`block text-xs ${erro ? "text-perigo" : "text-texto-apagado"}`}>
        {erro ?? "Use dados (1d20, 2d6), números e os nomes dos campos (forca, vida…)."}
      </span>
      <ChipsVariaveis chaves={chaves} aoInserir={(n) => mudar({ formula: juntar(bloco.formula, n) } as Partial<Bloco>)} />
    </label>
  );
}

/** Erro de uma fórmula sem dados (campo calculado, máximo de barra) ou null se estiver boa. */
export function erroFormulaSemDados(formula: string, chaves: string[]): string | null {
  if (!formula.trim()) return "Escreva uma fórmula.";
  if (usaDados(formula)) return "Aqui não dá para rolar dados: o valor precisa ser sempre o mesmo.";
  return validar(formula, chaves);
}

export function ConfigCalculado({ bloco, mudar, chaves }: { bloco: BlocoDe<"calculado">; mudar: Mudar; chaves: string[] }) {
  const erro = erroFormulaSemDados(bloco.formula, chaves);
  return (
    <div className="space-y-3">
      <label className="block space-y-1.5">
        <span className="text-xs text-texto-suave">Fórmula</span>
        <input
          className={`campo font-mono text-sm ${erro ? "border-perigo" : ""}`}
          value={bloco.formula}
          maxLength={200}
          placeholder="10 + agilidade + armadura"
          onChange={(e) => mudar({ formula: e.target.value } as Partial<Bloco>)}
        />
        <span className={`block text-xs ${erro ? "text-perigo" : "text-texto-apagado"}`}>
          {erro ?? "O valor se atualiza sozinho na ficha quando os campos usados mudam. Pode usar outros campos calculados."}
        </span>
      </label>
      <ChipsVariaveis chaves={chaves} aoInserir={(n) => mudar({ formula: juntar(bloco.formula, n) } as Partial<Bloco>)} />
      <label className="flex items-center gap-2 text-xs text-texto-suave">
        Casas decimais
        <select className="campo w-20 py-1.5" value={bloco.casas} onChange={(e) => mudar({ casas: Number(e.target.value) } as Partial<Bloco>)}>
          <option value={0}>0</option>
          <option value={1}>1</option>
          <option value={2}>2</option>
        </select>
      </label>
    </div>
  );
}

/** Máximo da barra por fórmula (ex.: vida máxima = 10 + vigor × 2). */
export function FormulaMaximo({ bloco, mudar, chaves }: { bloco: BlocoDe<"barra">; mudar: Mudar; chaves: string[] }) {
  const erro = bloco.formulaMaximo.trim() ? erroFormulaSemDados(bloco.formulaMaximo, chaves) : null;
  return (
    <div className="space-y-1.5">
      <label className="block space-y-1.5">
        <span className="text-xs text-texto-suave">Máximo por fórmula (opcional)</span>
        <input
          className={`campo font-mono text-sm ${erro ? "border-perigo" : ""}`}
          value={bloco.formulaMaximo}
          maxLength={200}
          placeholder="10 + vigor * 2"
          disabled={bloco.porcentagem}
          onChange={(e) => mudar({ formulaMaximo: e.target.value } as Partial<Bloco>)}
        />
      </label>
      <span className={`block text-xs ${erro ? "text-perigo" : "text-texto-apagado"}`}>
        {erro ?? "Com fórmula, o máximo segue os outros campos e o jogador não digita."}
      </span>
      {!bloco.porcentagem && (
        <ChipsVariaveis chaves={chaves} aoInserir={(n) => mudar({ formulaMaximo: juntar(bloco.formulaMaximo, n) } as Partial<Bloco>)} />
      )}
    </div>
  );
}

export function ConfigAcao({
  bloco,
  mudar,
  alvos,
}: {
  bloco: BlocoDe<"acao">;
  mudar: Mudar;
  alvos: { chave: string; rotulo: string }[];
}) {
  return (
    <div className="space-y-3">
      <label className="block space-y-1.5">
        <span className="text-xs text-texto-suave">Campo que muda</span>
        <select className="campo" value={bloco.alvo} onChange={(e) => mudar({ alvo: e.target.value } as Partial<Bloco>)}>
          <option value="">Escolha…</option>
          {alvos.map((a) => (
            <option key={a.chave} value={a.chave}>
              {a.rotulo} ({a.chave})
            </option>
          ))}
        </select>
        {alvos.length === 0 && <span className="block text-xs text-aviso">Crie antes um número, barra ou indicador de recurso.</span>}
      </label>
      <div className="flex flex-wrap items-end gap-3">
        <label className="block space-y-1.5">
          <span className="text-xs text-texto-suave">O que faz</span>
          <select
            className="campo"
            value={bloco.operacao}
            onChange={(e) => mudar({ operacao: e.target.value as "somar" | "encher" } as Partial<Bloco>)}
          >
            <option value="somar">Somar / tirar</option>
            <option value="encher">Encher até o máximo</option>
          </select>
        </label>
        {bloco.operacao === "somar" && (
          <label className="block w-32 space-y-1.5">
            <span className="text-xs text-texto-suave">Quanto (use − para gastar)</span>
            <input
              type="number"
              className="campo"
              value={bloco.quantidade}
              onChange={(e) => mudar({ quantidade: Number(e.target.value) || 0 } as Partial<Bloco>)}
            />
          </label>
        )}
      </div>
    </div>
  );
}

/** Campos de cada cartão (Nome, Custo, Dano…): nome, tipo e opções. */
export function ConfigCartoes({ bloco, mudar }: { bloco: BlocoDe<"cartoes">; mudar: Mudar }) {
  const mudarCampos = (campos: CampoCartao[]) => mudar({ campos } as Partial<Bloco>);
  const trocar = (id: string, patch: Partial<CampoCartao>) => mudarCampos(bloco.campos.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  function mover(i: number, passo: -1 | 1) {
    const j = i + passo;
    if (j < 0 || j >= bloco.campos.length) return;
    const campos = [...bloco.campos];
    [campos[i], campos[j]] = [campos[j], campos[i]];
    mudarCampos(campos);
  }
  return (
    <div className="space-y-3">
      <span className="text-xs text-texto-suave">Campos de cada cartão (o primeiro texto curto vira o título)</span>
      {bloco.campos.map((c, i) => (
        <div key={c.id} className="space-y-2 rounded-xl border border-borda bg-fundo/40 p-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              className="campo min-w-0 flex-1 py-2"
              value={c.rotulo}
              maxLength={40}
              aria-label="Nome do campo"
              onFocus={(e) => e.target.select()}
              onChange={(e) => {
                const outras = bloco.campos.filter((x) => x.id !== c.id).map((x) => x.chave);
                const seguia = c.chave === chaveUnica(gerarChave(c.rotulo), outras);
                trocar(c.id, { rotulo: e.target.value, ...(seguia ? { chave: chaveUnica(gerarChave(e.target.value), outras) } : {}) });
              }}
            />
            <select className="campo w-40 py-2 text-sm" value={c.tipo} onChange={(e) => trocar(c.id, { tipo: e.target.value as TipoCampoCartao })} aria-label={`Tipo de ${c.rotulo}`}>
              {TIPOS_CAMPO_CARTAO.map((t) => (
                <option key={t} value={t}>
                  {NOMES_CAMPO_CARTAO[t]}
                </option>
              ))}
            </select>
            <span className="flex gap-1">
              <BotaoIcone icone={ArrowUp} rotulo={`Subir ${c.rotulo}`} onClick={() => mover(i, -1)} desativado={i === 0} />
              <BotaoIcone icone={ArrowDown} rotulo={`Descer ${c.rotulo}`} onClick={() => mover(i, 1)} desativado={i === bloco.campos.length - 1} />
              <BotaoIcone icone={Trash2} rotulo={`Apagar ${c.rotulo}`} perigo desativado={bloco.campos.length === 1} onClick={() => mudarCampos(bloco.campos.filter((x) => x.id !== c.id))} />
            </span>
          </div>
          {c.tipo === "escolha" && (
            <input
              className="campo py-1.5 text-sm"
              placeholder="Opções separadas por vírgula: Ataque, Suporte, Passiva"
              defaultValue={c.opcoes.join(", ")}
              onBlur={(e) => trocar(c.id, { opcoes: [...new Set(e.target.value.split(",").map((o) => o.trim().slice(0, 40)).filter(Boolean))].slice(0, 30) })}
              aria-label={`Opções de ${c.rotulo}`}
            />
          )}
        </div>
      ))}
      <button
        type="button"
        className="botao-secundario py-2 text-sm"
        disabled={bloco.campos.length >= 12}
        onClick={() =>
          mudarCampos([
            ...bloco.campos,
            { id: novoId(), rotulo: "Novo campo", chave: chaveUnica("novo_campo", bloco.campos.map((x) => x.chave)), tipo: "texto", opcoes: [] },
          ])
        }
      >
        <Plus className="h-4 w-4" aria-hidden /> Campo
      </button>
      <Alternador ativo={bloco.noCombate} onClick={() => mudar({ noCombate: !bloco.noCombate } as Partial<Bloco>)}>
        Cartões com fórmula viram ações no combate
      </Alternador>
    </div>
  );
}
