# Construtor de sistemas e fichas

Decisão de 26/11/2026: **não vamos programar sistemas um a um**. O site terá um **construtor** em que o mestre monta a ficha e as regras de qualquer RPG pela interface. O primeiro teste é o Metrish System (`sistemas/metrish/`).

Inspirações:
- **C.R.I.S.**: fluxo de personagens, campanhas e Escudo do Mestre; rolar com um clique a partir da ficha.
- **RPGpédia**: tela Jogar com um card por sistema; Ficha Universal customizável.
- **ICON**: visual (roxo arcano, cards com brilho, menu lateral com ícones) e ideias de módulos (inventário, rolador com dado físico, cena, diário). Análise em `referencias/icon/00-analise-das-telas.md`.

## Princípio: 100% customizável
Pedido de 26/11/2026, com o LICH RPG como referência (`referencias/lich/resumo.md`). O site deve se adaptar a qualquer RPG, não o contrário. Isso se divide em três camadas:

| Camada | Quem decide | O quê |
|---|---|---|
| **Sistema** | mestre, no construtor | *o que existe* na ficha: campos, atributos, regras de dado, fórmulas, habilidades |
| **Layout** | mestre (padrão) e **cada jogador** (na própria ficha) | *onde* cada bloco fica e o tamanho dele, com versões para computador e celular |
| **Personagem** | jogador | os *valores*: nome, pontos, barras, itens |

Assim, o jogador rearranja a própria ficha sem quebrar as regras do sistema, e o mestre muda as regras sem apagar a arrumação de ninguém (bloco novo entra no fim; bloco removido some do layout).

**Modos da ficha**: *Organizar* (mover/redimensionar blocos) e *Jogar* (sem edição, só rolagens e recursos). No celular, o modo Jogar é o padrão.

**Como está implementado (26/11/2026):**
- Cada página tem `layout.computador` e `layout.celular` (itens `{i, x, y, w, h}`). Sem layout salvo, vale o **automático**: segue a ordem da lista e a "meia largura".
- Grade: 12 colunas no computador e 4 no celular, linhas de 28px, espaço de 12px (`site/src/lib/sistemas/layout.ts`).
- Modo Jogar usa CSS grid puro, que funciona sem JavaScript de arrastar. A ficha escolhe celular ou computador pela largura disponível (abaixo de 672px, celular). O modo Organizar usa react-grid-layout e só é carregado quando necessário.
- Campo novo entra no fim do layout personalizado; campo apagado sai dele.

## 1. Conceitos

```text
Sistema  ──(variante)──▶  Campanha  ──▶  Personagem (ficha preenchida)
Metrish                   NS Dawn         Azzio
  │                       Black Clover    Nico
  └ modelo de ficha + regras de rolagem + fórmulas
```

- **Sistema**: o modelo. Define páginas da ficha, campos, grupos de atributos, regras de dado e fórmulas.
- **Variante**: a campanha usa um sistema, mas pode **renomear, esconder ou acrescentar** campos sem copiar o sistema inteiro. Exemplo real: Black Clover usa o Metrish trocando "Aurea" por "Magia" e "Soul Essence" por "Mana".
- **Campanha**: tem mestre, jogadores, sistema e variante. Mostra os personagens do grupo em cards.
- **Personagem**: uma ficha preenchida, ligada a um sistema e (opcionalmente) a uma campanha.

## 2. O construtor (o que o mestre monta)

### Páginas e blocos
A ficha é uma sequência de **páginas** (abas), cada uma feita de **blocos** arrastáveis:

| Bloco | Para quê | Exemplo no Metrish |
|---|---|---|
| Texto curto / número | dados simples | Nome, Raça, Altura, Idade, Vulgo, Alma |
| Texto longo | descrições | Personalidade, descrição do poder |
| Imagem | retrato, itens | aparência do personagem |
| Escolha | lista fechada | Classe, Aspecto (leal/neutro/caótico), tipo de poder (Físico/Mágico/Híbrido) |
| Barra | recurso com atual/máximo | Vitalidade, Mana, Food, Sanidade |
| Nível e XP | progressão | Nível, XP |
| **Grupo de atributos** | atributos roláveis, com valor e limite | Essenciais, Combate, Mentais, Suporte, Alma, Críticos |
| **Lista repetível** | entradas com os mesmos campos | Habilidades (nome, dano/fórmula, descrição), Itens (nome, imagem, descrição), Proficiências (passiva/ativa) |
| Party | outros personagens da campanha | membros do grupo, puxados automaticamente |
| Campo calculado | resultado de fórmula, só leitura | Vida pela classe, Defesa física, multiplicador crítico |

Cada campo tem: rótulo, tipo, valor padrão, limite (mín/máx), **quem edita** (jogador ou só mestre) e se aparece no **card** da campanha.

### Regras de rolagem
Configuradas por sistema, sem programar:
- **Dado principal** e outros dados liberados. Aceita qualquer dN (d50 e d64 aparecem no Metrish), não só os dados comuns.
- **Como o atributo entra**: somar ao dado (Metrish: d100 + atributo), rolar abaixo do atributo, pool de dados…
- **Tabela de leitura**: faixas → rótulo (01 Medíocre · 02–20 Ruim · … · 100 Garantido).
- **Valores especiais**: números com efeito próprio (69 e 99 no Metrish; 1 e 100 naturais).
- **Vantagem/desvantagem** (do ICON): rolar N e ficar com o maior ou o menor.
- **Bônus acumulativo** opcional, como a **Cadência** do Metrish: +5 a cada resultado acima de 50, que zera quando sai abaixo.
- **Dado físico ou virtual** (do ICON): o jogador digita o número do dado da mesa, ou o site sorteia.

### Fórmulas
Expressões simples que leem a ficha, para dano, vida e defesa. Exemplos do Metrish:

```
dano_bruto      = 1d6 + 0.4 * Bruto
defesa_fisica   = 0.2 * Resistencia + Armadura
vida (por classe Permanecente) = 0.4 * Resistencia + 0.1 * Brio + 1d20
mult_critico    = 1.4 + 0.1 * floor(Conversao / 5)
```

- A fórmula pode depender da **classe** escolhida (a vida no Metrish depende).
- O botão de rolar uma habilidade usa a fórmula dela ("Dano/Fórmula" da lista de Habilidades).

### Regras de criação
- **Pontos para distribuir** (Metrish: 100 + 1d100, rolado na criação e guardado).
- **Limite por atributo** (Metrish: 10). O mestre pode liberar exceções.
- O site mostra quantos pontos faltam e avisa se passar do limite.

### Condições (efeitos automáticos)
Regra "se X, então Y" para penalidades. Exemplo do Metrish: Food pela metade → −20% em todos os atributos da página 3. Essa parte é avançada: pode começar só como aviso visual e virar cálculo depois.

## 3. A ficha em uso (estilo C.R.I.S.)
- **Clicar num atributo rola** com as regras do sistema. Clicar numa habilidade rola a fórmula dela.
- Resultado com a leitura da tabela ("72 → Bom") e os destaques especiais (69, 99, cadência).
- Toda rolagem vai para o **log da campanha**, ao vivo.
- Barras com +/− rápidos durante a sessão (Vitalidade, Mana…).
- Campos "só mestre" aparecem travados para o jogador.

## 4. Campanha e navegação

```text
[ Seletor de sistema ▾ Metrish ]   Personagens · Campanhas · Escudo do Mestre
        └─ Campanha "NS Dawn"
              ├─ Cards dos personagens (retrato, nome, classe, barras) → ficha
              ├─ Rolagens da mesa (ao vivo)
              └─ Cena · Diário
```

- **Seletor de sistema no cabeçalho**, que lembra o último escolhido e tem a opção "Todos".
- **Card do personagem**: os campos marcados "aparece no card" no construtor.
- **Adicionar personagem**: um dos meus, do mesmo sistema, ou um novo.
- **Escudo do Mestre**: todas as fichas da campanha lado a lado, log de rolagens e edição rápida.
- **"Continuar onde parei"**: últimas campanhas de qualquer sistema.

## 5. Como guardar (técnico)
- `sistemas`: definição completa em JSON (páginas, blocos, regras, fórmulas), com **versão**.
- `campanhas`: sistema_id + **variante** em JSON (só as diferenças: renomear/esconder/acrescentar).
- `personagens`: sistema_id, versão do sistema, campanha_id, **valores em JSON**.
- `rolagens`: campanha, personagem, expressão, dados, resultado, leitura, data.

Mudar o sistema depois não pode quebrar as fichas antigas: campo novo entra com o valor padrão, e campo removido fica guardado, só escondido.

## 6. Ordem sugerida
1. Construtor só com blocos simples + ficha preenchível + card na campanha.
2. Grupos de atributos + rolar com clique + tabela de leitura + log ao vivo.
3. Listas repetíveis (habilidades, itens) + fórmulas de dano.
4. Variantes por campanha (testar NS Dawn × Black Clover).
5. Regras de criação, campos calculados, cadência, condições.
6. Módulos inspirados no ICON: inventário, cena, diário.
