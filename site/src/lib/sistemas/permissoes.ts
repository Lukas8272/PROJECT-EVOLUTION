import type { Sistema, Usuario } from "@/lib/db/tipos";

/** Quem criou o sistema e o dono do site podem editar. Todos os membros podem ver e usar. */
export function podeEditarSistema(usuario: Pick<Usuario, "id" | "papel">, sistema: Pick<Sistema, "criadoPor">): boolean {
  return usuario.papel === "dono" || sistema.criadoPor === usuario.id;
}
