# Projeto Site de RPG

Site privado de RPG de mesa para o nosso grupo de amigos. O mestre monta a ficha e as regras de qualquer sistema pelo site, cria campanhas e vê os personagens do grupo; os jogadores preenchem as fichas e rolam os dados direto delas.

Funcionalidade inspirada no C.R.I.S. (multi-sistema, campanhas, fichas) e visual inspirado no ICON.

## Estrutura de pastas

```text
Projeto Site/
├── README.md                      ← você está aqui
├── CLAUDE.md                      ← instruções para o Claude Code
├── docs/
│   ├── visao-e-ideias.md          ← objetivo, decisões tomadas, perguntas em aberto
│   ├── arquitetura-pilares.md     ← três pilares (multissistemas, campanhas, VTT) e integração
│   ├── construtor-de-sistemas.md  ← coração do site: construtor de fichas/regras, campanhas, navegação
│   ├── acesso.md                  ← login simples (nome cadastrado + senha do grupo)
│   ├── stack.md                   ← tecnologia e hospedagem recomendadas
│   ├── interface-celular.md       ← como cada tela funciona no navegador do celular
│   ├── backlog.md                 ← funcionalidades por fase
│   ├── sistemas/
│   │   └── metrish/               ← caso de teste: regras (.docx) e fichas (.pptx) de NS Dawn e Black Clover
│   └── estudos/
│       └── guia-rpgpedia-e-cris.pdf
├── referencias/                   ← inspiração (NÃO copiar código, arte ou marca)
│   ├── icon/                      ← 11 telas + análise das funcionalidades (00-analise-das-telas.md)
│   ├── rpgpedia/                  ← home, perfil, biblioteca, fichas, página Jogar
│   ├── cris/                      ← home do C.R.I.S.
│   ├── lich/                      ← LICH RPG: referência de ficha 100% customizável
│   └── estilo-visual/             ← landing page escura
├── ferramentas/
│   └── Site_RPG_Claude_Code_Plugin_v1.0.1.zip
└── site/                          ← código (começa na Fase 0 do backlog)
```

## Índice das referências

### ICON (`referencias/icon/`): visual e módulos
| Arquivo | Tela |
|---|---|
| 00-analise-das-telas.md | Análise detalhada de todas as telas |
| 01-login.png | Login "Entrar na mesa" |
| 02-ficha.pdf | Ficha: perfil, status, recursos, atributos, talento, classe e emblemas |
| 03-npcs-relacoes.png | NPCs com relação (Amizade, Romance, Rivalidade, Família) |
| 04-emblemas-classe.pdf | Classe + até 3 emblemas equipados |
| 05-inventario.png | Dinheiro, Bolsos, Mochila, Casa |
| 06-loja.png | Loja de consumíveis com estoque |
| 07-gacha.png | Sorteio de emblemas por raridade |
| 08-rolador.png | Rolador: atributo + bônus, d4–d20, vantagem, dado físico, log da mesa |
| 09-cena-mesa-virtual.png | Cena com fundo e tokens |
| 10-diario.png | Diário da mesa + anotações privadas |
| 11-conta.png | Minha conta |

### RPGpédia (`referencias/rpgpedia/`)
01-home · 02-perfil · 03-perfil-editar · 04-biblioteca · 05-ficha-brutal · 06-ficha-ordem-paranormal · 07-jogar.md

### C.R.I.S. (`referencias/cris/`)
01-home: Agentes, Campanhas, Ameaças, Homebrew; fichas com rolagem por clique; Escudo do Mestre.

### Estilo visual (`referencias/estilo-visual/`)
landing-escura-bequant.pdf: tipografia fina e grande, rótulos mono, cards escuros.
