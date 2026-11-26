import { LogOut } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { BarraInferior } from "@/components/BarraInferior";
import { Marca } from "@/components/Marca";
import { MenuLateral } from "@/components/MenuLateral";
import { sair } from "@/app/login/actions";
import { exigirUsuario } from "@/lib/auth/dal";
import { usandoBancoLocal } from "@/lib/db";

/**
 * Todas as telas internas dependem de quem está logado (cookie + banco), então
 * renderizam no servidor a cada acesso em vez de virar página estática.
 * Ver node_modules/next/dist/docs/01-app/02-guides/authentication-with-cache-components.md
 */
export const instant = false;

export default async function LayoutApp({ children }: LayoutProps<"/">) {
  const usuario = await exigirUsuario();
  const ehDono = usuario.papel === "dono";

  return (
    <div className="mx-auto flex min-h-screen max-w-[1500px] gap-6 lg:p-6">
      {/* Computador: menu lateral fixo */}
      <aside className="painel sticky top-6 hidden h-[calc(100vh-3rem)] w-72 shrink-0 p-0 lg:block">
        <MenuLateral ehDono={ehDono} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Celular: barra superior compacta */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-borda/70 bg-fundo/85 px-4 py-3 backdrop-blur-lg lg:hidden">
          <Marca pequena />
          <div className="flex items-center gap-3">
            <form action={sair}>
              <button
                type="submit"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-painel-elevado text-destaque-forte"
                aria-label="Sair"
              >
                <LogOut className="h-[18px] w-[18px]" aria-hidden />
              </button>
            </form>
            <Link href="/conta" aria-label="Minha conta" className="rounded-full">
              <Avatar nome={usuario.nome} perfil={usuario.perfil} tamanho={36} />
            </Link>
          </div>
        </header>

        <div className="flex items-center justify-between gap-2 px-4 pt-4 text-sm text-texto-suave lg:px-1 lg:pt-0">
          <Link href="/conta" className="hidden items-center gap-2 hover:text-texto lg:inline-flex">
            <Avatar nome={usuario.nome} perfil={usuario.perfil} tamanho={28} />
            <span>
              Olá, <strong className="text-texto">{usuario.nome}</strong>
              {ehDono && <span className="ml-2 text-xs text-destaque-forte">(dono)</span>}
            </span>
          </Link>
          <span className="lg:hidden">
            Olá, <strong className="text-texto">{usuario.nome}</strong>
          </span>
          {usandoBancoLocal() && (
            <span className="rounded-full border border-aviso/40 px-2.5 py-0.5 text-xs text-aviso" title="Dados salvos em site/.dados-dev">
              banco local
            </span>
          )}
        </div>

        {/* pb no celular para o conteúdo não ficar atrás da barra inferior */}
        <main className="flex-1 px-4 pt-4 pb-28 lg:px-0 lg:pb-0">{children}</main>
      </div>

      <BarraInferior ehDono={ehDono} />
    </div>
  );
}
