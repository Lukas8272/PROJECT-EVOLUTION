import Link from "next/link";
import { exigirUsuario } from "@/lib/auth/dal";
import { FormularioNovoSistema } from "./FormularioNovoSistema";

export default async function PaginaNovoSistema() {
  await exigirUsuario();

  return (
    <section className="painel mx-auto max-w-2xl space-y-5">
      <div>
        <Link href="/" className="text-sm text-texto-suave hover:text-texto">
          ← Jogar
        </Link>
        <h1 className="mt-1 font-titulo text-3xl font-semibold">Novo sistema</h1>
        <p className="mt-1 text-texto-suave">
          Comece pelo nome. A ficha (páginas e campos) você monta no construtor em seguida.
        </p>
      </div>
      <FormularioNovoSistema />
    </section>
  );
}
