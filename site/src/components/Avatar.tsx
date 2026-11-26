import { COR_PERFIL } from "@/lib/conta/aparencia";
import type { PerfilUsuario } from "@/lib/db/tipos";

/** Foto do usuário (link https) ou a inicial, com anel na cor de destaque do perfil. */
export function Avatar({ nome, perfil, tamanho = 40 }: { nome: string; perfil: PerfilUsuario; tamanho?: number }) {
  const cor = COR_PERFIL[perfil.cor];
  const temFoto = /^(https:\/\/|data:image\/)/.test(perfil.avatarUrl);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-painel-elevado font-titulo font-semibold"
      style={{ width: tamanho, height: tamanho, boxShadow: `0 0 0 ${Math.max(2, tamanho / 24)}px ${cor}`, color: cor, fontSize: tamanho * 0.42 }}
    >
      {temFoto ? (
        // eslint-disable-next-line @next/next/no-img-element -- foto externa escolhida pelo usuário
        <img src={perfil.avatarUrl} alt={`Foto de ${nome}`} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
      ) : (
        <span aria-hidden>{nome.charAt(0).toUpperCase()}</span>
      )}
    </span>
  );
}
