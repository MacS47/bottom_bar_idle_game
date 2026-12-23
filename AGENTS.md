# Padrão de desenvolvimento

Este guia é para pessoas e agentes que alteram o jogo. O projeto usa JavaScript ES modules, DOM e Canvas, sem dependências de execução ou etapa de compilação. A interface e os textos voltados ao jogador são em português.

## Mapa e fronteiras

| Módulo | Responsabilidade |
| --- | --- |
| `engine.js` | Simulação pura: estado, combate, progressão, itens, contratos, risco, saves e tempo offline. Não conhece DOM, Canvas, armazenamento do navegador ou sprites. |
| `game.js` | Composição e ciclo de vida: inicializa o estado, conecta eventos, salva/restaura, avança o relógio e chama os renderizadores. Não contém templates dos cards nem lógica de animação. |
| `cards.js` | Registro dos cards de informações e seus templates. Seletores e ações são declarados junto com cada card; renderizadores recebem `state`, `enemy` e `ui`. |
| `battle-view.js` | HUD, estratégia, risco, aviso de chefe e indicadores do campo de batalha. Não executa animações nem altera o estado. |
| `scene-controller.js` | Estados visuais dos lutadores, transições e texto de dano. Recebe estado, não calcula regras de combate; pode receber sprite e temporizadores injetados para testes. |
| `pixel-scene.js` | Canvas de cenário, camadas e paralaxe. Recebe canvas/contêiner; não conhece a simulação. O tema e modo vêm de `data-theme` e `data-mode`. |
| `sprites.js`, `pixel-art.js` | Adaptador opcional de sprites e atlas/ícones de fallback. |
| `ui.js` | Acesso ao DOM, formatação, escape de HTML, cache de templates, listas com chaves e delegação de ações. |
| `index.html`, `styles.css` | Estrutura estática, pontos de montagem e aparência. `server.js` e `sw.js` controlam publicação e cache offline. |

Fluxo: `engine.js` produz o estado → `game.js` chama `cards.render` e `battle.render` → `scene.render` consome o mesmo estado → Canvas lê apenas os atributos visuais. Ações de interface chamam a simulação em `game.js`, salvam quando apropriado e renderizam novamente. Um card nunca chama `save`, `render`, `localStorage` ou `buyUpgrade` diretamente. Para novas regras, comece pela engine e teste-a sem navegador.

## Adicionar ou alterar um card

1. Em `cards.js`, crie uma função `render(state, enemy, ui)` e acrescente uma entrada em `DASHBOARD_CARDS`. Use `id` único correspondente a um elemento existente em `index.html` (o contêiner do card ou o ponto de montagem); para ações, o ID deve ser o contêiner que contém os botões.
2. Use `ui.text`, `ui.bar`, `ui.html` ou `ui.list`; use `escapeHtml` para dados de save/usuário e `number` para números exibidos, com `fixed` apenas quando casas fixas forem necessárias. A formatação compacta usa ponto decimal e sufixos `K/k`, `M`, `B`, `T` e seguintes; não formate o estado nem o save. Prefira `ui.html` com chave estável para conteúdo que não muda a cada quadro. Para listas dinâmicas, use `ui.list` com `id` estável, `key` que descreva os dados visíveis e `markup` da linha; isso preserva os elementos e o foco das linhas que não mudaram.
3. Se houver interação, declare `action: { selector, name }`. Vincule `name` em `game.js` ao manipulador que chama a engine e salva/renderiza conforme a ação. `selector` deve encontrar o botão; use atributos `data-*` para transportar IDs, sem HTML inline nem handlers por linha. O registro rejeita IDs duplicados e ações sem manipulador; listas rejeitam IDs duplicados.
4. Para campos de combate use `battle-view.js`; animações pertencem a `scene-controller.js` e cenário a `pixel-scene.js`. Não adicione regras de balanceamento ou de temporização de combate à apresentação.
5. Mantenha o jogo jogável com animações ausentes e `prefers-reduced-motion`; o movimento visual não pode mudar dano, XP, drops ou offline. Não misture dados de estado com temporizadores de apresentação.

## Adicionar um módulo ou validar mudanças

- Importe o módulo com caminho relativo explícito em `game.js` ou no módulo consumidor. Adicione cada novo módulo JavaScript ao `FILES` de `sw.js` e à lista permitida de `server.js`; altere a versão de `CACHE` ao mudar arquivos precacheados para que instalações antigas recebam a nova versão. O teste de integração verifica o grafo de imports e a cobertura dessas duas listas.
- `npm test` executa a simulação e os testes dos módulos visuais/integração. `npm start` abre `http://localhost:4173`. Não acrescente dependências para testar lógica pura: injete os poucos limites de DOM/tempo necessários.
- Ao mudar regras, acrescente casos de borda em `test/engine.test.js`. Ao mudar apresentação, acrescente testes em `test/ui.test.js` para cards/ações, HUD ou cena; teste a mudança de estado e a estabilidade de elementos quando relevante. Evite testes que apenas repetem constantes ou markup estático.
- Em mudanças de interface, confira também no navegador: os dois modos, compra e equipamento, contratos, aviso e bloqueio de chefe, abas, teclado, layout pequeno e retorno offline. Para confirmar offline após uma alteração de cache, faça uma visita online, aguarde o service worker controlar a página e recarregue offline.
- Preserve as mudanças locais não relacionadas. Para assets opcionais e licença, siga o [README](./README.md); não introduza dependências externas ou anúncios para que o jogo funcione.
