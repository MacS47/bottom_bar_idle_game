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

## Como funciona

- O combate é automático; clicar no campo ou em **Atacar agora**, ou pressionar **Espaço**, causa um golpe manual (limite de um a cada 300 ms).
- Cada horda tem cinco inimigos. Goblin, elfo negro e orc aparecem nessa ordem e possuem 32 níveis cada. Após os 96 níveis, um novo ciclo começa com inimigos e recompensas maiores.
- **Farmar** repete a horda escolhida para ganhar ouro e itens com 25% da experiência; se a horda escolhida é de chefe, farma a anterior. **Avançar** desbloqueia a próxima horda e concede experiência integral. Cada inimigo concede ouro e experiência; o nível melhora dano e vida, e o ouro compra melhorias permanentes. A velocidade tem um mínimo de 0,45 s entre ataques.
- Nos níveis **8, 16, 24 e 32** de cada inimigo, o quinto combate é um chefe com 3× vida, 1,5× dano e 3× ouro/XP. A primeira vitória por chefe e ciclo concede item raro ou melhor. No primeiro ataque e depois a cada terceiro, ele anuncia um golpe pesado: pressione **D** ou **Bloquear** no último segundo do aviso para reduzir o dano em 70%. A recarga é de 15 segundos; o bloqueio automático pode ser ativado e funciona offline.
- Itens têm quatro raridades e três espaços de equipamento: arma, armadura e amuleto. Um item melhor é equipado automaticamente; é possível escolher outro no inventário. O inventário guarda até 60 itens e descarta o item não equipado mais fraco se ficar cheio.
- O jogador recupera 25% da vida ao concluir uma horda e 15% ao subir de nível. Ao cair, retorna em seis segundos; após duas quedas em Avançar, recua uma horda e muda para Farmar, sem perder ouro, itens ou níveis. Escolha Avançar novamente para tentar o marco.
- O tempo ausente é calculado por eventos, com o mesmo combate e as mesmas probabilidades de drop do jogo aberto. Não há limite de horas offline. O último progresso é salvo ao ocultar ou sair da página e periodicamente enquanto ela está aberta.
