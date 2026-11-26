"use client";

import { Check } from "lucide-react";
import { useActionState, useCallback, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { BANNER_PERFIL, COR_PERFIL } from "@/lib/conta/aparencia";
import { BANNERS_PERFIL, CORES_PERFIL, type PerfilUsuario } from "@/lib/db/tipos";
import { salvarPerfil, type Resultado } from "./actions";
import { Aviso } from "./Aviso";
import { EditorFoto } from "./EditorFoto";

/** Edição do perfil público com prévia ao vivo do cartão (como os outros jogadores veem). */
export function FormularioPerfil({ nome, perfil }: { nome: string; perfil: PerfilUsuario }) {
  const [estado, acao, enviando] = useActionState<Resultado, FormData>(salvarPerfil, {});
  const [rascunho, setRascunho] = useState(perfil);
  const mudar = (patch: Partial<PerfilUsuario>) => setRascunho((p) => ({ ...p, ...patch }));
  const mudarFoto = useCallback((avatarUrl: string) => setRascunho((p) => ({ ...p, avatarUrl })), []);

  return (
    <form action={acao} className="grid gap-4 lg:grid-cols-[1fr_20rem]">
      <div className="painel space-y-6">
        <label className="block space-y-1.5">
          <span className="text-xs text-texto-suave">Descrição</span>
          <textarea
            name="descricao"
            className="campo min-h-24"
            maxLength={300}
            value={rascunho.descricao}
            onChange={(e) => mudar({ descricao: e.target.value })}
            placeholder="Mestre de sexta, jogador de domingo, colecionador de d20 azarados…"
          />
          <span className="block text-right text-xs text-texto-apagado">{rascunho.descricao.length}/300</span>
        </label>

        <div className="space-y-1.5">
          <span className="text-xs text-texto-suave">Foto</span>
          <input type="hidden" name="avatarUrl" value={rascunho.avatarUrl} />
          <EditorFoto valor={rascunho.avatarUrl} aoMudar={mudarFoto} />
        </div>

        <fieldset className="space-y-2">
          <legend className="text-xs text-texto-suave">Cor de destaque</legend>
          <input type="hidden" name="cor" value={rascunho.cor} />
          <div className="flex flex-wrap gap-2">
            {CORES_PERFIL.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => mudar({ cor: c })}
                aria-label={`Cor ${c}`}
                aria-pressed={rascunho.cor === c}
                className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition ${
                  rascunho.cor === c ? "scale-110 border-texto" : "border-transparent"
                }`}
                style={{ background: COR_PERFIL[c] }}
              >
                {rascunho.cor === c && <Check className="h-4 w-4 text-fundo" aria-hidden />}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-xs text-texto-suave">Banner</legend>
          <input type="hidden" name="banner" value={rascunho.banner} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {BANNERS_PERFIL.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => mudar({ banner: b })}
                aria-pressed={rascunho.banner === b}
                className={`h-16 rounded-xl border-2 text-left text-xs font-semibold transition ${
                  rascunho.banner === b ? "border-texto" : "border-transparent opacity-80 hover:opacity-100"
                }`}
                style={{ background: BANNER_PERFIL[b].css }}
              >
                <span className="m-2 inline-block rounded bg-fundo/60 px-1.5 py-0.5">{BANNER_PERFIL[b].nome}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="botao" disabled={enviando}>
            <Check className="h-4 w-4" aria-hidden /> {enviando ? "Salvando…" : "Salvar perfil"}
          </button>
          <Aviso estado={estado} />
        </div>
      </div>

      {/* Prévia do cartão */}
      <aside className="h-fit space-y-2 lg:sticky lg:top-6">
        <span className="text-xs text-texto-suave">Prévia do seu cartão</span>
        <div className="overflow-hidden rounded-3xl border border-borda-forte bg-painel">
          <div className="h-24" style={{ background: BANNER_PERFIL[rascunho.banner].css }} />
          <div className="-mt-12 flex flex-col items-center gap-2 px-5 pb-6 text-center">
            <Avatar nome={nome} perfil={rascunho} tamanho={88} />
            <span className="font-titulo text-xl font-semibold" style={{ color: COR_PERFIL[rascunho.cor] }}>
              {nome}
            </span>
            <span className="line-clamp-4 text-sm text-texto-suave">{rascunho.descricao || "Sem descrição."}</span>
          </div>
        </div>
      </aside>
    </form>
  );
}
