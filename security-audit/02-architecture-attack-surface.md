# Arquitetura e superfície de ataque

```mermaid
flowchart LR
  A[Amigo / navegador] -->|HTTPS| CF[Túnel Cloudflare *.trycloudflare.com]
  X[Atacante externo] -->|HTTPS| CF
  CF -->|HTTP localhost:3000| N[next start no PC do dono]
  LAN[Rede local] -.->|HTTP :3000, todas as interfaces| N
  N --> P[proxy.ts: checa só se existe o cookie]
  N --> SA[Server Actions + páginas RSC]
  SA --> DAL[dal.ts: usuarioAtual → JWT + busca no banco]
  SA --> PERM[lib/mesas/permissoes.ts, lib/sistemas/permissoes.ts]
  SA --> DB[(banco.json local / Supabase opcional)]
  SA -.->|imagens https externas| EXT[Servidores de imagem de terceiros]
```

## Fronteiras de confiança
1. Internet → túnel Cloudflare → servidor no PC (TLS termina na Cloudflare; o tráfego até localhost é HTTP).
2. Navegador → Server Actions: toda entrada é validada com zod.
3. Usuário → papel na mesa (mestre, jogador, visitante) → objeto (ficha, mapa).
4. Dono do site (papel 'dono') → gestão de usuários.

## Entradas
- Login: nome + senha; código TOTP; resposta WebAuthn.
- Server Actions: personagens, mesas, mapa (operações, combate), sistemas (definição JSON), rolagens, conta, usuários.
- Imagens: data:image/(webp|png|jpeg) até ~400 KB (retrato/avatar), banner e fundo do mapa até alguns MB, ou link https.

## Saídas para fora (egress)
Nenhuma feita pelo servidor; só o navegador busca as imagens https externas.

## Ativos mais valiosos
1. Conta 'dono' (gestão de usuários). 2. SESSION_SECRET (forja sessões de qualquer pessoa). 3. banco.json (todos os dados, hashes e segredos TOTP). 4. SENHA_GRUPO. 5. Fichas privadas.

## Matriz ator × papel × objeto × ação (resumo)
| Ator | Ler ficha alheia | Editar ficha alheia | Mestre: editar mesa | Gerir usuários |
|---|---|---|---|---|
| Anônimo | não (proxy + DAL) | não | não | não |
| Jogador A (mesa 1) | não | não | não | não |
| Mestre mesa 1 | sim, só fichas na mesa 1 | sim, na mesa 1 | sim, mesa 1 | não |
| Mestre mesa 2 | não (fichas da mesa 1) | não | não | não |
| Dono do site | não, salvo se mestre | não | não, salvo se mestre | sim |
| Qualquer membro com a senha do grupo | **sim, como outra pessoa (AUD-002)** | **sim** | **sim** | **sim, se o dono não tiver senha própria** |
