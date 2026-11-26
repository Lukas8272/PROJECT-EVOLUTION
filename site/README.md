# Site (código)

Next.js 16 + TypeScript + Tailwind. Documentação do projeto em `../docs/`.

## Rodar no PC
1. Ter o Node.js instalado (`node -v`).
2. Nesta pasta: `npm install` (só na primeira vez).
3. Copiar `.env.example` para `.env.local` e preencher. Já existe um `.env.local` de desenvolvimento neste PC.
4. `npm run dev` e abrir http://localhost:3000
5. Entrar com o nome de `DONO_USUARIO` e a `SENHA_GRUPO`.

Sem `SUPABASE_URL`, os dados ficam em `.dados-dev/banco.json` (aviso "banco local" no topo da tela).

## Comandos
| Comando | O que faz |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | compila para produção |
| `npm test` | testes (dados e fórmulas) |
| `npm run lint` | confere o código |

## Pastas
| Caminho | Conteúdo |
|---|---|
| `src/app/login/` | tela e ação de login |
| `src/app/(app)/` | telas internas (exigem login): Jogar, Usuários |
| `src/components/` | menu lateral, barra inferior do celular, marca |
| `src/lib/auth/` | sessão (cookie assinado), senha do grupo, camada de acesso |
| `src/lib/db/` | acesso a dados: `local.ts` (dev) e `supabase.ts` (produção) |
| `src/lib/dados/` | rolagem de dados, fórmulas, vantagem, faixas, cadência |
| `src/proxy.ts` | manda quem não tem sessão para o login |
| `supabase/migrations/` | SQL do banco |

## Supabase (quando for publicar)
1. Criar um projeto grátis em supabase.com.
2. SQL Editor → colar e rodar `supabase/migrations/0001_inicial.sql`.
3. Em Project Settings → API, copiar a URL e a **secret key** para `SUPABASE_URL` e `SUPABASE_SECRET_KEY`.
