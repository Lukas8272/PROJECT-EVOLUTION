# Controles positivos comprovados

Só entra aqui o que tem evidência; o alcance de cada controle está descrito junto.

- **Privacidade das fichas aplicada no servidor.** podeAbrirFicha (site/src/lib/mesas/permissoes.ts:30-37) é chamado na página /personagens/[id] (page.tsx:20), em salvarPersonagem e em lerFichaAoVivo (personagens/actions.ts:20-27). Só o dono e o mestre da mesa do personagem abrem a ficha, sem exceção para o dono do site. Coberto por testes em src/lib/mesas/mesas.test.ts (suíte com 113 testes passando em 26/11/2026).
- **Ações de mesa, mapa e combate com autorização por papel.** exigirMestre em mesas/actions.ts:19-25. contexto() em mapa/actions.ts:40-42 exige podeVerMesa. No combate, só o dono do token ou o mestre agem e é preciso esperar a vez (mapa/actions.ts:162-165). As rolagens e fórmulas do combate são calculadas no servidor.
- **Proteção contra atribuição em massa.** esquemaMudanca usa .strict() (validacao.ts:114-122): donoId, campanhaId e sistemaId não podem ser enviados pela ação de salvar a ficha.
- **Imagens limitadas a https ou data: de bitmap.** Os esquemas recusam SVG, javascript: e data:text/html (validacao.ts:106-112, conta/actions.ts:27-35, mapa.ts:24-27).
- **Sem sinks de XSS com dado de usuário.** O único dangerouslySetInnerHTML (PainelSeguranca.tsx:189) recebe um SVG de QR code gerado no servidor pela biblioteca qrcode, a partir do segredo TOTP. Não há eval nem new Function. As expressões de dados usam um analisador próprio (lib/dados).
- **Senhas próprias com scrypt e comparação em tempo constante.** senha.ts:103-124 usa scrypt N=16384 com sal aleatório de 16 bytes e timingSafeEqual. A senha do grupo é comparada por hash SHA-256 com timingSafeEqual.
- **Token de sessão com algoritmo fixo e cookie protegido.** jwtVerify com algorithms:['HS256'] (recusa alg none e troca de algoritmo); SESSION_SECRET de 32 ou mais caracteres; cookie HttpOnly, Secure em produção e SameSite=Lax (sessao.ts:39-45). Atenção: ver AUD-001 sobre a falta de separação por finalidade.
- **Remoção de usuário revoga o acesso na hora.** usuarioAtual busca o usuário no banco a cada pedido (dal.ts:64-68).
- **Segredos fora do git e diferentes entre desenvolvimento e produção.** git log -p de todos os commits não tem atribuições de SESSION_SECRET, SENHA_GRUPO ou chaves do Supabase (0 ocorrências). .env* e .dados-dev/ estão no .gitignore. Comparando só por hash: a senha do grupo de produção (27 caracteres) é diferente da de desenvolvimento, e SESSION_SECRET também.
- **Falha segura com senha do grupo fraca em produção.** senha.ts:93-95 recusa o login quando SENHA_GRUPO tem menos de 10 caracteres em NODE_ENV=production.
- **Sem superfície de SSRF.** Não há fetch() no código do servidor em site/src; o servidor não busca URLs enviadas por usuários.
