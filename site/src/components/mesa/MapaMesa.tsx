"use client";

import {
  ArrowLeft,
  ArrowUpRight,
  Circle,
  Eraser,
  EyeOff,
  Hand,
  Maximize,
  Minus,
  MousePointer2,
  PanelRight,
  Pencil,
  Plus,
  Square,
  Swords,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AcaoCombate, EstadoMapa, InfoToken, ResultadoCombate, ResultadoOperacao } from "@/app/(app)/mesas/[id]/mapa/actions";
import { COR_BARRA } from "@/components/ficha/FichaVisual";
import { reduzirImagem } from "@/lib/imagem";
import { CORES_MAPA, novoIdMapa, type Desenho, type Mapa, type TipoDesenho, type Token } from "@/lib/mesas/mapa";
import { aplicarOperacao, type ContextoMapa, type Operacao } from "@/lib/mesas/operacoes-mapa";
import { quemJoga } from "@/lib/mesas/combate";
import { podeMoverToken } from "@/lib/mesas/permissoes";
import { PainelCombate, type BotaoRolagem } from "./PainelCombate";

type Ferramenta = "mao" | "mover" | TipoDesenho | "borracha";

const FERRAMENTAS: { id: Ferramenta; rotulo: string; icone: LucideIcon; desenha?: boolean }[] = [
  { id: "mao", rotulo: "Mover a visão", icone: Hand },
  { id: "mover", rotulo: "Mover tokens", icone: MousePointer2 },
  { id: "livre", rotulo: "Caneta", icone: Pencil, desenha: true },
  { id: "linha", rotulo: "Linha", icone: Minus, desenha: true },
  { id: "seta", rotulo: "Seta", icone: ArrowUpRight, desenha: true },
  { id: "retangulo", rotulo: "Retângulo", icone: Square, desenha: true },
  { id: "circulo", rotulo: "Círculo", icone: Circle, desenha: true },
  { id: "borracha", rotulo: "Borracha (toque num desenho)", icone: Eraser, desenha: true },
];

interface Personagem {
  id: string;
  nome: string;
  donoId: string;
}

interface Props {
  mesaId: string;
  nomeMesa: string;
  inicial: EstadoMapa & { mapa: Mapa };
  usuarioId: string;
  mestre: boolean;
  podeDesenhar: boolean;
  personagens: Personagem[];
  ler: (mesaId: string, versao: number) => Promise<EstadoMapa>;
  operar: (mesaId: string, op: Operacao) => Promise<ResultadoOperacao>;
  agirNoCombate: (mesaId: string, acao: AcaoCombate) => Promise<ResultadoCombate>;
  /** Botões de rolagem da ficha do sistema (ações no combate). */
  rolagens: BotaoRolagem[];
  temIniciativa: boolean;
}

interface Flutuante {
  id: string;
  tokenId: string;
  valor: number;
}

interface Visao {
  x: number;
  y: number;
  escala: number;
}

type Gesto =
  | { tipo: "pan"; id: number; inicio: { x: number; y: number }; visao: Visao }
  | { tipo: "token"; id: number; tokenId: string; dx: number; dy: number; moveu: boolean }
  | { tipo: "desenho"; id: number }
  | { tipo: "pinca"; distancia: number; visao: Visao; centro: { x: number; y: number } };

const INTERVALO_MS = 2000;

export function MapaMesa({
  mesaId,
  nomeMesa,
  inicial,
  usuarioId,
  mestre,
  podeDesenhar,
  personagens,
  ler,
  operar,
  agirNoCombate,
  rolagens,
  temIniciativa,
}: Props) {
  const [mapa, setMapa] = useState<Mapa>(inicial.mapa);
  const [info, setInfo] = useState<Record<string, InfoToken>>(inicial.personagens);
  const [ferramenta, setFerramenta] = useState<Ferramenta>("mover");
  const [cor, setCor] = useState<string>(CORES_MAPA[0]);
  const [espessura, setEspessura] = useState(4);
  const [visao, setVisao] = useState<Visao>({ x: 0, y: 0, escala: 1 });
  const [arrasto, setArrasto] = useState<{ tokenId: string; x: number; y: number } | null>(null);
  const [rascunho, setRascunho] = useState<Desenho | null>(null);
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [painel, setPainel] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  const [combateAberto, setCombateAberto] = useState(inicial.mapa.combate.ativo);
  const [resultado, setResultado] = useState<string | null>(null);
  const [flutuantes, setFlutuantes] = useState<Flutuante[]>([]);
  // Entradas do log já vistas: só as novas viram número flutuante no mapa.
  const logVisto = useRef(new Set(inicial.mapa.combate.log.map((l) => l.id)));

  const caixa = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const tamanhoCaixa = useRef({ w: 800, h: 600 });
  const [caixaTam, setCaixaTam] = useState({ w: 800, h: 600 });
  const versaoServidor = useRef(inicial.mapa.versao);
  const gesto = useRef<Gesto | null>(null);
  const ponteiros = useRef(new Map<number, { x: number; y: number }>());
  const ajustado = useRef(false);

  const ctx: ContextoMapa = useMemo(() => ({ usuarioId, mestre, podeDesenhar, personagens }), [usuarioId, mestre, podeDesenhar, personagens]);
  const ferramentaDesenha = FERRAMENTAS.find((f) => f.id === ferramenta)?.desenha ?? false;
  const g = mapa.grade.tamanho;

  // ---------- sincronização ----------

  const buscar = useCallback(async () => {
    try {
      const estado = await ler(mesaId, versaoServidor.current);
      setOnline(true);
      setInfo(estado.personagens);
      if (estado.mapa) {
        versaoServidor.current = estado.mapa.versao;
        setMapa(estado.mapa);
        const novos: Flutuante[] = [];
        for (const l of estado.mapa.combate.log) {
          if (logVisto.current.has(l.id)) continue;
          logVisto.current.add(l.id);
          if (l.efeito) novos.push({ id: l.id, tokenId: l.efeito.tokenId, valor: l.efeito.valor });
        }
        if (novos.length) {
          setFlutuantes((f) => [...f, ...novos]);
          setTimeout(() => setFlutuantes((f) => f.filter((x) => !novos.some((n) => n.id === x.id))), 2600);
        }
      }
    } catch {
      setOnline(false);
    }
  }, [ler, mesaId]);

  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible" && !gesto.current) void buscar();
    }, INTERVALO_MS);
    return () => clearInterval(t);
  }, [buscar]);

  /** Mostra a mudança na hora e manda para o servidor; depois a próxima leitura confirma. */
  const executar = useCallback(
    async (op: Operacao) => {
      try {
        setMapa((m) => aplicarOperacao(m, op, ctx));
      } catch (e) {
        setErro(e instanceof Error ? e.message : "Não dá para fazer isso.");
        return;
      }
      const r = await operar(mesaId, op).catch(() => ({ ok: false as const, erro: "Sem conexão com o servidor." }));
      if (!r.ok) setErro(r.erro);
      // Força buscar a versão do servidor (desfaz a mudança local se ela foi recusada).
      versaoServidor.current = -1;
      void buscar();
    },
    [buscar, ctx, mesaId, operar],
  );

  const agir = useCallback(
    async (acao: AcaoCombate) => {
      const r = await agirNoCombate(mesaId, acao).catch(() => ({ ok: false as const, erro: "Sem conexão com o servidor." }));
      if (r.ok) setResultado(r.texto);
      else setErro(r.erro);
      void buscar();
      return r;
    },
    [agirNoCombate, buscar, mesaId],
  );

  useEffect(() => {
    if (!resultado) return;
    const t = setTimeout(() => setResultado(null), 7000);
    return () => clearTimeout(t);
  }, [resultado]);

  // ---------- visão (zoom e posição) ----------

  const ajustarAoMapa = useCallback(() => {
    const { w, h } = tamanhoCaixa.current;
    const escala = Math.min(w / mapa.largura, h / mapa.altura) * 0.95;
    setVisao({ escala, x: mapa.largura / 2 - w / escala / 2, y: mapa.altura / 2 - h / escala / 2 });
  }, [mapa.largura, mapa.altura]);

  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const obs = new ResizeObserver(([e]) => {
      tamanhoCaixa.current = { w: e.contentRect.width, h: e.contentRect.height };
      setCaixaTam(tamanhoCaixa.current);
      if (!ajustado.current) {
        ajustado.current = true;
        ajustarAoMapa();
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [ajustarAoMapa]);

  const paraMapa = (clientX: number, clientY: number, v = visao) => {
    const r = svg.current!.getBoundingClientRect();
    return { x: v.x + (clientX - r.left) / v.escala, y: v.y + (clientY - r.top) / v.escala };
  };

  const zoomEm = (fator: number, clientX?: number, clientY?: number) => {
    setVisao((v) => {
      const r = svg.current!.getBoundingClientRect();
      const cx = clientX ?? r.left + r.width / 2;
      const cy = clientY ?? r.top + r.height / 2;
      const antes = { x: v.x + (cx - r.left) / v.escala, y: v.y + (cy - r.top) / v.escala };
      const escala = Math.min(6, Math.max(0.1, v.escala * fator));
      return { escala, x: antes.x - (cx - r.left) / escala, y: antes.y - (cy - r.top) / escala };
    });
  };

  // A roda do mouse precisa de listener não passivo para impedir a página de rolar.
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const roda = (e: WheelEvent) => {
      e.preventDefault();
      zoomEm(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX, e.clientY);
    };
    el.addEventListener("wheel", roda, { passive: false });
    return () => el.removeEventListener("wheel", roda);
  });

  // ---------- gestos ----------

  function aoApertar(e: React.PointerEvent<SVGSVGElement>) {
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    svg.current!.setPointerCapture(e.pointerId);

    // Dois dedos: pinça para zoom, cancela o que estava fazendo.
    if (ponteiros.current.size === 2) {
      const [a, b] = [...ponteiros.current.values()];
      setRascunho(null);
      setArrasto(null);
      gesto.current = {
        tipo: "pinca",
        distancia: Math.hypot(a.x - b.x, a.y - b.y),
        visao,
        centro: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      };
      return;
    }
    if (ponteiros.current.size > 2) return;

    const alvo = e.target as Element;
    const p = paraMapa(e.clientX, e.clientY);
    const tokenId = alvo.closest("[data-token]")?.getAttribute("data-token");
    const desenhoId = alvo.closest("[data-desenho]")?.getAttribute("data-desenho");
    const botaoMeio = e.button === 1 || e.button === 2;

    if (!botaoMeio && ferramenta === "borracha") {
      if (desenhoId) void executar({ op: "apagarDesenho", desenhoId });
      return;
    }
    if (!botaoMeio && ferramentaDesenha && podeDesenhar) {
      setSelecionado(null);
      const tipo = ferramenta as TipoDesenho;
      setRascunho({ id: novoIdMapa(), tipo, pontos: [p.x, p.y, p.x, p.y], cor, espessura, autorId: usuarioId });
      gesto.current = { tipo: "desenho", id: e.pointerId };
      return;
    }
    if (!botaoMeio && ferramenta === "mover" && tokenId) {
      const t = mapa.tokens.find((x) => x.id === tokenId);
      setSelecionado(tokenId);
      if (t && podeMoverToken(t, personagens, usuarioId, mestre)) {
        gesto.current = { tipo: "token", id: e.pointerId, tokenId, dx: p.x - t.x, dy: p.y - t.y, moveu: false };
        setArrasto({ tokenId, x: t.x, y: t.y });
      }
      return;
    }
    if (!tokenId) setSelecionado(null);
    gesto.current = { tipo: "pan", id: e.pointerId, inicio: { x: e.clientX, y: e.clientY }, visao };
  }

  function aoMover(e: React.PointerEvent<SVGSVGElement>) {
    if (!ponteiros.current.has(e.pointerId)) return;
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const atual = gesto.current;
    if (!atual) return;

    if (atual.tipo === "pinca" && ponteiros.current.size >= 2) {
      const [a, b] = [...ponteiros.current.values()];
      const fator = Math.hypot(a.x - b.x, a.y - b.y) / atual.distancia;
      const r = svg.current!.getBoundingClientRect();
      const v = atual.visao;
      const escala = Math.min(6, Math.max(0.1, v.escala * fator));
      const ponto = { x: v.x + (atual.centro.x - r.left) / v.escala, y: v.y + (atual.centro.y - r.top) / v.escala };
      const centro = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      setVisao({ escala, x: ponto.x - (centro.x - r.left) / escala, y: ponto.y - (centro.y - r.top) / escala });
      return;
    }
    if (atual.tipo === "pan" && atual.id === e.pointerId) {
      const v = atual.visao;
      setVisao({ ...v, x: v.x - (e.clientX - atual.inicio.x) / v.escala, y: v.y - (e.clientY - atual.inicio.y) / v.escala });
      return;
    }
    const p = paraMapa(e.clientX, e.clientY);
    if (atual.tipo === "token" && atual.id === e.pointerId) {
      atual.moveu = true;
      setArrasto({ tokenId: atual.tokenId, x: p.x - atual.dx, y: p.y - atual.dy });
      return;
    }
    if (atual.tipo === "desenho" && atual.id === e.pointerId) {
      setRascunho((d) => {
        if (!d) return d;
        if (d.tipo === "livre") {
          const [ux, uy] = d.pontos.slice(-2);
          // Ignora tremidinhas para não guardar milhares de pontos.
          if (Math.hypot(p.x - ux, p.y - uy) < 3 / visao.escala || d.pontos.length >= 1990) return d;
          return { ...d, pontos: [...d.pontos, p.x, p.y] };
        }
        return { ...d, pontos: [d.pontos[0], d.pontos[1], p.x, p.y] };
      });
    }
  }

  function aoSoltar(e: React.PointerEvent<SVGSVGElement>) {
    ponteiros.current.delete(e.pointerId);
    const atual = gesto.current;
    if (!atual) return;
    if (atual.tipo === "pinca") {
      if (ponteiros.current.size === 0) gesto.current = null;
      return;
    }
    if ("id" in atual && atual.id !== e.pointerId) return;
    gesto.current = null;

    if (atual.tipo === "token") {
      const fim = arrasto;
      setArrasto(null);
      if (atual.moveu && fim) void executar({ op: "mover", tokenId: atual.tokenId, x: fim.x, y: fim.y });
    }
    if (atual.tipo === "desenho" && rascunho) {
      const [x1, y1] = rascunho.pontos;
      const [x2, y2] = rascunho.pontos.slice(-2);
      const pontos = rascunho.pontos.map((n) => Math.round(n * 10) / 10);
      setRascunho(null);
      // Toque sem arrastar não vira desenho.
      if (Math.hypot(x2 - x1, y2 - y1) > 4 || pontos.length > 6) void executar({ op: "desenhar", desenho: { ...rascunho, pontos } });
    }
  }

  // Tecla Delete remove o token selecionado (mestre); Esc cancela.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, select")) return;
      if (e.key === "Escape") {
        setSelecionado(null);
        setRascunho(null);
      }
      if ((e.key === "Delete" || e.key === "Backspace") && selecionado && mestre) void executar({ op: "removerToken", tokenId: selecionado });
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [executar, mestre, selecionado]);

  // Some a mensagem de erro sozinha.
  useEffect(() => {
    if (!erro) return;
    const t = setTimeout(() => setErro(null), 4000);
    return () => clearTimeout(t);
  }, [erro]);

  // ---------- desenho ----------

  const largura = caixaTam.w / visao.escala;
  const altura = caixaTam.h / visao.escala;
  const tokenSel = mapa.tokens.find((t) => t.id === selecionado) ?? null;
  const noMapa = new Set(mapa.tokens.map((t) => t.personagemId).filter(Boolean));
  const centroVisao = () => ({ x: visao.x + largura / 2, y: visao.y + altura / 2 });

  return (
    <div className="relative h-[calc(100dvh-9.5rem)] min-h-[420px] overflow-hidden rounded-xl border border-borda bg-[#07070a] lg:h-[calc(100dvh-5rem)]" ref={caixa}>
      <svg
        ref={svg}
        className={`h-full w-full touch-none select-none ${ferramenta === "mao" ? "cursor-grab active:cursor-grabbing" : ferramentaDesenha ? "cursor-crosshair" : ""}`}
        viewBox={`${visao.x} ${visao.y} ${largura} ${altura}`}
        onPointerDown={aoApertar}
        onPointerMove={aoMover}
        onPointerUp={aoSoltar}
        onPointerCancel={aoSoltar}
        onContextMenu={(e) => e.preventDefault()}
        role="application"
        aria-label={`Mapa da mesa ${nomeMesa}`}
      >
        <defs>
          <pattern id="grade-mapa" width={g} height={g} patternUnits="userSpaceOnUse">
            <path d={`M ${g} 0 L 0 0 0 ${g}`} fill="none" stroke={mapa.grade.cor} strokeOpacity={mapa.grade.opacidade} strokeWidth={1.5} />
          </pattern>
        </defs>

        {mapa.fundo ? (
          <image href={mapa.fundo} x={0} y={0} width={mapa.largura} height={mapa.altura} preserveAspectRatio="none" />
        ) : (
          <rect x={0} y={0} width={mapa.largura} height={mapa.altura} fill="#14141b" />
        )}
        {mapa.grade.ativa && <rect x={0} y={0} width={mapa.largura} height={mapa.altura} fill="url(#grade-mapa)" pointerEvents="none" />}
        <rect x={0} y={0} width={mapa.largura} height={mapa.altura} fill="none" stroke="#ffffff" strokeOpacity={0.15} strokeWidth={2 / visao.escala} pointerEvents="none" />

        {mapa.desenhos.map((d) => (
          <FormaDesenho key={d.id} desenho={d} apagavel={ferramenta === "borracha" && (mestre || d.autorId === usuarioId)} />
        ))}
        {rascunho && <FormaDesenho desenho={rascunho} apagavel={false} />}

        {mapa.tokens.map((t) => {
          const pos = arrasto?.tokenId === t.id ? arrasto : t;
          return (
            <TokenMapa
              key={t.id}
              token={t}
              x={pos.x}
              y={pos.y}
              raio={(t.tamanho * g) / 2}
              info={t.personagemId ? info[t.personagemId] : undefined}
              selecionado={selecionado === t.id}
              meu={t.personagemId !== null && info[t.personagemId]?.donoId === usuarioId}
              daVez={quemJoga(mapa) === t.id}
            />
          );
        })}
        {flutuantes.map((f) => {
          const t = mapa.tokens.find((x) => x.id === f.tokenId);
          if (!t) return null;
          return (
            <text
              key={f.id}
              x={t.x}
              y={t.y - (t.tamanho * g) / 2 - 18}
              textAnchor="middle"
              fontSize={Math.max(16, g * 0.45)}
              fontWeight={800}
              fill={f.valor < 0 ? "#ef4444" : "#a5f36a"}
              stroke="#000"
              strokeWidth={4}
              paintOrder="stroke"
              className="numero-flutuante"
              pointerEvents="none"
            >
              {f.valor > 0 ? `+${f.valor}` : f.valor}
            </text>
          );
        })}
      </svg>

      {/* ---------- topo ---------- */}
      <div className="pointer-events-none absolute inset-x-2 top-2 flex items-start gap-2">
        <Link href={`/mesas/${mesaId}`} className="pointer-events-auto inline-flex items-center gap-2 rounded-lg border border-borda bg-painel/90 px-3 py-2 text-sm backdrop-blur">
          <ArrowLeft className="h-4 w-4" aria-hidden /> <span className="max-w-[28vw] truncate sm:max-w-[40vw]">{nomeMesa}</span>
        </Link>
        {!online && <span className="pointer-events-auto rounded-lg border border-aviso/60 bg-painel/90 px-2 py-2 text-xs text-aviso">Reconectando…</span>}
        {mapa.combate.ativo && (
          <div className="pointer-events-auto mx-auto hidden max-w-[50%] items-center gap-2 overflow-x-auto rounded-lg border border-borda bg-painel/90 px-2 py-1 backdrop-blur sm:flex">
            <span className="shrink-0 text-center text-[10px] leading-tight text-texto-apagado uppercase">
              Rodada
              <strong className="block text-base text-texto">{mapa.combate.rodada}</strong>
            </span>
            {mapa.combate.ordem.map((o, i) => {
              const t = mapa.tokens.find((x) => x.id === o.tokenId);
              if (!t) return null;
              const img = (t.personagemId && info[t.personagemId]?.retratoUrl) || t.imagem;
              return (
                <span key={o.tokenId} className={`flex shrink-0 flex-col items-center gap-0.5 rounded-md px-1 py-0.5 ${i === mapa.combate.vez ? "bg-destaque/25" : "opacity-70"}`} title={t.nome}>
                  <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border-2 text-[10px] font-bold" style={{ borderColor: i === mapa.combate.vez ? "var(--destaque)" : t.cor }}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- retrato pequeno do token */}
                    {img ? <img src={img} alt="" className="h-full w-full object-cover" /> : t.nome.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="max-w-14 truncate text-[10px]">{t.nome}</span>
                </span>
              );
            })}
          </div>
        )}
        <span className="ml-auto flex gap-1">
          <BotaoBarra icone={Swords} rotulo="Combate" ativo={combateAberto} onClick={() => setCombateAberto(!combateAberto)} />
          {/* No celular o zoom é na pinça; os botões só ocupariam espaço. */}
          <BotaoBarra icone={Plus} rotulo="Aproximar" onClick={() => zoomEm(1.25)} className="max-sm:hidden" />
          <BotaoBarra icone={Minus} rotulo="Afastar" onClick={() => zoomEm(1 / 1.25)} className="max-sm:hidden" />
          <BotaoBarra icone={Maximize} rotulo="Ver o mapa inteiro" onClick={ajustarAoMapa} />
          <BotaoBarra icone={PanelRight} rotulo="Painel do mapa" ativo={painel} onClick={() => setPainel(!painel)} />
        </span>
      </div>

      {resultado && (
        <div role="status" className="absolute right-2 bottom-24 z-20 max-w-xs rounded-xl border border-sucesso/50 bg-painel/95 p-3 text-sm shadow-xl backdrop-blur">
          <div className="flex items-start gap-2">
            <p className="min-w-0 flex-1 break-words">{resultado}</p>
            <button type="button" className="text-texto-apagado hover:text-texto" onClick={() => setResultado(null)} aria-label="Fechar resultado">
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      )}

      {combateAberto && (
        <PainelCombate
          mapa={mapa}
          info={info}
          usuarioId={usuarioId}
          mestre={mestre}
          rolagens={rolagens}
          temIniciativa={temIniciativa}
          executar={executar}
          agir={agir}
          aoFechar={() => setCombateAberto(false)}
        />
      )}

      {erro && (
        <p role="alert" className="absolute top-14 left-1/2 -translate-x-1/2 rounded-lg border border-perigo/60 bg-painel/95 px-3 py-2 text-sm text-perigo shadow-lg">
          {erro}
        </p>
      )}

      {/* ---------- token selecionado ---------- */}
      {tokenSel && (
        <div className={`absolute w-60 rounded-xl border border-borda bg-painel/95 p-3 text-sm shadow-xl backdrop-blur ${combateAberto ? "right-2 bottom-24 max-sm:hidden" : "top-14 left-2"}`}>
          <div className="mb-2 flex items-center gap-2">
            <strong className="min-w-0 flex-1 truncate">{tokenSel.nome}</strong>
            <button type="button" className="text-texto-apagado hover:text-texto" onClick={() => setSelecionado(null)} aria-label="Fechar">
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
          {tokenSel.personagemId && info[tokenSel.personagemId]?.barras.map((b) => (
            <p key={b.chave} className="text-xs text-texto-suave">
              {b.rotulo}: <span className="text-texto tabular-nums">{b.atual}/{b.maximo}</span>
            </p>
          ))}
          {mestre && (
            <div className="mt-2 space-y-2 border-t border-borda pt-2">
              <label className="flex items-center gap-2 text-xs text-texto-suave">
                Tamanho
                <input
                  type="range"
                  min={0.5}
                  max={4}
                  step={0.5}
                  value={tokenSel.tamanho}
                  onChange={(e) => void executar({ op: "editarToken", tokenId: tokenSel.id, tamanho: Number(e.target.value) })}
                  className="flex-1 accent-[var(--destaque)]"
                />
                <span className="w-6 tabular-nums">{tokenSel.tamanho}</span>
              </label>
              {!tokenSel.personagemId && (
                <form
                  className="flex items-center gap-2 text-xs text-texto-suave"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const v = Number(new FormData(e.currentTarget).get("vida"));
                    void executar({ op: "vidaToken", tokenId: tokenSel.id, maximo: v > 0 ? Math.round(v) : null });
                  }}
                >
                  Vida
                  <input name="vida" type="number" min={0} defaultValue={tokenSel.vida?.maximo ?? ""} key={tokenSel.vida?.maximo ?? "sem"} className="campo w-20 py-1 text-xs" placeholder="máx." />
                  <button type="submit" className="botao-secundario px-2 py-1 text-xs">
                    Definir
                  </button>
                </form>
              )}
              {tokenSel.vida && (
                <p className="text-xs text-texto-suave">
                  Vida: <span className="text-texto tabular-nums">{tokenSel.vida.atual}/{tokenSel.vida.maximo}</span>
                </p>
              )}
              <label className="flex items-center gap-2 text-xs text-texto-suave">
                <input type="checkbox" checked={tokenSel.oculto} onChange={(e) => void executar({ op: "editarToken", tokenId: tokenSel.id, oculto: e.target.checked })} />
                <EyeOff className="h-3.5 w-3.5" aria-hidden /> Escondido dos jogadores
              </label>
            </div>
          )}
          {(mestre || (tokenSel.personagemId && info[tokenSel.personagemId]?.donoId === usuarioId)) && (
            <button
              type="button"
              className="mt-2 inline-flex items-center gap-1 text-xs text-perigo"
              onClick={() => {
                void executar({ op: "removerToken", tokenId: tokenSel.id });
                setSelecionado(null);
              }}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden /> Tirar do mapa
            </button>
          )}
        </div>
      )}

      {/* ---------- painel ---------- */}
      {painel && (
        <PainelMapa
          mapa={mapa}
          mestre={mestre}
          usuarioId={usuarioId}
          personagens={personagens}
          noMapa={noMapa}
          aoFechar={() => setPainel(false)}
          executar={executar}
          centro={centroVisao}
          setErro={setErro}
          aoTrocarFundo={() => (ajustado.current = false)}
        />
      )}

      {/* ---------- ferramentas ---------- */}
      <div className="absolute inset-x-2 bottom-2 flex justify-center">
        <div className="flex max-w-full flex-col gap-1.5 overflow-x-auto rounded-xl border border-borda bg-painel/95 p-1.5 shadow-xl backdrop-blur">
          <div className="flex items-center gap-0.5">
            {FERRAMENTAS.filter((f) => !f.desenha || podeDesenhar).map((f) => (
              <BotaoBarra key={f.id} icone={f.icone} rotulo={f.rotulo} ativo={ferramenta === f.id} onClick={() => setFerramenta(f.id)} />
            ))}
            {mestre && (
              <>
                <span className="mx-1 h-6 w-px shrink-0 bg-borda" aria-hidden />
                <BotaoBarra
                  icone={Trash2}
                  rotulo="Apagar todos os desenhos"
                  onClick={() => {
                    if (confirm("Apagar todos os desenhos do mapa?")) void executar({ op: "limparDesenhos" });
                  }}
                />
              </>
            )}
          </div>
          {ferramentaDesenha && ferramenta !== "borracha" && (
            <div className="flex items-center gap-1.5 px-1">
              {CORES_MAPA.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCor(c)}
                  aria-label={`Cor ${c}`}
                  aria-pressed={cor === c}
                  className={`h-6 w-6 shrink-0 rounded-full border-2 transition ${cor === c ? "scale-110 border-white" : "border-borda-forte"}`}
                  style={{ background: c }}
                />
              ))}
              <label className="ml-2 flex items-center gap-1.5 text-[11px] text-texto-suave">
                {espessura}px
                <input type="range" min={1} max={24} value={espessura} onChange={(e) => setEspessura(Number(e.target.value))} className="w-20 accent-[var(--destaque)]" aria-label="Espessura" />
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function BotaoBarra({
  icone: I,
  rotulo,
  ativo = false,
  onClick,
  className = "",
}: {
  icone: LucideIcon;
  rotulo: string;
  ativo?: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={rotulo}
      title={rotulo}
      aria-pressed={ativo}
      className={`pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition ${className} ${
        ativo ? "border-destaque bg-destaque/25 text-texto" : "border-transparent bg-painel/90 text-texto-suave hover:text-texto"
      }`}
    >
      <I className="h-[18px] w-[18px]" aria-hidden />
    </button>
  );
}

function FormaDesenho({ desenho: d, apagavel }: { desenho: Desenho; apagavel: boolean }) {
  const [x1, y1] = d.pontos;
  const [x2, y2] = d.pontos.slice(-2);
  const comum = {
    stroke: d.cor,
    strokeWidth: d.espessura,
    fill: "none",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "data-desenho": d.id,
    // Com a borracha, a área de toque fica maior que o traço.
    style: apagavel ? { cursor: "pointer" } : undefined,
    pointerEvents: apagavel ? ("stroke" as const) : ("none" as const),
  };
  let forma: React.ReactNode;
  switch (d.tipo) {
    case "livre": {
      const pts = [];
      for (let i = 0; i < d.pontos.length; i += 2) pts.push(`${d.pontos[i]},${d.pontos[i + 1]}`);
      forma = <polyline points={pts.join(" ")} {...comum} />;
      break;
    }
    case "linha":
      forma = <line x1={x1} y1={y1} x2={x2} y2={y2} {...comum} />;
      break;
    case "seta": {
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const tam = Math.max(12, d.espessura * 3.5);
      const p1 = `${x2 - tam * Math.cos(ang - 0.45)},${y2 - tam * Math.sin(ang - 0.45)}`;
      const p2 = `${x2 - tam * Math.cos(ang + 0.45)},${y2 - tam * Math.sin(ang + 0.45)}`;
      forma = (
        <g data-desenho={d.id}>
          <line x1={x1} y1={y1} x2={x2} y2={y2} {...comum} />
          <polygon points={`${x2},${y2} ${p1} ${p2}`} fill={d.cor} pointerEvents="none" />
        </g>
      );
      break;
    }
    case "retangulo":
      forma = <rect x={Math.min(x1, x2)} y={Math.min(y1, y2)} width={Math.abs(x2 - x1)} height={Math.abs(y2 - y1)} {...comum} />;
      break;
    case "circulo":
      forma = <circle cx={x1} cy={y1} r={Math.hypot(x2 - x1, y2 - y1)} {...comum} />;
      break;
  }
  if (!apagavel) return forma;
  // Traço invisível mais grosso por baixo, para a borracha pegar fácil no celular.
  return (
    <g>
      {d.tipo === "livre" || d.tipo === "linha" || d.tipo === "seta" ? (
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={Math.max(18, d.espessura * 3)} data-desenho={d.id} pointerEvents="stroke" />
      ) : null}
      {forma}
    </g>
  );
}

function TokenMapa({
  token,
  x,
  y,
  raio,
  info,
  selecionado,
  meu,
  daVez,
}: {
  token: Token;
  x: number;
  y: number;
  raio: number;
  info?: InfoToken;
  selecionado: boolean;
  meu: boolean;
  daVez: boolean;
}) {
  const imagem = info?.retratoUrl || token.imagem;
  const barra =
    info?.barras.find((b) => b.maximo > 0) ??
    (token.vida
      ? { atual: token.vida.atual, maximo: token.vida.maximo, cor: "vermelho" as const, porcentagem: false, emAlerta: token.vida.atual / token.vida.maximo < 0.25 }
      : undefined);
  const idClip = `clip-${token.id}`;
  const larguraBarra = raio * 2.2;
  const iniciais = token.nome
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <g transform={`translate(${x} ${y})`} data-token={token.id} opacity={token.oculto ? 0.45 : 1} style={{ cursor: "grab" }}>
      <defs>
        <clipPath id={idClip}>
          <circle r={raio - 3} />
        </clipPath>
      </defs>
      {daVez && <circle r={raio + 9} fill="none" stroke="#a56bff" strokeWidth={4} strokeDasharray="10 6" className="anel-vez" />}
      <circle r={raio + 2} fill="#000" opacity={0.45} transform="translate(0 3)" />
      <circle r={raio} fill={token.cor} />
      {imagem ? (
        <image href={imagem} x={-raio} y={-raio} width={raio * 2} height={raio * 2} clipPath={`url(#${idClip})`} preserveAspectRatio="xMidYMid slice" />
      ) : (
        <>
          <circle r={raio - 3} fill="#1a1a22" />
          <text textAnchor="middle" dominantBaseline="central" fill="#eeeef2" fontSize={raio * 0.7} fontWeight={700}>
            {iniciais}
          </text>
        </>
      )}
      <circle r={raio - 1.5} fill="none" stroke={selecionado ? "#ffffff" : meu ? "#a5f36a" : token.cor} strokeWidth={selecionado ? 4 : 3} />
      {barra && (
        <g transform={`translate(${-larguraBarra / 2} ${raio + 6})`} pointerEvents="none">
          <rect width={larguraBarra} height={Math.max(8, raio * 0.28)} rx={3} fill="#000" opacity={0.75} />
          <rect
            width={larguraBarra * Math.max(0, Math.min(1, barra.atual / barra.maximo))}
            height={Math.max(8, raio * 0.28)}
            rx={3}
            fill={barra.emAlerta ? "#ef4444" : COR_BARRA[barra.cor]}
          />
          <text x={larguraBarra / 2} y={Math.max(8, raio * 0.28) / 2} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={Math.max(7, raio * 0.22)} fontWeight={700}>
            {barra.porcentagem ? `${Math.round((barra.atual / barra.maximo) * 100)}%` : `${barra.atual}/${barra.maximo}`}
          </text>
        </g>
      )}
      <text y={-raio - 6} textAnchor="middle" fill="#fff" fontSize={Math.max(9, raio * 0.3)} fontWeight={600} stroke="#000" strokeWidth={3} paintOrder="stroke" pointerEvents="none">
        {token.nome}
      </text>
    </g>
  );
}

function PainelMapa({
  mapa,
  mestre,
  usuarioId,
  personagens,
  noMapa,
  aoFechar,
  executar,
  centro,
  setErro,
  aoTrocarFundo,
}: {
  mapa: Mapa;
  mestre: boolean;
  usuarioId: string;
  personagens: Personagem[];
  noMapa: Set<string | null>;
  aoFechar: () => void;
  executar: (op: Operacao) => Promise<void>;
  centro: () => { x: number; y: number };
  setErro: (e: string) => void;
  aoTrocarFundo: () => void;
}) {
  const [nomeToken, setNomeToken] = useState("");
  const [corToken, setCorToken] = useState("#ef4444");
  const [linkFundo, setLinkFundo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const meus = personagens.filter((p) => mestre || p.donoId === usuarioId);

  async function trocarFundo(arquivo: File | undefined) {
    if (!arquivo) return;
    setEnviando(true);
    try {
      const img = await reduzirImagem(arquivo, 2048, 0.8);
      aoTrocarFundo();
      await executar({ op: "fundo", fundo: img.url, largura: Math.max(200, img.largura), altura: Math.max(200, img.altura) });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não deu para usar essa imagem.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <aside className="absolute top-14 right-2 bottom-24 w-[min(20rem,calc(100%-1rem))] space-y-4 overflow-y-auto rounded-xl border border-borda bg-painel/95 p-3 text-sm shadow-xl backdrop-blur">
      <div className="flex items-center">
        <h2 className="rotulo-lateral">Mapa</h2>
        <button type="button" className="ml-auto text-texto-apagado hover:text-texto" onClick={aoFechar} aria-label="Fechar painel">
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <section className="space-y-2">
        <h3 className="text-xs text-texto-suave">Personagens da mesa</h3>
        {meus.length === 0 && <p className="text-xs text-texto-apagado">Nenhum personagem seu nesta mesa.</p>}
        {meus.map((p) => (
          <div key={p.id} className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate">{p.nome}</span>
            {noMapa.has(p.id) ? (
              <span className="text-xs text-texto-apagado">no mapa</span>
            ) : (
              <button type="button" className="botao-secundario px-2 py-1 text-xs" onClick={() => void executar({ op: "colocarPersonagem", personagemId: p.id, ...centro() })}>
                Colocar
              </button>
            )}
          </div>
        ))}
      </section>

      {mestre && (
        <>
          <section className="space-y-2 border-t border-borda pt-3">
            <h3 className="text-xs text-texto-suave">Token do mestre (monstro, NPC)</h3>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!nomeToken.trim()) return;
                void executar({ op: "criarToken", nome: nomeToken.trim(), imagem: "", cor: corToken, ...centro() });
                setNomeToken("");
              }}
            >
              <input className="campo py-1.5 text-sm" placeholder="Nome" value={nomeToken} maxLength={60} onChange={(e) => setNomeToken(e.target.value)} aria-label="Nome do token" />
              <input type="color" value={corToken} onChange={(e) => setCorToken(e.target.value)} className="h-9 w-10 shrink-0 rounded border border-borda bg-transparent" aria-label="Cor do token" />
              <button type="submit" className="botao shrink-0 px-3 py-1.5" aria-label="Criar token">
                <Plus className="h-4 w-4" aria-hidden />
              </button>
            </form>
          </section>

          <section className="space-y-2 border-t border-borda pt-3">
            <h3 className="text-xs text-texto-suave">Imagem de fundo</h3>
            <label className="botao-secundario w-full cursor-pointer py-2 text-sm">
              {enviando ? "Preparando…" : "Enviar imagem do mapa"}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => void trocarFundo(e.target.files?.[0])} disabled={enviando} />
            </label>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!/^https:\/\/\S+$/.test(linkFundo)) return setErro("Cole um link https://");
                const img = new Image();
                img.onload = () => {
                  aoTrocarFundo();
                  const escala = Math.min(1, 4000 / Math.max(img.naturalWidth, img.naturalHeight));
                  void executar({
                    op: "fundo",
                    fundo: linkFundo,
                    largura: Math.max(200, Math.round(img.naturalWidth * escala)),
                    altura: Math.max(200, Math.round(img.naturalHeight * escala)),
                  });
                  setLinkFundo("");
                };
                img.onerror = () => setErro("Não consegui abrir esse link de imagem.");
                img.src = linkFundo;
              }}
            >
              <input className="campo py-1.5 text-sm" placeholder="ou cole um link https://" value={linkFundo} onChange={(e) => setLinkFundo(e.target.value)} aria-label="Link da imagem de fundo" />
              <button type="submit" className="botao-secundario shrink-0 px-2 py-1.5 text-xs">
                Usar
              </button>
            </form>
            {mapa.fundo && (
              <button
                type="button"
                className="text-xs text-texto-suave hover:text-perigo"
                onClick={() => {
                  aoTrocarFundo();
                  void executar({ op: "fundo", fundo: "", largura: 1600, altura: 1000 });
                }}
              >
                Tirar a imagem
              </button>
            )}
          </section>

          <section className="space-y-2 border-t border-borda pt-3">
            <h3 className="text-xs text-texto-suave">Grade</h3>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={mapa.grade.ativa} onChange={(e) => void executar({ op: "grade", grade: { ...mapa.grade, ativa: e.target.checked } })} />
              Mostrar e encaixar na grade
            </label>
            <label className="flex items-center gap-2 text-xs text-texto-suave">
              Quadrado
              <input
                type="range"
                min={24}
                max={160}
                step={4}
                value={mapa.grade.tamanho}
                onChange={(e) => void executar({ op: "grade", grade: { ...mapa.grade, tamanho: Number(e.target.value) } })}
                className="flex-1 accent-[var(--destaque)]"
              />
              <span className="w-10 tabular-nums">{mapa.grade.tamanho}px</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-texto-suave">
              Força
              <input
                type="range"
                min={0.04}
                max={0.6}
                step={0.02}
                value={mapa.grade.opacidade}
                onChange={(e) => void executar({ op: "grade", grade: { ...mapa.grade, opacidade: Number(e.target.value) } })}
                className="flex-1 accent-[var(--destaque)]"
              />
            </label>
          </section>
        </>
      )}
      <p className="border-t border-borda pt-3 text-[11px] text-texto-apagado">
        Dica: role a roda do mouse ou faça pinça com dois dedos para dar zoom. Botão direito ou a mão arrastam a visão.
      </p>
    </aside>
  );
}
