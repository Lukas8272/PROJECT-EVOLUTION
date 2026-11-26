# Torre do Pesadelo (modelo de inspiração)

Fonte: `referencias/sites-salvos/rauron0.github.io IDEIA.zip`, uma cópia salva de um portal de RPG feito por terceiros (HTML + Firebase).
Serve **só de inspiração**: não copiar código, textos, arte nem regras. As regras do site deles (atributos FOR/DES/VIG, antecedentes, corrupção…) pertencem ao sistema deles. No nosso site, tudo isso viraria configuração no construtor.

## O que o site tem
- **Entrada em três portas:** ficha (login), livro do jogador (acesso livre) e "entrar como observador".
- **Ficha** dividida em seções que se recolhem e mostram um resumo quando fechadas. Atributos podem ser favoritados e reordenados arrastando.
- **Assistente de criação de personagem** em passos, com rascunho salvo para continuar depois. Atributos distribuídos por pontos ou por rolagem, que depois se arrastam entre os atributos.
- **Rastreadores:** morrendo/recuperação, "ticks", corrupção e sanidade com estágios nomeados.
- **Progressão:** nível calculado pelo XP, barra de progresso e histórico de sessões.
- **Rolagem** com janela própria para crítico e falha.
- **Painel do mestre:**
  - abre e edita a ficha de qualquer jogador sem sair da página;
  - "assume" um personagem, mostrando uma barra de aviso enquanto isso;
  - **editor de fórmulas** com um glossário de variáveis em chips, botão Aplicar com o resultado ao lado e "restaurar padrão".
- **Livro do jogador:** capítulos de regras e lore com sumário, destaque do capítulo atual ao rolar a página e **modo editor dentro do site**. No modo editor dá para inserir capítulo, texto, título, caixa de lore, card, lista, tabela e imagem, arrastando até o lugar.
- **Lendas:**
  - ranking público dos personagens (nível, feitos, atributos);
  - curtidas, posts com imagem e comentários;
  - o mestre escolhe quem aparece no ranking.
- **Personalização do perfil:** tema, papel de parede, capa, GIF do poder e galeria de fotos com visualização ampliada.
- **Visual:**
  - fundo quase preto com vermelho-sangue de destaque, ouro e azul arcano;
  - títulos em serifa e texto sem serifa;
  - ícones próprios em SVG;
  - cena animada (canvas) na entrada;
  - barra de abas no celular.

## O que já temos ou já está planejado
| Ideia | Situação no nosso site |
|---|---|
| Login, cadastro e perfil com foto | Pronto |
| Fórmulas com dados e variáveis | Pronto (`expressao.ts`). Falta o glossário em chips no construtor |
| Recolher seções | Etapa 3 (minimizar cartões) |
| Visitante/observador | Backlog: campanhas, item 3 |
| Mestre vê e edita todas as fichas | Backlog: Escudo do Mestre, item 4 |
| Barra de abas no celular | Pronto |

## Ideias novas que valem a pena (genéricas, configuráveis no construtor)
1. **Assistente de criação de personagem:** passos montados pelo mestre (identidade → atributos → escolhas), com rascunho salvo. A forma de gerar atributos (pontos, rolagem ou fixo) também viria do construtor.
2. **Trilha com estágios:** um bloco tipo "recurso" em que cada faixa tem um nome (ex.: 0–3 "Estável", 4–6 "Abalado"). Cobre sanidade, corrupção e morrendo sem codificar regra.
3. **XP e nível:** um campo de XP com tabela de níveis definida no construtor, barra de progresso e histórico de sessões.
4. **Glossário de variáveis em chips** no editor de fórmulas: tocar no chip insere o nome, e um "testar" mostra o resultado.
5. **Livro do sistema:** páginas de regras e lore por sistema ou campanha, com um editor de blocos parecido com o da ficha. Os visitantes podem ler.
6. **Mural da campanha:** posts curtos, curtidas e ranking opcional de personagens, com o mestre controlando a visibilidade.
7. **Favoritar e reordenar atributos** na ficha (preferência de cada jogador, guardada na aparência do personagem).
8. **Janela especial de crítico e falha** usando os "valores especiais" que o construtor já tem.

## Pontos de atenção (não repetir)
- O site deles faz tudo no navegador com Firebase. No nosso, a validação e a permissão ficam no servidor (DAL).
- As regras estão escritas direto no código deles. No nosso, elas vêm da definição do sistema.
