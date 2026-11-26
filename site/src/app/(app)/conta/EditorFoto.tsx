"use client";

import { ImageUp, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const TAM = 256; // a foto final é 256×256 em WebP (~20–40 KB)

/**
 * Enviar foto do computador/celular e ajustar: zoom, posição e giro.
 * O recorte é feito no navegador; o resultado vira uma imagem pequena (data URL).
 */
export function EditorFoto({ valor, aoMudar }: { valor: string; aoMudar: (url: string) => void }) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [x, setX] = useState(0);
  const [y, setY] = useState(0);
  const [giro, setGiro] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!img || !canvas.current) return;
    const ctx = canvas.current.getContext("2d")!;
    ctx.clearRect(0, 0, TAM, TAM);
    const escala = (TAM / Math.min(img.width, img.height)) * zoom;
    ctx.save();
    ctx.translate(TAM / 2 + (x / 100) * TAM, TAM / 2 + (y / 100) * TAM);
    ctx.rotate((giro * Math.PI) / 180);
    ctx.drawImage(img, (-img.width * escala) / 2, (-img.height * escala) / 2, img.width * escala, img.height * escala);
    ctx.restore();
    aoMudar(canvas.current.toDataURL("image/webp", 0.85));
  }, [img, zoom, x, y, giro, aoMudar]);

  function escolher(arquivo: File | undefined) {
    setErro(null);
    if (!arquivo) return;
    if (!arquivo.type.startsWith("image/")) return setErro("Escolha um arquivo de imagem.");
    if (arquivo.size > 10 * 1024 * 1024) return setErro("Imagem grande demais (máximo 10 MB).");
    const nova = new Image();
    nova.onload = () => {
      setZoom(1);
      setX(0);
      setY(0);
      setGiro(0);
      setImg(nova);
    };
    nova.onerror = () => setErro("Não foi possível abrir essa imagem.");
    nova.src = URL.createObjectURL(arquivo);
  }

  const controle = (rotulo: string, v: number, set: (n: number) => void, min: number, max: number, passo = 1) => (
    <label className="flex items-center gap-3 text-xs text-texto-suave">
      <span className="w-14">{rotulo}</span>
      <input type="range" min={min} max={max} step={passo} value={v} onChange={(e) => set(Number(e.target.value))} className="flex-1 accent-[var(--destaque)]" />
    </label>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4">
        <canvas
          ref={canvas}
          width={TAM}
          height={TAM}
          className={`h-28 w-28 rounded-full border-2 border-borda-forte bg-fundo ${img ? "" : "hidden"}`}
          aria-label="Prévia da foto recortada"
        />
        <label className="botao cursor-pointer">
          <ImageUp className="h-4 w-4" aria-hidden /> {img || valor ? "Trocar foto" : "Enviar foto"}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => escolher(e.target.files?.[0])} />
        </label>
        {(img || valor) && (
          <button
            type="button"
            className="botao-secundario"
            onClick={() => {
              setImg(null);
              aoMudar("");
            }}
          >
            <Trash2 className="h-4 w-4" aria-hidden /> Remover
          </button>
        )}
      </div>
      {img && (
        <div className="max-w-sm space-y-2">
          {controle("Zoom", zoom, setZoom, 1, 4, 0.05)}
          {controle("Horizontal", x, setX, -50, 50)}
          {controle("Vertical", y, setY, -50, 50)}
          {controle("Girar", giro, setGiro, -180, 180)}
        </div>
      )}
      {erro && <p className="text-sm text-perigo">{erro}</p>}
    </div>
  );
}
