# Arquitetura: três pilares e um ecossistema

Recomendação recebida em 26/11/2026 e adotada como guia. **Não construir tudo de uma vez**: acertar os três pilares desde o início e acrescentar o resto aos poucos, sem reconstruir.

## Os três pilares
| Pilar | O que faz | Onde estamos |
|---|---|---|
| **1. Motor multissistemas** | Aceita praticamente qualquer RPG sem mudar o código | Em andamento: construtor de fichas, layout em grade e (agora) atributos e regras de rolagem (`construtor-de-sistemas.md`) |
| **2. Gerenciador de campanhas** | Centraliza personagens, fichas, documentos, missões, histórico das sessões | Próximo: tabelas já existem no schema (`campanhas`, `participantes`, `personagens`, `rolagens`) |
| **3. Motor VTT (mesa virtual)** | Mapas, tokens, ferramentas, combate | Depois das campanhas |

## O diferencial: integração
Tudo funciona como um único ecossistema, sem cópias de dados:
- O mestre altera algo na ficha → reflete no personagem, em todas as telas, ao vivo.
- O personagem entra no mapa → o token **aponta para o mesmo personagem**: barras, atributos e rolagens continuam acessíveis a partir do token.
- A sessão termina → rolagens, mudanças e anotações ficam no **histórico da campanha**.

Regras de arquitetura que saem disso:
1. **Uma fonte de verdade por dado**: token, card da campanha e ficha leem o mesmo registro de personagem; nunca duplicar valores.
2. **Toda mudança vira um evento** (quem, o quê, quando, em qual campanha/sessão). O mesmo evento alimenta o tempo real e o histórico.
3. **Sistema ≠ campanha ≠ personagem ≠ cena**: camadas separadas, cada uma referenciando a anterior (`construtor-de-sistemas.md` §1).
4. **Permissões por recurso**, iguais em todos os pilares (dono / mestre da campanha / dono do personagem).

## Referências para estudar
| Plataforma | O que estudar | Status |
|---|---|---|
| Owlbear Rodeo + Extensions | Mapas, cenas, tokens; modelo de extensões | antes do pilar 3 |
| Foundry VTT + API | Combate, documentos, permissões, como sistemas e módulos se plugam | antes dos pilares 2 e 3 |
| Roll20 | Fichas, campanhas, recursos de jogo | referência geral |
| PixiJS | Renderização do mapa (canvas/WebGL) | candidato para o pilar 3 |
| Socket.IO | Comunicação em tempo real | ver ressalva abaixo |

Inspiração, não cópia: nenhum código, texto ou arte dessas plataformas entra no projeto.

## Ressalva técnica: tempo real
**Socket.IO** precisa de um servidor sempre ligado com conexões abertas. A hospedagem escolhida (Vercel, `stack.md`) roda funções que ligam e desligam, então não sustenta Socket.IO. As opções:
- **Supabase Realtime** (recomendado): já faz parte da stack, é grátis no nosso volume e tem canais de broadcast e presença (quem está na mesa). Encaixa na regra "toda mudança vira um evento".
- Socket.IO num servidor à parte (Fly.io, Railway, um PC): mais controle, mas é mais uma peça para manter e pagar.

A decisão final fica para quando começar o pilar 2 (log de rolagens ao vivo é o primeiro uso).
