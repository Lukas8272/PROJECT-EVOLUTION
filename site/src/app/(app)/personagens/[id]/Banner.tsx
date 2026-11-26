"use client";

import { ImagePlus, Trash2, X } from "lucide-react";
import { useState } from "react";
import type { AjustesBanner } from "@/lib/db/tipos";
import { reduzirImagem } from "@/lib/imagem";

const ALTURAS: Record<AjustesBanner["altura"], string> = { baixo: "min-h-40", medio: "min-h-56", alto: "min-h-80" };
export const classeAlturaBanner = (a: AjustesBanner) => ALTURAS[a.altura];

/** GIF vai como está (para continuar animado); por isso o limite é menor que o de fotos. */
const LIMITE_GIF = 1.5 * 1024 * 1024;

/** A imagem do banner com posição, desfoque e escurecimento. Fica atrás do conteúdo (absolute). */
export function FundoBanner({ url, ajustes, fundoFicha = false }: { url: string; ajustes: AjustesBanner; fundoFicha?: boolean }) {
  if (!url) return null;
  // Atrás da ficha inteira escurece mais, para os cartões continuarem legíveis.
  const escurecer = fundoFicha ? Math.max(0.6, ajustes.escurecer) : ajustes.escurecer;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element -- imagem/GIF escolhido pelo jogador */}
      <img
        src={url}
        alt=""
        className="h-full w-full object-cover"
        style={{
          objectPosition: `50% ${ajustes.posicao}%`,
          filter: ajustes.desfoque ? `blur(${ajustes.desfoque}px)` : undefined,
          transform: ajustes.desfoque ? "scale(1.06)" : undefined,
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background: fundoFicha
            ? `rgb(9 9 13 / ${escurecer})`
            : `linear-gradient(to top, var(--painel) 0%, rgb(9 9 13 / ${Math.min(0.95, escurecer + 0.25)}) 35%, rgb(9 9 13 / ${escurecer}) 100%)`,
        }}
      />
    </div>
  );
}

/** Painel para escolher e ajustar o banner. */
export function EditorBanner({
  url,
  ajustes,
  aoMudarUrl,
  aoMudarAjustes,
  aoFechar,
}: {
  url: string;
  ajustes: AjustesBanner;
  aoMudarUrl: (url: string) => void;
  aoMudarAjustes: (a: AjustesBanner) => void;
  aoFechar: () => void;
}) {
  const [link, setLink] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [preparando, setPreparando] = useState(false);
  const mudar = (m: Partial<AjustesBanner>) => aoMudarAjustes({ ...ajustes, ...m });

  async function escolher(arquivo: File | undefined) {
    setErro(null);
    if (!arquivo) return;
    setPreparando(true);
    try {
      if (arquivo.type === "image/gif") {
        if (arquivo.size > LIMITE_GIF) throw new Error("GIF grande demais (máximo 1,5 MB). Cole um link do GIF em vez de enviar.");
        const dados = await new Promise<string>((ok, falha) => {
          const leitor = new FileReader();
          leitor.onload = () => ok(String(leitor.result));
          leitor.onerror = () => falha(new Error("Não foi possível ler o GIF."));
          leitor.readAsDataURL(arquivo);
        });
        aoMudarUrl(dados);
      } else {
        const img = await reduzirImagem(arquivo, 1600, 0.82);
        aoMudarUrl(img.url);
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não deu para usar essa imagem.");
    } finally {
      setPreparando(false);
    }
  }

  const segmento = <T extends string>(valor: T, opcoes: { v: T; t: string }[], aoEscolher: (v: T) => void, rotulo: string) => (
    <div className="flex items-center gap-2">
      <span className="w-20 text-xs text-texto-suave">{rotulo}</span>
      <span className="flex overflow-hidden rounded-lg border border-borda">
        {opcoes.map((o) => (
          <button
            key={o.v}
            type="button"
            aria-pressed={valor === o.v}
            onClick={() => aoEscolher(o.v)}
            className={`h-9 px-3 text-xs ${valor === o.v ? "bg-destaque/25 text-texto" : "text-texto-suave hover:text-texto"}`}
          >
            {o.t}
          </button>
        ))}
      </span>
    </div>
  );

  const deslizar = (rotulo: string, valor: number, min: number, max: number, passo: number, aoMudar: (n: number) => void, texto: string) => (
    <label className="flex items-center gap-2 text-xs text-texto-suave">
      <span className="w-20">{rotulo}</span>
      <input type="range" min={min} max={max} step={passo} value={valor} onChange={(e) => aoMudar(Number(e.target.value))} className="flex-1 accent-[var(--destaque)]" />
      <span className="w-12 text-right tabular-nums">{texto}</span>
    </label>
  );

  return (
    <div className="cartao-rpg space-y-3 p-4 text-sm">
      <div className="flex items-center gap-2">
        <ImagePlus className="h-4 w-4 text-destaque-forte" aria-hidden />
        <strong className="flex-1">Banner da ficha</strong>
        <button type="button" onClick={aoFechar} className="text-texto-apagado hover:text-texto" aria-label="Fechar banner">
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <label className="botao-secundario cursor-pointer py-2 text-sm">
          {preparando ? "Preparando…" : "Enviar foto ou GIF"}
          <input type="file" accept="image/*" className="sr-only" disabled={preparando} onChange={(e) => void escolher(e.target.files?.[0])} />
        </label>
        <form
          className="flex min-w-0 flex-1 gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!/^https:\/\/\S+$/.test(link)) return setErro("Cole um link que comece com https://");
            aoMudarUrl(link);
            setLink("");
          }}
        >
          <input className="campo min-w-0 py-2 text-sm" placeholder="ou cole o link de uma imagem/GIF" value={link} onChange={(e) => setLink(e.target.value)} aria-label="Link do banner" />
          <button type="submit" className="botao-secundario shrink-0 px-3 py-2 text-sm">
            Usar
          </button>
        </form>
      </div>
      {erro && (
        <p role="alert" className="text-xs text-perigo">
          {erro}
        </p>
      )}

      {url && (
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="space-y-2">
            {segmento(ajustes.modo, [{ v: "topo", t: "Só no topo" }, { v: "fundo", t: "Ficha inteira" }], (modo) => mudar({ modo }), "Onde")}
            {ajustes.modo === "topo" &&
              segmento(ajustes.altura, [{ v: "baixo", t: "Baixo" }, { v: "medio", t: "Médio" }, { v: "alto", t: "Alto" }], (altura) => mudar({ altura }), "Altura")}
          </div>
          <div className="space-y-2">
            {deslizar("Posição", ajustes.posicao, 0, 100, 1, (posicao) => mudar({ posicao }), `${ajustes.posicao}%`)}
            {deslizar("Escurecer", ajustes.escurecer, 0, 0.9, 0.05, (escurecer) => mudar({ escurecer }), `${Math.round(ajustes.escurecer * 100)}%`)}
            {deslizar("Desfoque", ajustes.desfoque, 0, 12, 1, (desfoque) => mudar({ desfoque }), `${ajustes.desfoque}px`)}
          </div>
          <button type="button" onClick={() => aoMudarUrl("")} className="inline-flex items-center gap-1 text-xs text-texto-suave hover:text-perigo">
            <Trash2 className="h-3.5 w-3.5" aria-hidden /> Tirar o banner
          </button>
        </div>
      )}
    </div>
  );
}
