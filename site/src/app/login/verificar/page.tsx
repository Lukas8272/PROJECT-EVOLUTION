import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Marca } from "@/components/Marca";
import { lerTemporario } from "@/lib/auth/temporarios";
import { FormularioCodigo } from "./FormularioCodigo";

export const instant = false;

export default async function PaginaVerificar() {
  if (!(await lerTemporario("pre_sessao"))) redirect("/login");

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center border-b border-borda/60 px-6 py-4 sm:px-10">
        <Marca pequena />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="painel w-full max-w-md bg-gradient-to-b from-painel-elevado to-painel p-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-borda-forte text-destaque-forte">
            <ShieldCheck className="h-8 w-8" aria-hidden />
          </div>
          <h1 className="font-titulo text-3xl font-semibold">Verificação em duas etapas</h1>
          <p className="mt-2 mb-6 text-sm text-texto-suave">Digite o código de 6 dígitos do seu app autenticador.</p>
          <FormularioCodigo />
          <Link href="/login" className="mt-5 inline-block text-sm text-texto-suave hover:text-texto">
            Voltar ao login
          </Link>
        </div>
      </main>
    </div>
  );
}
