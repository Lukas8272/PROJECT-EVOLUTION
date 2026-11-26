import { redirect } from "next/navigation";
import { IconeMarca, Marca } from "@/components/Marca";
import { usuarioAtual } from "@/lib/auth/dal";
import { BotaoChaveAcesso } from "./BotaoChaveAcesso";
import { FormularioLogin } from "./FormularioLogin";

/** Lê o cookie para mandar quem já está logado direto para o início. */
export const instant = false;

export default async function PaginaLogin() {
  if (await usuarioAtual()) redirect("/");

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center border-b border-borda/60 px-6 py-4 sm:px-10">
        <Marca pequena />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="painel w-full max-w-md bg-gradient-to-b from-painel-elevado to-painel p-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-borda-forte text-destaque-forte">
            <IconeMarca className="h-10 w-10" />
          </div>
          <h1 className="font-titulo text-3xl font-semibold">Entrar na mesa</h1>
          <p className="mt-2 mb-6 text-sm text-texto-suave">Use o seu nome cadastrado e a sua senha (ou a do grupo).</p>
          <FormularioLogin />
          <div className="my-5 flex items-center gap-3 text-xs text-texto-apagado">
            <span className="h-px flex-1 bg-borda" /> ou <span className="h-px flex-1 bg-borda" />
          </div>
          <BotaoChaveAcesso />
        </div>
      </main>
    </div>
  );
}
