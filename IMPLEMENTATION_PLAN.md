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

O crescimento básico do jogador foi reduzido de +2/+7 para +1/+5 por nível e o dano inicial para 6; subir de nível restaura apenas 15% da vida. Os inimigos ganham escala de 17% por nível local e multiplicadores por ciclo (1,18× vida, 1,12× dano/XP e 1,15× ouro), limitados em 100 incrementos para evitar valores não finitos. O primeiro golpe pesado do chefe é anunciado, e os próximos ocorrem a cada três ataques. Isso preserva o início acessível e cria pressão crescente em ciclos posteriores. Esta descrição e a simulação abaixo são a referência histórica; as curvas atuais estão na seção de balanceamento contínuo abaixo.

Simulação reproduzível após essa alteração (sem compras, sem cliques e sorte fixa de 0,95): em 5 minutos, nível 10 e horda 16; em 1 hora, nível 38 e recuo automático para Farmar na horda 87; em 8 horas, nível 91 e ainda na horda 87. Com três sementes aleatórias distintas, uma hora levou às hordas 50, 15 e 37, todas ainda em Avançar: drops influenciam o resultado, e a dificuldade precisa continuar sendo observada em testes com jogadores.

## Fase 2 — decisões de preparação (implementada)

- Acrescentar melhorias especializadas: dano contra um tipo de inimigo, resistência a golpes pesados e recuperação entre hordas. Mostrar antes/depois e custo; não automatizar compras.
- Dar efeitos distintos a equipamentos (ouro extra em Farmar, resistência contra elfos ou dano após bloqueio); manter autoequipar como opção e permitir comparação dos efeitos.
- Melhorar a previsão de risco com base em dano por segundo e vida restante, sem prometer precisão sobre o resultado de cada combate.

## Fase 3 — metas e avaliação (contratos implementados; observação com jogadores pendente)

- Contratos opcionais (por exemplo, vencer 10 orcs ou derrotar um chefe sem poção), recompensas de domínio e cosméticos; sem sequência diária obrigatória.
- Instrumentar localmente, se necessário: primeiro chefe, primeira mudança de modo, primeira compra, tentativas e vitórias por marco, retornos offline e motivo de recuo. Sem coleta externa.
- Observar: jogadores sem interação ainda progridem confortavelmente no início; encontram uma decisão significativa nos primeiros 10–15 minutos; conseguem superar o primeiro chefe após ajustar a estratégia. Se quase todos só esperarem ou quase ninguém vencer o primeiro chefe, revisar os números.

## Referências e limites

- [Ryan, Rigby e Przybylski (2006), *The Motivational Pull of Video Games*](https://selfdeterminationtheory.org/SDT/documents/2006_RyanRigbyPrzybylski_MandE.pdf): quatro estudos associam autonomia e competência percebidas ao prazer de jogar; o estudo com comunidade multiplayer também aponta conexão social. Não é um estudo específico de idle games.
- [Daniel Cook (2007), *The Chemistry of Game Design*](https://www.gamedeveloper.com/design/the-chemistry-of-game-design): ensaio de design sobre encadear habilidades e dar utilidade ao que foi aprendido; não é uma prova experimental.

Os multiplicadores e tempos acima são hipóteses iniciais de balanceamento. A validação técnica não substitui testes com jogadores.

## Balanceamento contínuo — nível global e interação

- O nível global começa em 1: `(cycle - 1) * 96 + stage + 1`, com `cycle` persistido a partir de 1. As famílias mantêm multiplicadores próprios de vida/dano: Goblin `0,85/0,85`, Elfo `1/1`, Orc `1,25/1,2`. A vida inicial dos comuns é 24, 38 e 55. Os multiplicadores por 96 níveis são independentes: vida `6`, dano `2,5`, ouro `3`, XP `2`. Chefes mantêm `3×` vida/ouro/XP e `1,5×` dano. As curvas são configuradas em `BALANCE` no motor; a família continua distinguível ao longo dos ciclos.
- O jogador evolui separadamente: dano base 6 com `1,06` por nível e vida base 65 com `1,045`; melhorias e equipamentos multiplicam os atributos de forma independente. O piso de resistência de cada encontro é de dois golpes normais e seis golpes de chefe, calculado sem bônus temporários, para que compras e equipamentos não produzam abates de um golpe; upgrades/equipamentos não apagam dano já causado. Saves antigos preservam o dano causado no encontro atual e os recursos existentes.
- O ataque automático mantém o DPS estável conforme a cadência e os atributos. Cada golpe manual concede `+25%` de dano (até `+100%`) por três segundos, renovados pelo último golpe; o limite de 300 ms permanece. O bônus é temporário, não entra na previsão de risco e expira antes de simular ausência prolongada; o HUD mostra DPS e ímpeto.
- `combatMetrics` expõe `hitsToKill`, `timeToKill`, `hitsToDefeatPlayer`, `survivalTime` e `dps`. O indicador de ouro por minuto usa `goldEarned / playTime`: inclui combate, bônus de Farmar e contratos; não desconta compras e inclui tempo offline. Em saves antigos o saldo é a única estimativa disponível para o histórico de ouro. Avaliar esses indicadores por nível e por família antes de alterar as curvas.

## Próximos passos — apresentação, sprites e publicação

### O que ainda falta do plano original

- **Fase 1 — concluída:** Farmar/Avançar, chefes, bloqueio manual/automático, recuo, migração de saves e risco inicial estão implementados. A previsão ainda é aproximada; a fase 2 propõe calcular risco com DPS e vida restante. A horda de chefe tem 3× ouro/XP e item garantido na primeira vitória, mas a previsão da próxima horda ainda não exibe o prêmio explicitamente; isso é uma melhoria de interface.
- **Fase 2 — implementada:** melhorias especializadas, efeitos de equipamentos, comparação de itens e risco com DPS e vida atual.
- **Fase 3 — parcialmente implementada:** contratos opcionais com recompensa e títulos; instrumentação local opcional e observação de jogadores seguem pendentes. Não há coleta externa.
- **Validar antes da publicação:** confirmar em jogo real se a primeira horda de chefe ensina o bloqueio e se a previsão de risco acompanha as mudanças de vida e equipamento. O plano não inclui backend, placar global nem sincronização nesta etapa.

### Nova ordem recomendada

| Ordem | Entrega | Resultado esperado |
|---|---|---|
| 1 | **Separar visual do combate e reorganizar a página** | Topo: status do jogador, habilidades, modificadores, inventário, tesouro, ciclo e estatísticas. Rodapé: faixa visual de 100% da largura da janela, sem limitar a cena ao contêiner central. Controles e informações essenciais de combate continuam visíveis. No celular, painéis em abas ou em grade compacta; a cena não pode cobrir os controles. |
| 2 | **Movimento horizontal da cena** | Criar camadas de cenário com paralaxe, deslocamento em X e entrada/saída de inimigos; manter o jogador em posição estável e a câmera seguindo a ação. A simulação não depende da animação: deslocamento e efeitos são visuais, sem alterar dano, XP, drops ou offline. |
| 3 | **Sprites e animações** | Implementar um adaptador de sprites por personagem e estado; manter os SVGs atuais como fallback. Começar com o jogador e os três inimigos. Animações prioritárias: `idle`, `walk/run`, `attack`, `hit`, `death` e `block` para o jogador. Priorizar `idle`, `walk/run` e `attack` se o pacote só oferecer parte das animações. |
| 4 | **Decisões de preparação** | Fase 2 original: melhorias especializadas, efeitos em equipamentos e comparação; mostrar no topo modificadores ativos e impacto da próxima compra. A previsão de risco passa a refletir DPS, vida atual e o efeito do bloqueio, sem prometer precisão absoluta. |
| 5 | **Áreas de anúncio e preparação de publicação** | Reservar contêineres com dimensões fixas e rótulo de publicidade, separados dos controles e sem sobrepor a cena; inicialmente sem anúncios ativos. Depois, integrar uma rede apenas se aprovada, com carregamento opcional e sem dependência para jogar offline. Verificar privacidade/consentimento conforme público e jurisdição; preparar política de privacidade e canal de contato. |
| 6 | **Metas e avaliação** | Fase 3 original: contratos opcionais, marcos e cosméticos; medir localmente primeira mudança de modo, compra, tentativas/vitórias do primeiro chefe e retorno offline, sem coleta externa por padrão. |
| 7 | **Posterior — Supabase e placar global** | Identidade opcional, sincronização de save e leaderboard com validação no servidor. Não enviar progresso confiável do cliente como se fosse autoritativo. Definir regras de ranking e proteção contra manipulação antes de publicar placares; manter modo local/offline. |

Entrega inicial da interface: painéis de status, habilidades/modificadores, inventário, tesouro e estatísticas no topo; cena de largura total no final; espaço reservado para publicidade, sem SDK. A cena usa camadas horizontais e entrada de inimigos, mantendo o combate no motor existente. O adaptador de sprites mantém SVG como fallback e pode carregar arquivos locais licenciados; nenhum asset externo foi comprado ou adicionado.

Entrega de preparação e contratos: cinco melhorias especializadas; efeitos em itens incomuns ou melhores; autoequipamento opcional e comparação; risco com DPS e vida atual; contratos de primeiro chefe, três chefes por ciclo e dez orcs, com ouro e títulos cosméticos. O contador de orcs de saves antigos começa em zero porque a versão anterior não registrava o tipo de inimigo abatido. Anúncios reais continuam aguardando a rede escolhida e aprovação; Supabase e ranking global permanecem fora desta etapa.

### Critérios para assets de pixel art

- Comprar um pacote com licença que permita uso em jogo publicado na web e, se aplicável, monetizado; guardar a licença/recibo e atribuição exigida fora do código, com documentação de origem no projeto. Confirmar se redistribuição dos arquivos originais é permitida e se a licença cobre as quatro entidades e eventuais variações de chefes.
- Preferir um pacote coerente para jogador, goblin, elfo negro e orc; procurar spritesheets ou quadros PNG transparentes, escala e pivô compatíveis, orientação consistente e animações nomeadas. Para uma primeira compra, priorizar os estados `idle`, `walk/run`, `attack` e `hit`; `death` e `block` podem ser adicionados depois se forem opcionais.
- Ao integrar, documentar tamanho de quadro, número de quadros, duração/FPS por animação, ponto de contato com o chão e origem de cada asset. Para estados ausentes, manter fallback próprio em vez de inventar uma licença ou reutilizar arte de terceiros sem autorização.
- Os SVGs atuais podem ser mantidos para retratos e inventário; a cena usa sprites animados. O motor de combate continua no JavaScript atual. Usar DOM/CSS com sprite sheets é suficiente para começar; Canvas pode ser introduzido apenas se houver necessidade real de renderizar muitas entidades ou efeitos.
- Guardar assets locais no cache do service worker para funcionamento offline. Preservar `prefers-reduced-motion`; reduzir ou parar movimento decorativo sem alterar combate e temporizadores. Verificar que animações não se acumulam em abas ocultas e não bloqueiam os controles.

### Publicidade e publicação

- Começar com espaços reservados, sem SDK nem script de anúncio. A implementação real depende da rede escolhida e da aprovação do site; não confundir anúncios com botões de jogo ou colocá-los sobre controles. Não recompensar cliques e não instalar anúncios que exijam conexão para iniciar o jogo.
- A faixa visual de 100% deve ser a da cena, não a do anúncio. Reservar espaços fora do campo de batalha (por exemplo, entre painéis no desktop e em posição separada no celular); evitar anúncios fixos cobrindo a área de combate. Sem anúncios offline e sem bloqueio de progresso quando não há conexão.
- Verificar políticas da rede selecionada, consentimento quando exigido e acessibilidade; a aprovação não é garantida. A referência oficial abaixo é do AdSense, caso essa seja a rede escolhida: [políticas de posicionamento de anúncios](https://support.google.com/adsense/answer/1346295?hl=pt-BR).
