# Visão e ideias

## Objetivo
Um site privado para o nosso grupo jogar vários RPGs de mesa com mais facilidade e imersão. O mestre **monta a ficha e as regras do sistema pelo próprio site**, cria campanhas e acompanha os personagens; cada jogador preenche a ficha e rola os dados direto dela.

## Público
- **Dono**: cadastra os amigos e cuida do site.
- **Mestres**: criam sistemas e campanhas.
- **Jogadores**: o grupo de amigos.

Não é uma plataforma comercial: nada de loja com dinheiro real, cadastro aberto ou escala grande.

## Decisões tomadas (26/11/2026)
| Tema | Decisão | Detalhes |
|---|---|---|
| Sistemas | Vários, separados, jogados em grupo (sem modo solo) | `construtor-de-sistemas.md` |
| Como criar sistemas | **Construtor na interface**; nenhum sistema escrito no código | `construtor-de-sistemas.md` |
| Primeiro teste | Metrish System, com as variantes NS Dawn e Black Clover | `sistemas/metrish/README.md` |
| Navegação | Seletor de sistema → campanha → cards dos personagens → ficha, como no C.R.I.S. | `construtor-de-sistemas.md` §4 |
| Login | Nome cadastrado + senha do grupo | `acesso.md` |
| Visual | Imagens e estilo do ICON (roxo arcano, menu lateral, cards com brilho) | `referencias/icon/` |

## Papel de cada referência
- **C.R.I.S.**: funcionalidade de multi-sistema e de fichas: personagens, campanhas, Escudo do Mestre, rolar com um clique.
- **ICON**: identidade visual e módulos extras (inventário, rolador com dado físico, cena, diário, NPCs).
- **RPGpédia**: tela Jogar com cards por sistema; Ficha Universal customizável.
- **Landing escura (Bequant)**: referência secundária de tipografia e layout.

## Regras do projeto
- Inspiração sim, cópia não: nada de código, textos, artes ou logos de terceiros.
- Cada um edita só o que é seu; o mestre tem permissões extras na campanha dele.

## Perguntas em aberto
- Stack e hospedagem: no PC de alguém (com túnel, como o ICON) ou na internet?
- Pontos a confirmar no Metrish (`sistemas/metrish/README.md`, fim do arquivo).
