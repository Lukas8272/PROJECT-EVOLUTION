# Caso de teste: Metrish System

Sistema autoral usado nas mesas do grupo. Serve para provar que o **construtor** (`../../construtor-de-sistemas.md`) dá conta de um sistema real sem programar nada específico para ele.

## Arquivos
| Arquivo | O que é |
|---|---|
| regras-metrish-non-solum.docx | Regras completas, versão da mesa Non Solum (NS) |
| regras-metrish-black-clover.docx | As mesmas regras, com nomes da campanha Black Clover |
| ficha-ns-dawn.pptx | Ficha em branco da campanha **NS Dawn** (5 páginas) |
| ficha-black-clover-rotk.pptx | Ficha em branco da campanha **Black Clover – Ruin of the King** (5 páginas) |

## Uma base, duas variantes
| Na base (Non Solum) | Em Black Clover |
|---|---|
| Aurea (poder principal) | Magia |
| Soul Essence (SE) | Mana |

O resto da ficha e das regras é igual: é exatamente o caso de **variante por campanha** do construtor.

## Estrutura da ficha (5 páginas)
1. **Capa**: nome da mesa, nome do personagem, mestre.
2. **Personagem**: imagem; Nome, Raça, Altura, Peso, Idade, Vulgo, Alma, Classe; Poder (Aurea/Magia: nome, descrição, Físico/Mágico/Híbrido) + 2 Naturezas; Personalidade (aspecto + descrição); 2 Proficiências (1 passiva, 1 ativa); Nível e XP; barras em % de Vitalidade, SE/Mana, Food e Sanidade; Party.
3. **Atributos** (todos em %):
   - Essenciais: Conhecimento, Destreza, Força, Furtividade, Resistência, Sentidos, Sorte
   - Combate: Bruto, Cirurgia, Maestria, Mobilidade, Precisão, Artífice, Fluxo
   - Mentais: Ego, Brio, Foco, Intelecto, Controle, Manipulação, Crença
   - Suporte: Análise, Alteração, Medici, Catalização, Preparação, Sinergia, Ressonância
   - Alma: Linha, Mente, Espírito
   - Críticos: Conversão, Recepção, Assimilação
4. **Habilidades**: até 10 × (nome, dano/fórmula, descrição).
5. **Itens**: até 10 × (nome, imagem, descrição).

## Regras que o construtor precisa suportar
| Regra | Recurso do construtor |
|---|---|
| Teste = d100 + atributo; quanto maior, melhor | regra "somar ao dado" |
| Faixas: 1 Medíocre, 02–20 Ruim … 100 Garantido; d20 com tabela própria | tabela de leitura por dado |
| 69 conta como 100% de efetividade; 99 varia a situação; valores com mais "4" acima de 100 | valores especiais |
| Cadência: +5 acumulado a cada resultado > 50; zera abaixo de 50 | bônus acumulativo |
| d6, d12, d50 e d64 de apoio | qualquer dN |
| Criação: 100 + 1d100 pontos; máximo 10 por atributo | regras de criação |
| 7 classes, cada uma com atributos recomendados e fórmula de vida | escolha + fórmula dependente da classe |
| Dano: 1d6 + k × atributo (Bruto 0.4, Cirurgia 0.7, Crença 0.8…) | fórmulas + lista de habilidades |
| Defesa física/mágica | campos calculados |
| Crítico: multiplicador 1.4 + 0.1 a cada 5% de Conversão; Recepção e Assimilação | fórmulas |
| Food: metade → −20% atributos; 1/4 → −55%; 0 → −85%, com perda por turno | condições |
| Quebra de postura, quebra de defesa, ações conectivas | só texto (narrativo, decidido pelo mestre) |

## Como o teste interpreta as regras (`metrish-teste.json`)
- Faixas comparadas com o **total** (dado + atributo + cadência). Faixa "Garantido" vale de 100 em diante.
- **69** e **99** marcados no **total**; **1** e **100** marcados no dado (naturais).
- Cadência: acima de 50 soma +5 à próxima rolagem; abaixo de 50 zera (exatamente 50 também zera).
- Totais entre 51–59 e 71–79 aparecem **sem leitura**, igual ao documento (ver ponto 1 abaixo).

## Pontos a confirmar com o mestre do sistema
Encontrei estes detalhes no documento que mudam o que o site calcula:
1. Faixas do d100 pulam **51–59 e 71–79**: qual leitura vale nesses números?
2. Faixas do d20 se sobrepõem no 5 ("2-5 ruim", "5-8 mediano").
3. Fórmulas de vida citam **"Capacidade"** (Controlador) e **"Cura"** (Salvador), e a defesa mental cita **"Concentração"**, mas não há atributos com esses nomes. Seriam Conhecimento, Medici e Foco?
4. "Catalização" × "Canalização": a ficha usa um nome e o texto usa o outro.
5. Crítico: o texto diz que o normal é 1.4, mas o exemplo calcula com 1.5.
6. Atributos são "%" mas o máximo inicial é 10: o 10 é 10%?
7. Harmônico usa **d64**: é isso mesmo (o site suporta) ou era d6/d4?
