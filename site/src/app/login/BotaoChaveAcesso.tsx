"use client";

import { startAuthentication } from "@simplewebauthn/browser";
import { Fingerprint } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { finalizarLoginComChave, iniciarLoginComChave } from "./actions";

/** Entrar com a chave de acesso do aparelho (digital, rosto ou PIN), sem senha. */
export function BotaoChaveAcesso() {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [aguardando, setAguardando] = useState(false);

  async function entrar() {
    setErro(null);
    setAguardando(true);
    try {
      const opcoes = await iniciarLoginComChave();
      const resposta = await startAuthentication({ optionsJSON: opcoes });
      const r = await finalizarLoginComChave(resposta);
      if (r.erro) setErro(r.erro);
      else router.replace("/");
    } catch (e) {
      // Cancelar a janela do aparelho não é erro de verdade.
      if (!(e instanceof Error && e.name === "NotAllowedError")) setErro("Não foi possível usar a chave de acesso neste aparelho.");
    } finally {
      setAguardando(false);
    }
  }

  return (
    <div className="space-y-2">
      <button type="button" onClick={entrar} className="botao-secundario w-full" disabled={aguardando}>
        <Fingerprint className="h-4 w-4" aria-hidden />
        {aguardando ? "Aguardando o aparelho…" : "Entrar com chave de acesso"}
      </button>
      {erro && (
        <p role="alert" className="text-sm text-perigo">
          {erro}
        </p>
      )}
    </div>
  );
}
