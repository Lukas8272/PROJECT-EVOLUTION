"use client";

import { FileUp, Sparkles } from "lucide-react";
import { useActionState } from "react";
import { criarSistema, type EstadoNovoSistema } from "../actions";

export function FormularioNovoSistema() {
  const [estado, acao, enviando] = useActionState<EstadoNovoSistema, FormData>(criarSistema, {});

  return (
    <form action={acao} className="space-y-5">
      <label className="block space-y-1.5">
        <span className="text-xs text-texto-suave">Nome do sistema</span>
        <input name="nome" className="campo font-titulo text-lg" maxLength={80} placeholder="Ex.: Metrish System" />
      </label>
      <label className="block space-y-1.5">
        <span className="text-xs text-texto-suave">Descrição curta (opcional)</span>
        <input name="descricao" className="campo" maxLength={300} placeholder="Aparece no card da tela Jogar" />
      </label>

      <div className="rounded-xl border border-dashed border-borda-forte p-4">
        <label className="block space-y-2">
          <span className="flex items-center gap-2 text-sm font-semibold">
            <FileUp className="h-4 w-4 text-destaque-forte" aria-hidden /> Importar de um arquivo (opcional)
          </span>
          <span className="block text-xs text-texto-apagado">
            Um .json exportado do construtor. Se o nome ficar vazio, usamos o do arquivo.
          </span>
          <input
            name="arquivo"
            type="file"
            accept="application/json,.json"
            className="block w-full text-sm text-texto-suave file:mr-3 file:rounded-lg file:border-0 file:bg-painel-elevado file:px-3 file:py-2 file:text-texto"
          />
        </label>
      </div>

      {estado.erro && (
        <p role="alert" className="rounded-lg border border-perigo/40 bg-perigo/10 px-3 py-2 text-sm text-perigo">
          {estado.erro}
        </p>
      )}

      <button type="submit" className="botao w-full sm:w-auto" disabled={enviando}>
        <Sparkles className="h-4 w-4" aria-hidden />
        {enviando ? "Criando…" : "Criar e abrir o construtor"}
      </button>
    </form>
  );
}
