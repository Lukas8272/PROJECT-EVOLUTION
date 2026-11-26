"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Recarrega os dados da página de tempos em tempos (só com a aba visível).
 * Quando o Supabase Realtime entrar, isto vira atualização instantânea.
 */
export function Atualizador({ segundos = 10 }: { segundos?: number }) {
  const router = useRouter();
  const [ultima, setUltima] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") {
        router.refresh();
        setUltima(new Date());
      }
    }, segundos * 1000);
    return () => clearInterval(t);
  }, [router, segundos]);
  return (
    <button
      type="button"
      onClick={() => {
        router.refresh();
        setUltima(new Date());
      }}
      className="inline-flex items-center gap-1.5 text-xs text-texto-apagado hover:text-texto"
      title="Atualizar agora"
    >
      <RefreshCw className="h-3.5 w-3.5" aria-hidden /> atualiza a cada {segundos}s · {ultima.toLocaleTimeString("pt-BR")}
    </button>
  );
}
