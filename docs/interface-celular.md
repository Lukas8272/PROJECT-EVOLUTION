# Interface no navegador do celular

Pedido de 26/11/2026. O celular é o caso principal **durante a sessão**: cada jogador acompanha a ficha e rola pelo próprio aparelho, muitas vezes junto com o dado físico na mesa. O computador é o caso principal do **mestre e do construtor**.

## Princípios
1. **Mobile primeiro**: cada tela é desenhada para 360–430 px de largura e depois se expande para o computador.
2. **Polegar**: as ações frequentes (rolar, +/− nas barras, trocar de aba) ficam na metade de baixo da tela; os alvos de toque têm no mínimo 44 px.
3. **Uma coisa por vez**: no computador cabem painéis lado a lado; no celular, abas e folhas que sobem de baixo.
4. **Nada de rolagem horizontal**: tabelas de atributos viram listas ou grades de 2 colunas.
5. **Funciona com rede ruim**: o resultado da rolagem aparece na hora, e o envio ao log tenta de novo se falhar.

## Estrutura geral (já implementada)
| | Celular (< 1024 px) | Computador (≥ 1024 px) |
|---|---|---|
| Navegação | **barra de abas fixa no rodapé** (Jogar, Fichas, Mesas, Escudo, Amigos) | menu lateral com ícones, estilo ICON |
| Topo | barra compacta: marca + botão Sair | saudação + avisos |
| Áreas seguras | respeita notch e barra de gestos (`safe-area-inset`) | — |

```text
┌──────────────────────────┐
│ ◇ GRIMÓRIO          [⇥] │  ← barra superior compacta
├──────────────────────────┤
│                          │
│        conteúdo          │
│                          │
├──────────────────────────┤
│ 🎲   📖   ⚔   🛡   👥   │  ← abas no rodapé, ao alcance do polegar
│Jogar Fichas Mesas Escudo │
└──────────────────────────┘
```

## Telas das próximas fases

### Ficha do personagem (a tela mais usada no celular)
- **Cabeçalho fixo** com retrato pequeno, nome e as barras principais (Vitalidade, Mana…). As barras ficam sempre visíveis, mesmo rolando a tela.
- As **páginas da ficha viram abas** roláveis no topo (Personagem · Atributos · Habilidades · Itens), arrastáveis para os lados.
- **Atributos em grade de 2 colunas**: tocar num atributo abre a **folha de rolagem**.
- Barras com botões **− e + grandes**; segurar o botão repete.
- Campos "só mestre" aparecem travados, com um cadeado.

### Folha de rolagem (bottom sheet)
Sobe de baixo ao tocar num atributo ou habilidade:
```text
┌──────────────────────────┐
│ ▬▬                       │
│ Força  ·  d100 + 10      │
│ [Normal][Vantagem][Desv.]│
│ Modificador  [ − 0 + ]   │
│ ( ) Sortear  (•) Dado da mesa │
│ Dado que saiu: [ 47 ]    │
│ ┌──────────────────────┐ │
│ │      ROLAR  🎲       │ │  ← botão grande na base
│ └──────────────────────┘ │
└──────────────────────────┘
```
- O resultado aparece **grande na própria folha** ("57 · Razoável", cadência +5) e vai para o log da mesa.
- **Dado da mesa** abre o teclado numérico direto (`inputmode="numeric"`).
- Vibração curta ao rolar, onde o navegador permitir.

### Campanha
- **Cards dos personagens em lista vertical** (retrato, nome, classe, mini-barras). Toque abre a ficha.
- **Log de rolagens** num botão flutuante com contador de novidades, que abre em folha de baixo. No computador ele fica numa coluna lateral fixa.
- **Seletor de sistema**: no celular vira um botão no topo da tela Jogar/Mesas, que abre uma lista em folha de baixo.

### Escudo do Mestre
- No computador: fichas lado a lado.
- No celular: **uma ficha por vez, com deslize lateral** entre os jogadores e uma faixa de avatares no topo para pular direto. Ações rápidas (dar dinheiro, XP, mexer em barra) num menu do card.

### Construtor de sistemas
- Pensado para o **computador** (arrastar blocos, ver a ficha em prévia ao lado).
- No celular: **modo leitura e ajustes simples** (renomear campo, mudar limite, corrigir fórmula). Arrastar blocos fica para a tela grande, com um aviso amigável.

### Cena (fase de imersão)
- Celular: imagem em tela cheia com pinça para zoom; tokens movidos com toque longo + arrastar; ferramentas num menu flutuante recolhível.

## Extras que valem a pena
- **Instalar como app** (PWA): ícone na tela inicial, abre em tela cheia, sem barra do navegador.
- **Tela sempre acesa** durante a sessão (Wake Lock), ligada por um botão na ficha.
- **Modo mesa**: botão que esconde tudo menos barras e atributos, para consultar rápido.

## Como testar
- Chrome do computador: F12 → ícone de celular → iPhone SE (375 px) e Pixel 7 (412 px).
- Testar nos celulares do grupo (Android e iPhone) antes de cada fase ser dada como pronta.
