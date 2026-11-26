import { NextResponse, type NextRequest } from "next/server";
import { NOME_COOKIE } from "@/lib/auth/constantes";

/**
 * Checagem otimista: sem cookie de sessão, manda para o login.
 * A verificação de verdade (token válido + usuário existente) fica na camada
 * de acesso (src/lib/auth/dal.ts), chamada por cada página e ação.
 */
export function proxy(request: NextRequest) {
  if (!request.cookies.has(NOME_COOKIE)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Tudo, menos a tela de login, arquivos do Next e arquivos estáticos.
  matcher: ["/((?!login|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"],
};
