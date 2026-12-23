# Plano de implementação: desafio e recompensa

## Diagnóstico e objetivo

O jogo precisa continuar sendo idle e funcionar offline, mas esperar não pode substituir decisões. O objetivo é separar **farmar com segurança** de **avançar assumindo risco** e tornar cada derrota uma informação útil. Na simulação anterior, sem compras, ataques manuais ou drops aleatórios (sorte fixa de 0,95, exceto o item garantido), uma hora levava ao nível 77, 57.965 de ouro e nenhuma morte; oito horas levavam ao nível 426 e 3.377.612 de ouro. Esses valores são uma referência reproduzível, não uma previsão de todos os jogadores.

## Fase 1 — loop central (implementada)

1. **Farmar / Avançar:** modos manuais persistidos; combate continua automático. Farmar repete a horda selecionada, concede ouro e itens, mas apenas 25% da XP; não desbloqueia novas hordas. Avançar libera a horda seguinte após vencer cinco inimigos e permite XP integral. A mudança de modo não reinicia a horda nem remove recompensas. A horda inicial é liberada por padrão; saves antigos mantêm a posição e o modo padrão Avançar.
2. **Chefes:** níveis 8, 16, 24 e 32 de cada inimigo; 3× vida, 1,5× dano, 3× ouro e XP em relação ao inimigo comum equivalente. O chefe substitui o quinto inimigo da horda; não é um sexto inimigo. O primeiro abate de cada marco por ciclo concede item raro ou melhor garantido, além da chance comum de item; repetir a mesma horda não repete essa recompensa. O nível 32 libera o próximo tipo de inimigo; derrotar o último orc abre um novo ciclo.
3. **Defesa:** golpe pesado com aviso de 2 segundos e janela de bloqueio de 1 segundo. Bloquear absorve 70% do dano e tem recarga de 15 segundos. O golpe pesado causa 2× o dano normal do chefe; ocorre no primeiro ataque e depois a cada terceiro ataque. A habilidade é manual e opcional: preparação também permite vencer. Uma defesa automática configurável permite jogar offline sem depender de reflexos; inicialmente desligada e sem custo, para ser uma escolha explícita.
4. **Risco e retorno:** mostrar a previsão para a próxima horda, incluindo dano e vida do inimigo, recompensa e classificação Baixo/Médio/Alto. Farmar é seguro por padrão; se a horda escolhida se mostrar inviável, as tentativas não ficam em loop sem feedback. Após duas derrotas em Avançar, recuar à horda anterior e ficar nela em Farmar até nova decisão; se for chefe, a tentativa de recuperação pode ocorrer no mesmo marco se o jogador escolher Avançar novamente. Não remover ouro, equipamentos, nível ou desbloqueios.
5. **Offline:** manter cálculo por eventos e sem limite de horas. O modo salvo é respeitado; se falhar repetidamente em Avançar, recuar e continuar farmando com segurança. O resumo informa recursos, progresso e o motivo de qualquer recuo. Saves antigos são migrados sem perder ouro, inventário ou progresso.
6. **Verificação:** testes para os 96 níveis e ciclos, marcos e recompensas, modos, recuo, defesa, migração, offline equivalente a online e ausência de duplicação. Verificar UI responsiva e controles em navegador. Medir comparativamente farmar e avançar, marcos alcançados e mortes; ajustar números após observação, não apenas aumentar dano.

O crescimento básico do jogador foi reduzido de +2/+7 para +1/+5 por nível e o dano inicial para 6; subir de nível restaura apenas 15% da vida. Os inimigos ganham escala de 17% por nível local e multiplicadores por ciclo (1,18× vida, 1,12× dano/XP e 1,15× ouro), limitados em 100 incrementos para evitar valores não finitos. O primeiro golpe pesado do chefe é anunciado, e os próximos ocorrem a cada três ataques. Isso preserva o início acessível e cria pressão crescente em ciclos posteriores.

Simulação reproduzível após essa alteração (sem compras, sem cliques e sorte fixa de 0,95): em 5 minutos, nível 10 e horda 16; em 1 hora, nível 38 e recuo automático para Farmar na horda 87; em 8 horas, nível 91 e ainda na horda 87. Com três sementes aleatórias distintas, uma hora levou às hordas 50, 15 e 37, todas ainda em Avançar: drops influenciam o resultado, e a dificuldade precisa continuar sendo observada em testes com jogadores.

## Fase 2 — decisões de preparação (próxima)

- Acrescentar melhorias especializadas: dano contra um tipo de inimigo, resistência a golpes pesados e recuperação entre hordas. Mostrar antes/depois e custo; não automatizar compras.
- Dar efeitos distintos a equipamentos (ouro extra em Farmar, resistência contra elfos ou dano após bloqueio); manter autoequipar como opção e permitir comparação dos efeitos.
- Melhorar a previsão de risco com base em dano por segundo e vida restante, sem prometer precisão sobre o resultado de cada combate.

## Fase 3 — metas e avaliação (posterior)

- Contratos opcionais (por exemplo, vencer 10 orcs ou derrotar um chefe sem poção), recompensas de domínio e cosméticos; sem sequência diária obrigatória.
- Instrumentar localmente, se necessário: primeiro chefe, primeira mudança de modo, primeira compra, tentativas e vitórias por marco, retornos offline e motivo de recuo. Sem coleta externa.
- Observar: jogadores sem interação ainda progridem confortavelmente no início; encontram uma decisão significativa nos primeiros 10–15 minutos; conseguem superar o primeiro chefe após ajustar a estratégia. Se quase todos só esperarem ou quase ninguém vencer o primeiro chefe, revisar os números.

## Referências e limites

- [Ryan, Rigby e Przybylski (2006), *The Motivational Pull of Video Games*](https://selfdeterminationtheory.org/SDT/documents/2006_RyanRigbyPrzybylski_MandE.pdf): quatro estudos associam autonomia e competência percebidas ao prazer de jogar; o estudo com comunidade multiplayer também aponta conexão social. Não é um estudo específico de idle games.
- [Daniel Cook (2007), *The Chemistry of Game Design*](https://www.gamedeveloper.com/design/the-chemistry-of-game-design): ensaio de design sobre encadear habilidades e dar utilidade ao que foi aprendido; não é uma prova experimental.

Os multiplicadores e tempos acima são hipóteses iniciais de balanceamento. A validação técnica não substitui testes com jogadores.
