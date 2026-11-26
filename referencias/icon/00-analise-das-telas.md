# Sistema ICON (sistema da casa)

Primeiro sistema do site. Regras reconstruídas a partir das capturas em `referencias/icon/`. O que está marcado com **(?)** é dedução minha e precisa de confirmação (ver "Dúvidas" no fim).

Cenário pelo que aparece nas capturas: vida escolar/cotidiana moderna (escola, clube, café, celular, NPCs com relações).

## 1. Ficha do personagem

### Perfil
Foto, Nome, Idade, Escola, Clube, Coisa favorita.

### Talento
Habilidade única do personagem: nome + descrição livre. Sem efeito mecânico automático **(?)**.

### Status (barras de 0 a 10)
| Status | Melhor quando | Exemplo de uso |
|---|---|---|
| Energia | maior | Energético: +4 |
| Fome | menor | Lanche: −3, Pipoca: −1 |
| Sono | menor | Café: −3 |
| Ansiedade | menor | — |
| Medo | menor | — |

Cada barra mostra um rótulo de estado (ex.: "Saudável"). As faixas de cada rótulo e se status ruins dão penalidade em rolagens ainda não estão definidas **(?)**.

### Recursos
- **Reputação**: número.
- **Pontos de aprendiz**: só o mestre altera; também se ganha trocando rolls do gacha.
- **Rolls**: dados pelo mestre, gastos no Gacha.
- **Dinheiro**: dado pelo mestre; gasto na Loja ou enviado a outro jogador.

### Atributos
Atletismo, Intelecto, Sorte, Carisma, Calma, Força, Habilidade.

```
total = base + bônus da classe + bônus dos emblemas equipados
```

Exemplo real da ficha: Intelecto base 5, classe +1, emblemas +4 (Post-it +1, Detector +3) → **10**.

A base é editável na ficha. Quem pode editar (jogador ou só mestre) e qual o limite **(?)**.

## 2. Classe
- Dá bônus e penalidades fixos de atributo. Ex.: **O Reservado**: +2 Calma, +1 Intelecto, −1 Carisma.
- Só o mestre troca a classe depois da escolha.
- A classe não ocupa espaço de emblema.

## 3. Emblemas
- Cada personagem equipa **até 3**. Só os equipados valem nas rolagens.
- Raridades: **Comum, Rara, Especial, Épica, Lendária**.
- Tipos de efeito vistos:
  - bônus fixo de atributo (+1 Intelecto);
  - **vantagem N** num atributo (▲ rola 2 dados, ▲▲ rola 3 e fica com o melhor);
  - efeito narrativo com limite de uso (**1 uso por cena**).
- Alguns emblemas "servem para todos" e valem até numa rolagem "só o dado".

Exemplos das capturas:
| Emblema | Raridade | Efeito |
|---|---|---|
| Post-it Colorido | Comum | +1 Intelecto |
| Atalhos de Teclado | Comum | +1 Intelecto |
| Squeeze Adesivado | Comum | +1 Carisma |
| Foco Seletivo | Rara | +3 Calma |
| Cobertor do Clube de Leitura | Rara | Vantagem 1 em Calma; 1 uso por cena |
| Detector de Mentiras | Especial | +3 Intelecto, Vantagem 1 em Intelecto; 1 uso por cena |
| Bola Assinada do Time | Épica | +4 Atletismo, +3 Carisma, Vantagem 1 em Atletismo; 1 uso por cena |

## 4. Gacha
- O mestre dá rolls. Cada roll vira **1 emblema sorteado** ou **15 pontos de aprendiz**.
- Sorteios de 1, 3 ou 10 de uma vez.
- Chances padrão, que o mestre pode mudar em ocasiões especiais:

| Comum | Rara | Especial | Épica | Lendária |
|---|---|---|---|---|
| 80% | 10% | 5% | 4% | 1% |

- Histórico de sorteios por jogador.
- O que fazer com emblema repetido **(?)**.

## 5. Rolagem

1. Escolher um atributo, ou **"Só o dado"** (sem atributo).
2. Escolher o dado: d4, d6, d8, d10, d12, d20 (padrão d20).
3. Escolher a regra:
   - **Somar ao dado**: resultado = dado + total do atributo + modificador extra.
   - **Dado até o atributo** **(?)**: provavelmente sucesso se o dado sair ≤ total do atributo.
4. Emblemas: "Aplicar emblemas" ligado ou desligado.
5. Modo: **Normal**, **Vantagem** (rola mais dados e fica com o maior) ou **Desvantagem** (fica com o menor **(?)**).
6. Origem do dado: **dado na mesa** (o jogador digita o que saiu no dado físico) ou **sortear aqui**.
7. O resultado vai para **Rolagens da mesa**, visível para todos, com nome, hora, atributo, dado, modo e dados individuais.

Exemplos do log: "Intelecto, d20, vantagem, dado 10 e 20, vale 20" → **30** (20 + 10). "Carisma, d20, sem emblemas, dado 9" → **13** (9 + 4).

## 6. Inventário
| Espaço | Capacidade | Regra |
|---|---|---|
| Bolsos | 5 | vão com o personagem |
| Mochila | depende da mochila vestida (ex.: 5) | só existe com uma mochila vestida |
| Casa | 20 | não vai com o personagem; para doar ou trocar, levar aos bolsos antes |

- Compras vão para o primeiro espaço livre; com tudo cheio, não dá para comprar.
- Itens consumíveis têm efeito ao usar (ex.: Café: Sono −3).
- Itens empilham **(?)**: "Café (Und)" sugere unidade.

## 7. Loja
- Categorias vistas: Consumíveis, Mochilas.
- Cada item tem preço, descrição, efeito e **estoque** (a loja pode esgotar).
- Quem cadastra itens e estoque: o mestre.

## 8. NPCs
- Lista de NPCs com foto, busca por nome e filtro por tipo de relação: **Amizade, Romance, Rivalidade, Família**.
- Cada relação tem uma barra de nível e um rótulo (ex.: "Estranho").
- Quantos níveis existem e quais os nomes **(?)**.

## 9. Cena e Diário
Vêm do núcleo do site, não do sistema: cena com fundo e tokens; diário publicado pelo mestre + anotações privadas (jogador e mestre).

## Dúvidas para fechar as regras
1. **"Dado até o atributo"**: como funciona exatamente? É sucesso se o dado for ≤ atributo?
2. **Desvantagem**: rola 2 e fica com o menor? Emblemas podem dar desvantagem?
3. **Pontos de aprendiz**: servem para quê? Comprar pontos de atributo? A que custo?
4. **Atributos base**: com quantos pontos se cria um personagem? O jogador pode mexer na base sozinho?
5. **Status**: quais as faixas dos rótulos (Saudável, …)? Status ruins dão penalidade em rolagem?
6. **NPCs**: quais os níveis de relação e como sobem/descem (o mestre ajusta manualmente?)
7. **Emblema repetido** no gacha: acumula, vira pontos ou outra coisa?
8. **"1 uso por cena"**: o site deve controlar os usos ou fica só na confiança?
9. Lista de **classes** e de **emblemas** completa: vocês já têm, ou criamos juntos?
