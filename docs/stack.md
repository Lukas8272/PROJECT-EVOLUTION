# Stack e hospedagem — recomendação

Status: **aprovada** (26/11/2026). Projeto criado em `site/`.

> **Ajuste na implementação:** em vez de emitir tokens do Supabase para o navegador, **só o servidor do site acessa o banco** (com a chave secreta). As permissões ficam na camada de acesso do servidor (`site/src/lib/auth/dal.ts`). O RLS fica ligado sem nenhuma política pública, como segunda trava: quem tiver só a chave pública não lê nada. É mais simples e não depende do formato de chaves do Supabase. O tempo real (Fase 2) será decidido quando chegarmos lá: Realtime Broadcast ou atualização periódica.
>
> **Banco local:** sem `SUPABASE_URL` configurada, o site usa um arquivo JSON em `site/.dados-dev/`. Dá para desenvolver e testar sem conta no Supabase.
>
> **Versões instaladas:** Node 26 LTS, Next.js 16.4 (com Cache Components), React 19.3, Tailwind 4.3, Vitest 5.

## O que o site precisa
| Necessidade | Por quê |
|---|---|
| Dados flexíveis (JSON) | sistemas, variantes e fichas montados no construtor |
| Tempo real | log de rolagens, barras e cena atualizando para a mesa toda |
| Upload de imagens | retratos, itens, fundos de cena |
| Login próprio | nome cadastrado + senha do grupo (`acesso.md`) |
| Grátis e sem servidor para cuidar | é um projeto de amigos |
| Arrastar e soltar | montar páginas e blocos no construtor |

## Recomendação: Next.js + Supabase (custo R$ 0)

| Camada | Escolha | Papel |
|---|---|---|
| Linguagem | **TypeScript** | a mesma no front e no back; o editor avisa erros nas fichas/JSON antes de rodar |
| Site | **Next.js** (React) | telas + rotas de servidor (login, validações) num projeto só |
| Visual | **Tailwind CSS** + tokens de cor no estilo ICON | tema roxo escuro consistente, fácil de ajustar |
| Banco | **Supabase (Postgres)** com colunas **JSONB** | tabelas normais para usuários/campanhas + JSON para sistemas e fichas |
| Tempo real | **Supabase Realtime** | log de rolagens e mudanças na ficha ao vivo |
| Imagens | **Supabase Storage** | retratos, itens, cenas |
| Permissões | **RLS do Postgres** (regras por linha) | o banco recusa que um jogador edite a ficha de outro, mesmo que alguém burle a tela |
| Construtor | **dnd-kit** | arrastar blocos e páginas |
| Validação | **Zod** | conferir sistemas e fichas no servidor |
| Dados e fórmulas | módulo próprio, pequeno e testado (`2d6+3`, `1d6 + 0.4*Bruto`) | não depende de biblioteca e entende qualquer dN |
| Hospedagem | **Vercel** (site) + **Supabase** (banco) | planos grátis; deploy automático a cada `git push` |

### Login com senha do grupo
1. A tela pede nome e senha; uma rota do servidor confere se o nome está na tabela `usuarios` e se a senha bate com a variável de ambiente `SENHA_GRUPO`.
2. Se der certo, o servidor emite um token assinado com o segredo do Supabase e guarda num cookie seguro (`httpOnly`).
3. Com esse token, o Supabase sabe quem é o usuário: as regras de permissão (RLS) e o tempo real funcionam sem cadastro por e-mail.

### Limites dos planos grátis (suficientes para o grupo)
- Supabase: 500 MB de banco, 1 GB de imagens. O projeto **pausa após 7 dias sem uso** e volta com um clique no painel; com sessões semanais, quase não acontece.
- Vercel (plano Hobby): uso não comercial, que é o nosso caso.

## Alternativa: tudo no PC de alguém
Node + SQLite + Socket.IO rodando num PC, exposto com Cloudflare Tunnel (como o ICON fazia).
- **Prós**: sem depender de serviços, controle total.
- **Contras**: o site só existe com o PC ligado; o túnel rápido muda de endereço a cada reinício (o fixo exige domínio próprio); backup e atualização ficam por nossa conta.

Serve para testar, mas para uso contínuo com os amigos a opção principal é mais prática.

## O que instalar neste PC
Hoje há **Git** e **Python**; falta:
- **Node.js LTS**, para rodar o Next.js: `winget install OpenJS.NodeJS.LTS`
- Contas grátis em **supabase.com**, **vercel.com** e **github.com** (o deploy da Vercel puxa do GitHub). Criar as contas fica com você.

## Primeiros passos depois de aprovar
1. Criar o projeto Next.js em `site/` + Tailwind + tema ICON (cores, fontes, menu lateral).
2. Rodar localmente com um Supabase local ou o projeto grátis.
3. Tabelas `usuarios`, `sistemas`, `campanhas`, `participantes`, `personagens`, `rolagens` + regras RLS.
4. Login com senha do grupo + tela do dono para cadastrar nomes.
5. Primeiro deploy na Vercel, para os amigos já abrirem o link.
