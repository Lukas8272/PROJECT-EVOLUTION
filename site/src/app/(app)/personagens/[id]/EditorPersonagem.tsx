"use client";

import { ArrowLeft, Check, CloudOff, ImageIcon, ImagePlus, Loader2, Radio, Trash2, UserRound } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { FichaVisual, type RolagemParaRegistro } from "@/components/ficha/FichaVisual";
import { BANNER_PADRAO, type AjustesBanner, type AparenciaFicha, type MudancaPersonagem } from "@/lib/db/tipos";
import type { Definicao, ValorCampo, ValoresFicha } from "@/lib/sistemas/definicao";
import { EditorFoto } from "../../conta/EditorFoto";
import { juntarRemoto } from "@/lib/personagens/aoVivo";
import type { AtualizacaoFicha, ResultadoSalvar } from "../actions";
import { classeAlturaBanner, EditorBanner, FundoBanner } from "./Banner";

interface Props {
  id: string;
  sistemaId: string;
  nomeSistema: string;
  definicao: Definicao;
  inicial: { nome: string; retratoUrl: string; bannerUrl: string; valores: ValoresFicha; aparencia: AparenciaFicha; alteradoEm: string };
  /** Busca a versão do servidor se ela mudou (ficha ao vivo). */
  lerAoVivo: (id: string, conhecido: string) => Promise<AtualizacaoFicha>;
  salvar: (id: string, mudanca: MudancaPersonagem) => Promise<ResultadoSalvar>;
  /** Só o dono apaga (o mestre da mesa edita, mas não apaga). */
  remover?: () => Promise<void>;
  voltarPara: string;
  /** "mestre" quando quem abriu é o mestre da mesa (edita os campos só do mestre). */
  papel: "mestre" | "jogador";
  registrarRolagem: (dados: RolagemParaRegistro) => Promise<void>;
}

type Estado = "salvo" | "pendente" | "salvando" | "erro";

/** Espera o jogador parar de digitar antes de salvar. */
const ESPERA_MS = 800;

/** Ficha de um personagem salvo: tudo que muda é salvo sozinho no servidor. */
/** De quanto em quanto tempo a ficha pergunta ao servidor se algo mudou. */
const INTERVALO_AO_VIVO_MS = 3000;

export function EditorPersonagem({ id, nomeSistema, definicao, inicial, salvar, remover, voltarPara, papel, registrarRolagem, lerAoVivo }: Props) {
  const [nome, setNome] = useState(inicial.nome);
  const [retrato, setRetrato] = useState(inicial.retratoUrl);
  const [valores, setValores] = useState<ValoresFicha>(inicial.valores);
  // Cópia dos valores atuais para a consulta ao vivo comparar sem esperar o React.
  const valoresAtuais = useRef(valores);
  useEffect(() => {
    valoresAtuais.current = valores;
  }, [valores]);
  const [trocandoRetrato, setTrocandoRetrato] = useState(false);
  const [banner, setBanner] = useState(inicial.bannerUrl);
  const [ajustesBanner, setAjustesBanner] = useState<AjustesBanner>(inicial.aparencia.banner ?? BANNER_PADRAO);
  const [editandoBanner, setEditandoBanner] = useState(false);
  // Última aparência conhecida: a ficha manda layout/cores; o banner é ajustado aqui. As duas se juntam.
  const aparenciaAtual = useRef<AparenciaFicha>(inicial.aparencia);
  const salvarAparencia = (a: AparenciaFicha) => {
    aparenciaAtual.current = a;
    agendar({ aparencia: a });
  };
  const [estado, setEstado] = useState<Estado>("salvo");
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  // Versão do servidor que a tela já tem, e as que nós mesmos gravamos (não avisam).
  const versaoConhecida = useRef(inicial.alteradoEm);
  const minhasVersoes = useRef(new Set<string>());
  // Campos sendo enviados agora: a tela vence o servidor neles até o envio terminar.
  const emEnvio = useRef<Set<string>>(new Set());

  // Mudanças ainda não enviadas, juntadas num único pacote.
  const pendente = useRef<MudancaPersonagem>({});
  const relogio = useRef<ReturnType<typeof setTimeout> | null>(null);
  const enviando = useRef<Promise<void> | null>(null);

  const enviar = useCallback(async () => {
    if (relogio.current) clearTimeout(relogio.current);
    relogio.current = null;
    // Um envio por vez, para não chegar fora de ordem.
    if (enviando.current) await enviando.current;
    const pacote = pendente.current;
    if (Object.keys(pacote).length === 0) return;
    pendente.current = {};
    emEnvio.current = new Set(Object.keys(pacote.valores ?? {}));
    setEstado("salvando");
    const tarefa = salvar(id, pacote)
      .then((r) => {
        if (r.ok) {
          minhasVersoes.current.add(r.alteradoEm);
          versaoConhecida.current = r.alteradoEm;
          setErro(null);
          setEstado(Object.keys(pendente.current).length ? "pendente" : "salvo");
        } else {
          // Devolve o pacote para tentar de novo na próxima mudança.
          pendente.current = { ...pacote, ...pendente.current, valores: { ...pacote.valores, ...pendente.current.valores } };
          setErro(r.erro);
          setEstado("erro");
        }
      })
      .catch(() => {
        pendente.current = { ...pacote, ...pendente.current, valores: { ...pacote.valores, ...pendente.current.valores } };
        setErro("Sem conexão. Vou tentar de novo na próxima mudança.");
        setEstado("erro");
      });
    enviando.current = tarefa;
    await tarefa;
    enviando.current = null;
    emEnvio.current = new Set();
  }, [id, salvar]);

  const agendar = useCallback(
    (mudanca: MudancaPersonagem) => {
      // Valores se acumulam campo a campo (o servidor junta com o que já está salvo).
      const valores = mudanca.valores ? { ...pendente.current.valores, ...mudanca.valores } : pendente.current.valores;
      pendente.current = { ...pendente.current, ...mudanca, ...(valores ? { valores } : {}) };
      setEstado("pendente");
      if (relogio.current) clearTimeout(relogio.current);
      relogio.current = setTimeout(() => void enviar(), ESPERA_MS);
    },
    [enviar],
  );

  // Ficha ao vivo: pergunta ao servidor se algo mudou (dano no combate, mestre editando).
  useEffect(() => {
    let parado = false;
    const t = setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      const r = await lerAoVivo(id, versaoConhecida.current).catch(() => null);
      if (!r || parado) return;
      versaoConhecida.current = r.alteradoEm;
      if (minhasVersoes.current.has(r.alteradoEm)) return;
      const protegidas = new Set([...Object.keys(pendente.current.valores ?? {}), ...emEnvio.current]);
      const junto = juntarRemoto(valoresAtuais.current, r.valores as ValoresFicha, protegidas);
      if (!pendente.current.nome) setNome(r.nome);
      if (junto.mudaram.length) {
        valoresAtuais.current = junto.valores;
        setValores(junto.valores);
        setAviso(papel === "mestre" ? "A ficha foi atualizada." : "O mestre ou o combate mudou sua ficha.");
      }
    }, INTERVALO_AO_VIVO_MS);
    return () => {
      parado = true;
      clearInterval(t);
    };
  }, [id, lerAoVivo, papel]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 4000);
    return () => clearTimeout(t);
  }, [aviso]);

  // Ao sair ou trocar de aba, salva o que faltou.
  useEffect(() => {
    const aoEsconder = () => {
      if (document.visibilityState === "hidden") void enviar();
    };
    const aoSair = (e: BeforeUnloadEvent) => {
      if (Object.keys(pendente.current).length) {
        void enviar();
        e.preventDefault();
      }
    };
    document.addEventListener("visibilitychange", aoEsconder);
    window.addEventListener("beforeunload", aoSair);
    return () => {
      document.removeEventListener("visibilitychange", aoEsconder);
      window.removeEventListener("beforeunload", aoSair);
    };
  }, [enviar]);

  const mudarValor = (chave: string, valor: ValorCampo) => {
    setValores({ ...valores, [chave]: valor });
    agendar({ valores: { [chave]: valor } });
  };

  const mudarRetrato = useCallback(
    (url: string) => {
      setRetrato(url);
      agendar({ retratoUrl: url });
    },
    [agendar],
  );

  const bannerNoFundo = Boolean(banner) && ajustesBanner.modo === "fundo";
  const bannerNoTopo = Boolean(banner) && ajustesBanner.modo === "topo";

  return (
    <div className={`relative space-y-4 ${bannerNoFundo ? "-m-2 overflow-hidden rounded-2xl p-2 sm:-m-3 sm:p-3" : ""}`}>
      {bannerNoFundo && <FundoBanner url={banner} ajustes={ajustesBanner} fundoFicha />}
      <div className="relative cartao-rpg flex items-center gap-3 px-4 py-3">
        <Link href={voltarPara} className="inline-flex items-center gap-2 font-semibold text-texto hover:text-destaque-forte">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Voltar
        </Link>
        <span className="truncate text-xs text-texto-apagado">{nomeSistema}</span>
        <span className="ml-auto hidden items-center gap-1 text-[11px] text-sucesso sm:inline-flex" title="A ficha se atualiza sozinha quando o mestre ou o combate mudam algo">
          <Radio className="h-3.5 w-3.5" aria-hidden /> ao vivo
        </span>
        <StatusSalvo estado={estado} erro={erro} />
      </div>

      <section
        className={`cartao-rpg cartao-moldura relative overflow-hidden p-4 ${bannerNoTopo ? `flex flex-col justify-end ${classeAlturaBanner(ajustesBanner)}` : ""}`}
        style={{ "--acento": "var(--info)" } as React.CSSProperties}
      >
        {bannerNoTopo && <FundoBanner url={banner} ajustes={ajustesBanner} />}
        <button
          type="button"
          onClick={() => setEditandoBanner((v) => !v)}
          aria-expanded={editandoBanner}
          className="absolute top-2 right-2 z-10 inline-flex items-center gap-1.5 rounded-lg border border-borda-forte bg-painel/80 px-2.5 py-1.5 text-xs text-texto-suave backdrop-blur hover:text-texto"
        >
          <ImagePlus className="h-3.5 w-3.5" aria-hidden /> {banner ? "Banner" : "Pôr banner"}
        </button>
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end">
          <button
            type="button"
            onClick={() => setTrocandoRetrato((v) => !v)}
            className="group relative flex h-32 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-borda-forte bg-fundo/70"
            aria-label="Trocar retrato"
            aria-expanded={trocandoRetrato}
          >
            {retrato ? (
              // eslint-disable-next-line @next/next/no-img-element -- imagem pequena guardada no personagem
              <img src={retrato} alt="" className="h-full w-full object-cover" />
            ) : (
              <UserRound className="h-10 w-10 text-texto-apagado" aria-hidden />
            )}
            <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-black/70 py-1 text-[11px] text-texto opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
              <ImageIcon className="h-3 w-3" aria-hidden /> Trocar
            </span>
          </button>
          <div className="min-w-0 flex-1">
            <label htmlFor="nome-personagem" className="text-[11px] tracking-[0.18em] text-texto-suave uppercase">
              Personagem
            </label>
            <input
              id="nome-personagem"
              value={nome}
              maxLength={80}
              onChange={(e) => {
                setNome(e.target.value);
                if (e.target.value.trim()) agendar({ nome: e.target.value.trim() });
              }}
              className="mt-1 w-full border-b border-transparent bg-transparent font-titulo text-3xl font-semibold text-texto outline-none focus:border-destaque"
            />
          </div>
          {remover && (
          <form
            action={remover}
            onSubmit={(e) => {
              if (!confirm(`Apagar "${nome}" para sempre? Não dá para desfazer.`)) e.preventDefault();
            }}
          >
            <button type="submit" className="botao-secundario min-h-10 px-3 py-1.5 text-sm text-perigo">
              <Trash2 className="h-4 w-4" aria-hidden /> Apagar
            </button>
          </form>
          )}
        </div>
        {trocandoRetrato && (
          <div className="relative mt-4 border-t border-borda pt-4">
            <EditorFoto valor={retrato} aoMudar={mudarRetrato} />
          </div>
        )}
      </section>

      {aviso && (
        <p role="status" className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-sucesso/50 bg-painel/95 px-4 py-2 text-sm shadow-xl backdrop-blur lg:bottom-6">
          {aviso}
        </p>
      )}

      {editandoBanner && (
        <div className="relative">
          <EditorBanner
            url={banner}
            ajustes={ajustesBanner}
            aoMudarUrl={(url) => {
              setBanner(url);
              agendar({ bannerUrl: url });
            }}
            aoMudarAjustes={(ajustes) => {
              setAjustesBanner(ajustes);
              salvarAparencia({ ...aparenciaAtual.current, banner: ajustes });
            }}
            aoFechar={() => setEditandoBanner(false)}
          />
        </div>
      )}

      <div className="relative">
      <FichaVisual
        definicao={definicao}
        valores={valores}
        aoMudar={mudarValor}
        papel={papel}
        registrarRolagem={registrarRolagem}
        aparencia={inicial.aparencia}
        aoMudarAparencia={(aparencia) => salvarAparencia({ ...aparencia, banner: aparenciaAtual.current.banner })}
      />
      </div>
    </div>
  );
}

function StatusSalvo({ estado, erro }: { estado: Estado; erro: string | null }) {
  const base = "inline-flex shrink-0 items-center gap-1.5 text-xs max-sm:ml-auto";
  if (estado === "erro")
    return (
      <span className={`${base} text-perigo`} role="alert" title={erro ?? undefined}>
        <CloudOff className="h-4 w-4" aria-hidden /> Não salvou
      </span>
    );
  if (estado === "salvo")
    return (
      <span className={`${base} text-texto-apagado`}>
        <Check className="h-4 w-4 text-sucesso" aria-hidden /> Salvo
      </span>
    );
  return (
    <span className={`${base} text-texto-suave`} aria-live="polite">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Salvando…
    </span>
  );
}
