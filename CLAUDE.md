# Projeto Site de RPG — instruções para o Claude Code

Site privado de RPG de mesa para um grupo de amigos. Idioma do projeto e da interface: português do Brasil.

## Onde está cada coisa
- `README.md` — estrutura de pastas e índice das referências.
- `docs/visao-e-ideias.md` — objetivo, decisões tomadas e perguntas em aberto.
- `docs/construtor-de-sistemas.md` — o coração do site: sistemas montados pela interface, nunca no código.
- `docs/acesso.md` — login com nome cadastrado + senha do grupo (senha em variável de ambiente).
- `docs/sistemas/metrish/` — caso de teste real para validar o construtor.
- `docs/backlog.md` — prioridades por fase.
- `docs/publicar.md` — como colocar o site no ar (Supabase + Vercel).
- `referencias/` — capturas de outros sites, só para inspiração.
- `site/` — código do site (Next.js 16; leia `site/AGENTS.md` e `site/README.md`). Next 16 tem mudanças: `proxy.ts` no lugar de middleware, `cookies()` assíncrono, Cache Components ligado. Consulte `site/node_modules/next/dist/docs/` antes de usar APIs do Next.
- `docs/interface-celular.md` — toda tela nova precisa funcionar no celular (mobile primeiro).
- Antes de concluir: `npm test`, `npm run lint`, `npx tsc --noEmit` e `npm run build` dentro de `site/`.

## Regras
- Antes de mudar algo, leia os docs acima e confira a stack existente em `site/`.
- Não copie código, textos, artes ou identidade visual das referências (ICON, RPGpédia, C.R.I.S., Bequant).
- Não codifique regras de um sistema específico: tudo que for de um RPG vem da definição criada no construtor.
- Não invente regras de jogo: se faltar uma definição, pergunte.
- Valide no servidor e aplique autorização por recurso: o jogador só edita o que é dele; o mestre tem permissões extras.
- Mudanças pequenas e coesas; atualize `docs/backlog.md` ao concluir itens.
- Use os agentes do plugin `site-rpg-toolkit` conforme a tarefa (arquiteto, front, back, sistemas de RPG, QA, segurança, documentação).
