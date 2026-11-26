import { KeyRound } from "lucide-react";
import { redirect } from "next/navigation";
import { sair } from "@/app/login/actions";
import { Marca } from "@/components/Marca";
import { precisaCriarSenha, usuarioAtual } from "@/lib/auth/dal";
import { FormularioCriarSenha } from "./FormularioCriarSenha";

export const instant = false;

export default async function PaginaCriarSenha() {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/login");
  if (!(await precisaCriarSenha(usuario.id))) redirect("/");

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center border-b border-borda/60 px-6 py-4 sm:px-10">
        <Marca pequena />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="painel w-full max-w-md bg-gradient-to-b from-painel-elevado to-painel p-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-borda-forte text-destaque-forte">
            <KeyRound className="h-8 w-8" aria-hidden />
          </div>
          <h1 className="font-titulo text-3xl font-semibold">Crie a sua senha</h1>
          <p className="mt-2 mb-6 text-sm text-texto-suave">
            Olá, {usuario.nome}! A senha do grupo serve só para o primeiro acesso. Crie uma senha só sua: a partir de agora você entra com ela, e
            ninguém do grupo consegue entrar como você.
          </p>
          <FormularioCriarSenha nome={usuario.nome} />
          <form action={sair} className="mt-5">
            <button type="submit" className="text-sm text-texto-suave hover:text-texto">
              Não sou {usuario.nome} — sair
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
