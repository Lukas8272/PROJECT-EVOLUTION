"use client";

import { Check, Eye, EyeOff, Layers, LayoutGrid, Minimize2, Monitor, RotateCcw, Rows3, Smartphone, Sparkles, X } from "lucide-react";
import type { EstiloCartao } from "@/lib/db/tipos";
import type { Bloco, Dispositivo } from "@/lib/sistemas/definicao";

/** Cores que o jogador pode dar a um cartão (a paleta do site). */
export const CORES_CARTAO = ["#a56bff", "#e52baa", "#a5f36a", "#6d9dff", "#fbbf24", "#f87171", "#22d3ee", "#eeeef2"] as const;

export type Tamanho = "P" | "M" | "G" | "T";

function Alternar({ ativo, onClick, icone: I, children }: { ativo: boolean; onClick: () => void; icone: typeof Check; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3 text-sm transition ${
        ativo ? "border-destaque bg-destaque/20 text-texto" : "border-borda text-texto-suave hover:text-texto"
      }`}
    >
      <I className="h-4 w-4" aria-hidden /> {children}
    </button>
  );
}

/** Barra do modo "Editar ficha": concluir, compacto, grade, sobreposição, restaurar e dispositivo. */
export function BarraEdicao({
  compacto,
  encaixe,
  sobreposicao,
  dispositivo,
  aoConcluir,
  aoMudar,
  aoTrocarDispositivo,
  aoRestaurar,
}: {
  compacto: boolean;
  encaixe: boolean;
  sobreposicao: boolean;
  dispositivo: Dispositivo;
  aoConcluir: () => void;
  aoMudar: (m: { compacto?: boolean; encaixe?: boolean; sobreposicao?: boolean }) => void;
  aoTrocarDispositivo: (d: Dispositivo) => void;
  aoRestaurar: () => void;
}) {
  return (
    <div className="cartao-rpg sticky top-2 z-20 flex flex-wrap items-center gap-2 p-2" data-sem-selecao>
      <button type="button" onClick={aoConcluir} className="botao min-h-10 px-3 py-1.5 text-sm">
        <Check className="h-4 w-4" aria-hidden /> Concluir
      </button>
      <Alternar ativo={compacto} onClick={() => aoMudar({ compacto: !compacto })} icone={Rows3}>
        Compacto
      </Alternar>
      <Alternar ativo={encaixe} onClick={() => aoMudar({ encaixe: !encaixe })} icone={LayoutGrid}>
        Grade {encaixe ? "ligada" : "desligada"}
      </Alternar>
      <Alternar ativo={sobreposicao} onClick={() => aoMudar({ sobreposicao: !sobreposicao })} icone={Layers}>
        Sobreposição {sobreposicao ? "ligada" : "desligada"}
      </Alternar>
      <button
        type="button"
        onClick={() => {
          if (confirm("Voltar a ficha ao jeito do sistema? Seus dados continuam; só a organização e as cores voltam ao padrão.")) aoRestaurar();
        }}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-borda px-3 text-sm text-texto-suave hover:text-texto"
      >
        <RotateCcw className="h-4 w-4" aria-hidden /> Restaurar padrão
      </button>
      <span className="ml-auto flex overflow-hidden rounded-lg border border-borda" role="group" aria-label="Organizar para">
        {(["computador", "celular"] as const).map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={dispositivo === d}
            onClick={() => aoTrocarDispositivo(d)}
            className={`flex h-10 items-center gap-1.5 px-3 text-sm ${dispositivo === d ? "bg-destaque/25 text-texto" : "text-texto-suave"}`}
          >
            {d === "computador" ? <Monitor className="h-4 w-4" aria-hidden /> : <Smartphone className="h-4 w-4" aria-hidden />}
            <span className="hidden sm:inline">{d === "computador" ? "Computador" : "Celular"}</span>
          </button>
        ))}
      </span>
    </div>
  );
}

/** Ajustes do cartão escolhido: tamanho, cor, brilho, cantos, fundo, recolher e esconder. */
export function PainelCartao({
  bloco,
  estilo,
  minimizado,
  oculto,
  aoTamanho,
  aoEstilo,
  aoMinimizar,
  aoOcultar,
  aoFechar,
}: {
  bloco: Bloco;
  estilo: EstiloCartao;
  minimizado: boolean;
  oculto: boolean;
  aoTamanho: (t: Tamanho) => void;
  aoEstilo: (e: EstiloCartao | null) => void;
  aoMinimizar: () => void;
  aoOcultar: () => void;
  aoFechar: () => void;
}) {
  const brilho = estilo.brilho ?? 1;
  return (
    <div className="cartao-rpg space-y-3 p-3 text-sm" data-sem-selecao>
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-destaque-forte" aria-hidden />
        <strong className="min-w-0 flex-1 truncate">{bloco.rotulo}</strong>
        <button type="button" onClick={aoFechar} className="text-texto-apagado hover:text-texto" aria-label="Fechar ajustes do cartão">
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs text-texto-suave">Tamanho</span>
        <span className="flex overflow-hidden rounded-lg border border-borda">
          {(["P", "M", "G", "T"] as const).map((t) => (
            <button key={t} type="button" onClick={() => aoTamanho(t)} className="h-9 min-w-10 px-2 text-xs text-texto-suave hover:bg-destaque/20 hover:text-texto" title={{ P: "Pequeno", M: "Médio", G: "Grande", T: "Largura total" }[t]}>
              {t === "T" ? "Total" : t}
            </button>
          ))}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-texto-suave">Cor</span>
        <button
          type="button"
          onClick={() => aoEstilo({ ...estilo, cor: undefined })}
          aria-pressed={!estilo.cor}
          className={`h-7 rounded-full border px-2 text-[11px] ${!estilo.cor ? "border-texto text-texto" : "border-borda text-texto-suave"}`}
        >
          Padrão
        </button>
        {CORES_CARTAO.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => aoEstilo({ ...estilo, cor: c })}
            aria-label={`Cor ${c}`}
            aria-pressed={estilo.cor === c}
            className={`h-7 w-7 rounded-full border-2 transition ${estilo.cor === c ? "scale-110 border-white" : "border-transparent"}`}
            style={{ background: c }}
          />
        ))}
      </div>

      <label className="flex items-center gap-3 text-xs text-texto-suave">
        Brilho
        <input
          type="range"
          min={0}
          max={2}
          step={0.25}
          value={brilho}
          onChange={(e) => aoEstilo({ ...estilo, brilho: Number(e.target.value) })}
          className="flex-1 accent-[var(--destaque)]"
        />
        <span className="w-14 text-right">{brilho === 0 ? "nenhum" : brilho < 1 ? "fraco" : brilho === 1 ? "normal" : "forte"}</span>
      </label>

      <div className="flex flex-wrap gap-2">
        <Alternar ativo={estilo.cantos !== false} onClick={() => aoEstilo({ ...estilo, cantos: estilo.cantos === false })} icone={Sparkles}>
          Cantos decorados
        </Alternar>
        <Alternar ativo={Boolean(estilo.fundo)} onClick={() => aoEstilo({ ...estilo, fundo: !estilo.fundo })} icone={LayoutGrid}>
          Fundo de cartão
        </Alternar>
        <Alternar ativo={minimizado} onClick={aoMinimizar} icone={Minimize2}>
          {minimizado ? "Recolhido" : "Recolher"}
        </Alternar>
        <Alternar ativo={oculto} onClick={aoOcultar} icone={oculto ? EyeOff : Eye}>
          {oculto ? "Escondido" : "Esconder"}
        </Alternar>
      </div>
      <button type="button" onClick={() => aoEstilo(null)} className="text-xs text-texto-suave underline hover:text-texto">
        Voltar este cartão ao visual padrão
      </button>
    </div>
  );
}
