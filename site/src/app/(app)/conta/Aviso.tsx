import type { Resultado } from "./actions";

/** Mensagem de retorno das ações da conta (sucesso em verde, erro em vermelho). */
export function Aviso({ estado }: { estado: Resultado }) {
  if (estado.erro)
    return (
      <p role="alert" className="text-sm text-perigo">
        {estado.erro}
      </p>
    );
  if (estado.ok)
    return (
      <p role="status" className="text-sm text-sucesso">
        {estado.ok}
      </p>
    );
  return null;
}
