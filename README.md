# Horda Eterna

Um RPG idle original para navegador, em português, inspirado no formato de jogos de barra de tarefas. Não usa dependências externas, APIs ou contas.

## Executar

Com Node.js 18 ou superior:

```sh
npm start
```

Abra `http://localhost:4173`. A variável `PORT` permite mudar a porta. Para testar a simulação:

```sh
npm test
```

Também é possível servir a pasta por qualquer servidor estático. Depois da primeira visita em HTTPS ou `localhost`, o service worker salva os arquivos para uso offline. O progresso fica no `localStorage` do navegador; limpar os dados do site apaga a jornada. Não use `file://` para executar o jogo.

O plano de evolução e os critérios de balanceamento estão em [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md).
O mapa da arquitetura e o padrão para contribuir ou adicionar cards estão em [AGENTS.md](./AGENTS.md).

## Arte e interface

A interface apresenta os painéis no topo e a cena em largura total na parte inferior. O contêiner de combate permanece fixo na borda inferior enquanto as estatísticas são exibidas e sobe naturalmente no fim da página para abrir espaço aos anúncios e ao rodapé. A cena usa Canvas com pixels nítidos, camadas horizontais e entrada de inimigos, sem modificar o combate. O HUD, os controles e os indicadores ficam dentro da cena. Os personagens e ícones usam o atlas CC0 de Kenney; o pacote original está em `kenney_micro-roguelike/` e sua licença está em `kenney_micro-roguelike/License.txt`.

Os números grandes são abreviados na interface: `1K`, `1.35k`, `1M`, `1B`, `1T` e assim por diante. A abreviação usa até duas casas decimais; os valores completos continuam sendo usados no jogo e no save.

Para substituir os sprites padrão por animações licenciadas, coloque os arquivos em `assets/` e configure `SPRITES` em [sprites.js](./sprites.js). Cada animação pode ter `src`, `width`, `height`, `frames`, `fps`, `row`, `sheetHeight`, `scale`, `facing` e `loop`. Use `idle`, `walk`, `attack`, `hit`, `death` e `block` como estados; o adaptador usa `idle` quando o estado específico não existir. Animações podem compartilhar um arquivo em linhas diferentes usando `row` e `sheetHeight`; `death` não repete por padrão. Os arquivos locais são servidos pelo servidor e armazenados no cache quando usados. O espaço de publicidade é reservado e não carrega scripts de terceiros.

A fonte [Silkscreen](https://fonts.google.com/specimen/Silkscreen) é usada em todo o projeto com peso 500, usando o desenho regular para manter a legibilidade, e servida localmente em `assets/fonts/`. A licença SIL Open Font License acompanha os arquivos em `assets/fonts/OFL.txt`.

## Como funciona

- O combate é automático; clicar no campo ou em **Atacar agora**, ou pressionar **Espaço**, causa um golpe manual (limite de um a cada 300 ms). Cada golpe também acumula 25% de dano por segundo por três segundos, até +100%; o bônus expira sem cliques e não se acumula durante a ausência prolongada. O HUD mostra o DPS atual. Os botões **Melhorias** e **Habilidades** exibem `!` quando há opções acessíveis com o ouro atual.
- Cada horda tem cinco inimigos. Goblin, elfo negro e orc aparecem nessa ordem e possuem 32 níveis cada. Após os 96 níveis, um novo ciclo começa com inimigos e recompensas maiores.
- **Farmar** repete a horda escolhida para ganhar ouro e itens com 25% da experiência; se a horda escolhida é de chefe, farma a anterior. **Avançar** desbloqueia a próxima horda e concede experiência integral. Cada inimigo concede ouro e experiência; o nível melhora dano e vida, e o ouro compra melhorias permanentes. A velocidade tem um mínimo de 0,45 s entre ataques.
- Nos níveis **8, 16, 24 e 32** de cada inimigo, o quinto combate é um chefe com 3× vida, 1,5× dano e 3× ouro/XP. A primeira vitória por chefe e ciclo concede item raro ou melhor. No primeiro ataque e depois a cada terceiro, ele anuncia um golpe pesado: pressione **D** ou **Bloquear** no último segundo do aviso para reduzir o dano em 70%. A recarga é de 15 segundos; o bloqueio automático pode ser ativado e funciona offline.
- Itens têm quatro raridades e três espaços de equipamento: arma, armadura e amuleto. Um item melhor é equipado automaticamente; é possível escolher outro no inventário. O inventário guarda até 60 itens e descarta o item não equipado mais fraco se ficar cheio.
- O jogador recupera 25% da vida ao concluir uma horda e 15% ao subir de nível. Ao cair, retorna em seis segundos; após duas quedas em Avançar, recua uma horda e muda para Farmar, sem perder ouro, itens ou níveis. Escolha Avançar novamente para tentar o marco.
- O tempo ausente é calculado por eventos, com o mesmo combate e as mesmas probabilidades de drop do jogo aberto. Não há limite de horas offline. O último progresso é salvo ao ocultar ou sair da página e periodicamente enquanto ela está aberta.
- Melhorias especializadas aumentam dano contra um tipo de inimigo, reduzem golpes pesados ou recuperam mais vida entre hordas. Itens incomuns ou melhores podem trazer efeitos: ouro extra em Farmar, resistência contra elfos ou dano após bloquear. A comparação do inventário soma oito pontos por efeito, além do valor base; equipamentos podem ser trocados manualmente e o autoequipamento pode ser desligado.
- Contratos opcionais concedem ouro e um título cosmético ao serem resgatados: primeiro chefe, três chefes no ciclo atual e dez orcs no total. O contrato de ciclo pode ser concluído novamente no próximo ciclo; os demais são únicos. Nenhuma sequência diária é obrigatória.
- O ouro por minuto considera o ouro recebido em combate e contratos, não o saldo após compras, e inclui o tempo simulado offline. Em saves antigos, o saldo inicial é usado como estimativa de ouro recebido, pois o histórico não existia.
