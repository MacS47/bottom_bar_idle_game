import { ENEMIES, UPGRADES, EFFECTS, CONTRACTS, SAVE_KEY, BOSS_LEVELS, BLOCK_WARNING, BLOCK_WINDOW, newGame, currentEnemy, xpNeeded, stats, attackPower, itemScore, upgradeCost, buyUpgrade, manualAttack, update, restore, hordeProgress, itemDetails, equipItem, setMode, riskAssessment, bossHeavy, canBlock, block, contractProgress, contractKey, claimContract } from './engine.js';
import { applySprite } from './sprites.js';
import { pixelIcon } from './pixel-art.js';
import { startPixelScene } from './pixel-scene.js';

const $ = (id) => document.getElementById(id);
const icon = (name) => pixelIcon(name);
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const number = (value) => new Intl.NumberFormat('pt-BR', { notation: value >= 1000000 ? 'compact' : 'standard', maximumFractionDigits: value >= 1000000 ? 1 : 0 }).format(value);
const time = (seconds) => {
  if (seconds < 60) return `${Math.floor(seconds)}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}min`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ${Math.floor(seconds % 3600 / 60)}min`;
  return `${Math.floor(seconds / 86400)}d ${Math.floor(seconds % 86400 / 3600)}h`;
};

let storageAvailable = true;
let saveErrorShown = false;
let state = newGame();
try {
  const stored = localStorage.getItem(SAVE_KEY);
  if (stored) {
    const restored = restore(JSON.parse(stored));
    if (restored) state = restored;
    else showStorageWarning('O progresso salvo não pôde ser lido. Uma nova jornada foi iniciada.');
  }
} catch (error) {
  if (error instanceof SyntaxError) showStorageWarning('O progresso salvo estava corrompido. Uma nova jornada foi iniciada.');
  else { storageAvailable = false; showStorageWarning('O navegador bloqueou o salvamento. O jogo funcionará apenas nesta sessão.'); }
}

let lastSaved = 0;
let lastRender = 0;
let lastUiKey = '';
let tab = 'items';
let toastTimer;
let manualTimer;
let sceneKey = '';
let sceneHp = null;
let sceneKills = null;
let heroVisual = 'idle';
let enemyVisual = 'idle';
let sceneTimer;

function setSceneState(character, stateName) {
  const hero = character === 'hero';
  const element = $(hero ? 'hero-fighter' : 'enemy-fighter');
  if (hero) heroVisual = stateName; else enemyVisual = stateName;
  applySprite(element, hero ? 'hero' : currentEnemy(state).id, stateName);
}

function renderScene(enemy) {
  const field = $('battlefield');
  const key = `${state.cycle}:${state.stage}:${state.enemyIndex}`;
  const enemyElement = $('enemy-fighter');
  field.dataset.mode = state.mode;
  field.classList.toggle('scene-paused', document.hidden || state.respawnTimer > 0);
  if (sceneKey !== key) {
    const defeated = sceneKills !== null && state.totalKills > sceneKills;
    if (sceneKey) {
      enemyElement.classList.remove('entering', 'leaving');
      void enemyElement.offsetWidth;
      enemyElement.classList.add('entering');
    }
    sceneKey = key;
    sceneHp = state.enemyHp;
    setSceneState('enemy', defeated ? 'death' : 'walk');
    setSceneState('hero', 'walk');
    clearTimeout(sceneTimer);
    sceneTimer = setTimeout(() => { setSceneState('enemy', 'idle'); setSceneState('hero', 'idle'); }, 420);
  } else if (sceneHp !== null && state.enemyHp < sceneHp) {
    animateAttack();
  }
  sceneHp = state.enemyHp;
  sceneKills = state.totalKills;
  if (state.respawnTimer > 0) setSceneState('hero', 'death');
  applySprite($('hero-fighter'), 'hero', heroVisual);
  applySprite(enemyElement, enemy.id, enemyVisual);
}

function save() {
  if (!storageAvailable) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    lastSaved = Date.now();
  } catch (error) {
    if (!saveErrorShown) showStorageWarning('Não foi possível salvar. Libere espaço no navegador para manter seu progresso.');
    storageAvailable = false;
  }
}

function showStorageWarning(message) {
  saveErrorShown = true;
  window.addEventListener('DOMContentLoaded', () => {
    $('connection').classList.add('offline');
    $('connection').querySelector('span').textContent = 'Salvamento indisponível';
    toast(message);
  }, { once: true });
}

function toast(message, duration = 8500) {
  clearTimeout(toastTimer);
  const element = $('toast');
  element.innerHTML = `<span>${message}</span><button aria-label="Fechar mensagem">×</button>`;
  element.hidden = false;
  element.querySelector('button').addEventListener('click', () => { element.hidden = true; });
  if (duration) toastTimer = setTimeout(() => { element.hidden = true; }, duration);
}

function showOffline(reward) {
  if (!reward || (reward.seconds < 10)) return;
  const bits = [`<strong>+${number(reward.gold)} ouro</strong>`, `${number(reward.kills)} inimigos`, `${number(reward.hordes)} hordas`];
  if (reward.items) bits.push(`${number(reward.items)} ${reward.items === 1 ? 'item' : 'itens'}`);
  if (reward.levels) bits.push(`${number(reward.levels)} ${reward.levels === 1 ? 'nível' : 'níveis'}`);
  if (reward.bosses) bits.push(`${number(reward.bosses)} ${reward.bosses === 1 ? 'chefe' : 'chefes'}`);
  if (reward.retreats) bits.push(`recuo: ${escapeHtml(state.lastRetreat)}`);
  toast(`<strong>Você ficou fora por ${time(reward.seconds)}.</strong><br>${bits.join(' • ')}. Bem-vindo de volta!`, 12000);
}

function refresh(now = Date.now()) {
  const reward = update(state, now);
  if (reward) showOffline(reward);
  render();
}

function setText(id, value) {
  const element = $(id);
  if (element.textContent !== String(value)) element.textContent = value;
}

function setBar(id, value, max) {
  const width = `${Math.min(100, Math.max(0, value / max * 100))}%`;
  if ($(id).style.width !== width) $(id).style.width = width;
}

function renderUpgrades() {
  for (const [target, specialized] of [['upgrades', false], ['special-upgrades', true]]) {
    const previous = $(target);
    if (!previous.children.length) {
      previous.innerHTML = UPGRADES.filter(upgrade => (['attack', 'speed', 'health'].includes(upgrade.id)) !== specialized).map(upgrade => `<div class="upgrade"><span class="upgrade-icon">${icon(upgrade.icon)}</span><div class="upgrade-info"><strong>${upgrade.name}</strong><small>${upgrade.description}</small></div><button class="upgrade-buy" data-upgrade="${upgrade.id}" aria-label="Comprar ${upgrade.name}"></button></div>`).join('');
      previous.querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
      const id = button.dataset.upgrade;
      if (buyUpgrade(state, id)) { save(); render(); }
      }));
    }
    previous.querySelectorAll('button').forEach(button => {
      const id = button.dataset.upgrade;
      const cost = upgradeCost(state, id);
      const maxed = !Number.isFinite(cost) || id === 'speed' && stats(state).speed <= 0.45;
      button.innerHTML = maxed ? 'MÁX' : `${icon('coin')} ${number(cost)}`;
      button.disabled = maxed || state.gold < cost;
      button.title = maxed ? 'Nível máximo atingido' : `Nível ${state.upgrades[id]} • Custo: ${number(cost)} ouro • ${UPGRADES.find(upgrade => upgrade.id === id).description}`;
    });
  }
}

function renderRoute(enemy) {
  const selected = ENEMIES.findIndex(entry => entry.id === enemy.id);
  const route = $('enemy-route');
  if (!route.children.length) {
    route.innerHTML = ENEMIES.map(entry => `<article class="enemy-card" data-enemy="${entry.id}">${pixelIcon(entry.icon, 'pixel-tile route-art')}<div><strong>${entry.name}</strong><small>${entry.title}</small></div></article>`).join('');
  }
  route.querySelectorAll('.enemy-card').forEach((card, index) => {
    card.classList.toggle('active', index === selected);
    card.classList.toggle('locked', index > selected);
    card.setAttribute('aria-label', `${ENEMIES[index].name}: ${index < selected ? 'concluído' : index === selected ? `nível ${enemy.level} de 32` : 'bloqueado'}`);
    card.title = card.getAttribute('aria-label');
  });
  const track = $('level-track');
  if (!track.children.length) track.innerHTML = Array.from({ length: 32 }, (_, index) => `<span title="Nível ${index + 1}" aria-label="Nível ${index + 1}"></span>`).join('');
  [...track.children].forEach((level, index) => {
    level.classList.toggle('done', index < enemy.level - 1);
    level.classList.toggle('active', index === enemy.level - 1);
    level.classList.toggle('boss', BOSS_LEVELS.includes(index + 1));
    level.title = `Nível ${index + 1}${BOSS_LEVELS.includes(index + 1) ? ' • Chefe' : ''}`;
    level.setAttribute('aria-label', level.title);
  });
  track.setAttribute('aria-label', `Nível ${enemy.level} de 32 do ${enemy.name}`);
}

function renderStrategy(enemy) {
  for (const mode of ['farm', 'advance']) {
    const button = $(`mode-${mode}`);
    button.classList.toggle('active', state.mode === mode);
    button.setAttribute('aria-pressed', state.mode === mode);
  }
  $('mode-farm').title = 'Repetir a horda atual com 25% da experiência; se for chefe, farmar a horda anterior.';
  $('mode-advance').title = 'Vencer a horda atual e desbloquear a próxima com experiência integral.';
  const upcoming = state.mode === 'advance' && !enemy.milestone && state.stage < 95 ? state.stage + 1 : state.stage;
  const risk = riskAssessment(state, upcoming);
  $('risk').dataset.level = risk.label;
  [...$('risk-meter').children].forEach((dot, index) => dot.classList.toggle('filled', index < (risk.label === 'Alto' ? 5 : risk.label === 'Médio' ? 3 : 1)));
  setText('risk-label', `Risco ${upcoming === state.stage ? 'da horda' : 'da próxima'}: ${risk.label}`);
  setText('risk-detail', `${risk.enemy.name} ${risk.enemy.level} • ${risk.enemy.maxHp} vida • ${risk.enemy.damage} dano${risk.enemy.boss ? ' • Chefe' : ''}`);
  $('risk').title = `Dano previsto sem bloqueio: ${risk.incoming}; vida atual: ${Math.ceil(state.heroHp)} / ${stats(state).maxHp}. DPS estimado: ${risk.dps.toFixed(1)}. ${state.mode === 'farm' ? 'Farmar concede 25% da experiência.' : 'Avançar concede experiência integral.'}`;
  setText('risk-summary', `${risk.dps.toFixed(1)} DPS • ${Math.ceil(state.heroHp)}/${stats(state).maxHp} vida`);
  if (risk.enemy.boss) $('risk').title += ` Recompensa: ${number(risk.enemy.gold)} ouro e ${number(risk.enemy.xp)} XP${state.bossWins.includes(`${state.cycle}:${upcoming}`) ? '' : '; item raro ou melhor garantido na primeira vitória'}.`;
  $('retreat-note').hidden = !state.lastRetreat;
  setText('retreat-note', state.lastRetreat);
  $('auto-block').checked = state.autoBlock;
  const warning = $('boss-warning');
  const heavy = bossHeavy(state);
  warning.hidden = !enemy.boss || !heavy || state.enemyTimer > BLOCK_WARNING || state.enemyTimer <= 0 || state.respawnTimer > 0;
  if (!warning.hidden) {
    warning.classList.toggle('ready', state.enemyTimer <= BLOCK_WINDOW);
    warning.textContent = state.enemyTimer <= BLOCK_WINDOW ? 'BLOQUEIE AGORA! • D' : 'GOLPE PESADO EM BREVE!';
  }
  const defend = $('defend-button');
  defend.classList.toggle('ready', canBlock(state));
  defend.disabled = !canBlock(state);
  setText('defend-label', state.blockTimer > 0 ? 'Bloqueado!' : state.blockCooldown > 0 ? `${Math.ceil(state.blockCooldown)}s` : 'Bloquear');
  $('battlefield').classList.toggle('boss-fight', enemy.boss);
}

function renderInventory() {
  const items = $('items');
  $('auto-equip').checked = state.autoEquip;
  const inventoryKey = `${state.inventory.map(item => `${item.id}:${state.equipped[item.slot] === item.id}`).join(',')}:${state.inventory.length}`;
  if (items.dataset.key === inventoryKey) return;
  items.dataset.key = inventoryKey;
  if (!state.inventory.length) {
    items.innerHTML = `<div class="empty">${icon('bag')}<strong>Nada por aqui... ainda.</strong><small>Derrote inimigos para encontrar itens.</small></div>`;
    return;
  }
  items.innerHTML = `<div class="item-list">${[...state.inventory].reverse().map(item => {
    const details = itemDetails(item);
    const equipped = state.equipped[item.slot] === item.id;
    const current = state.inventory.find(entry => entry.id === state.equipped[item.slot]);
    const difference = current && !equipped ? itemScore(item) - itemScore(current) : 0;
    const stat = item.stat === 'attack' ? 'dano' : item.stat === 'health' ? 'vida' : 'velocidade';
    const effect = EFFECTS[item.effect];
    return `<div class="item" style="--item-color:${details.rarity.color}">${icon(details.icon)}<div><strong>${escapeHtml(item.name)}</strong><small>${details.rarity.name} • +${item.power}${item.stat === 'speed' ? '%' : ''} ${stat}</small>${effect ? `<small class="item-comparison">${effect.description}</small>` : ''}${difference ? `<small class="item-comparison">${difference > 0 ? '+' : ''}${difference} pontos de comparação</small>` : ''}</div><button data-item="${item.id}" ${equipped ? 'disabled' : ''}>${equipped ? 'Equipado' : 'Equipar'}</button></div>`;
  }).join('')}</div>`;
  items.querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
    if (equipItem(state, Number(button.dataset.item))) { save(); render(); }
  }));
}

function renderDashboard() {
  const general = $('general-stats');
  const values = [
    ['Hordas concluídas', state.clearedHordes],
    ['Chefes vencidos', state.bossWins.length],
    ['Horda desbloqueada', state.frontier + 1],
    ['Modo atual', state.mode === 'farm' ? 'Farmar' : 'Avançar']
  ];
  const generalKey = values.map(([, value]) => value).join(':');
  if (general.dataset.key !== generalKey) {
    general.dataset.key = generalKey;
    general.innerHTML = values.map(([label, value]) => `<div><span>${label}</span><strong>${typeof value === 'number' ? number(value) : value}</strong></div>`).join('');
  }
  const modifiers = $('modifiers');
  const items = Object.values(state.equipped).map(id => state.inventory.find(item => item.id === id)).filter(Boolean);
  const entries = [
    ...UPGRADES.filter(upgrade => state.upgrades[upgrade.id] > 0).map(upgrade => [upgrade.name, `Nível ${state.upgrades[upgrade.id]}`]),
    ...items.map(item => [item.name, `+${item.power}${item.stat === 'speed' ? '%' : ''} ${item.stat === 'attack' ? 'dano' : item.stat === 'health' ? 'vida' : 'velocidade'}`]),
    ...items.filter(item => EFFECTS[item.effect]).map(item => [EFFECTS[item.effect].name, EFFECTS[item.effect].description])
  ];
  if (!entries.length) entries.push(['Nenhum modificador ativo', 'Compre melhorias ou equipe itens.']);
  const modifierKey = JSON.stringify(entries);
  if (modifiers.dataset.key !== modifierKey) {
    modifiers.dataset.key = modifierKey;
    modifiers.innerHTML = `<div class="modifier-list">${entries.map(([label, value]) => `<div><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join('')}</div>`;
  }
  const contracts = $('contracts');
  const goals = CONTRACTS.map(contract => [contract.id, contract.name, contract.description, contractProgress(state, contract.id), contract.target, state.claimedContracts.includes(contractKey(state, contract.id)), contract.gold]);
  const contractsKey = JSON.stringify(goals);
  if (contracts.dataset.key !== contractsKey) {
    contracts.dataset.key = contractsKey;
    contracts.innerHTML = `<div class="contract-list">${goals.map(([id, label, description, progress, target, claimed, gold]) => `<div class="contract-row"><div><strong>${label}</strong><small>${description} +${gold} ouro.</small></div>${claimed ? '<span>Resgatado</span>' : progress >= target ? `<button data-contract="${id}">Resgatar</button>` : `<span>${progress} / ${target}</span>`}</div>`).join('')}</div>`;
    contracts.querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
      if (claimContract(state, button.dataset.contract)) { save(); render(); toast('Contrato concluído! Ouro e título recebidos.'); }
    }));
  }
}

function renderLog() {
  const log = $('log');
  const key = state.log.map(entry => `${entry.text}:${entry.time}`).join('|');
  if (log.dataset.key === key) return;
  log.dataset.key = key;
  if (!state.log.length) {
    log.innerHTML = `<div class="empty">${icon('clock')}<strong>Uma nova jornada.</strong><small>As novidades do combate aparecem aqui.</small></div>`;
    return;
  }
  log.innerHTML = `<div class="log-list">${state.log.map(entry => `<div class="log-entry ${['loot', 'level', 'stage', 'upgrade'].includes(entry.type) ? entry.type : ''}"><i></i><span>${escapeHtml(entry.text)}</span></div>`).join('')}</div>`;
}

function render() {
  const enemy = currentEnemy(state);
  const player = stats(state);
  const horde = hordeProgress(state);
  const selected = ENEMIES.findIndex(entry => entry.id === enemy.id);
  setText('player-level', state.level);
  setText('player-title', state.activeTitle || 'Sobrevivente');
  setText('hero-health', `${Math.ceil(state.heroHp)} / ${player.maxHp}`);
  setBar('hero-health-bar', state.heroHp, player.maxHp);
  setText('battle-hero-health', `${Math.ceil(state.heroHp)} / ${player.maxHp}`);
  setBar('battle-hero-bar', state.heroHp, player.maxHp);
  setText('battle-hero-level', `Nível ${state.level} • ${number(state.xp)} / ${number(xpNeeded(state.level))} XP`);
  setText('battle-hero-name', state.activeTitle || 'O Errante');
  setText('xp-text', `${number(state.xp)} / ${number(xpNeeded(state.level))}`);
  setBar('xp-bar', state.xp, xpNeeded(state.level));
  setText('attack-stat', number(attackPower(state, enemy)));
  setText('speed-stat', `${player.speed.toFixed(2)}s`);
  setText('kills-stat', number(state.totalKills));
  setText('cycle', String(state.cycle).padStart(2, '0'));
  setText('gold', number(state.gold));
  setText('inventory-count', state.inventory.length);
  setText('battle-title', ['Floresta dos Goblins', 'Bosque dos Elfos Negros', 'Montanhas dos Orcs'][selected]);
  setText('scene-label', ['FLORESTA SOMBRIA', 'BOSQUE DAS SOMBRAS', 'MONTANHAS SELVAGENS'][selected]);
  setText('horde-number', String(state.stage + 1).padStart(3, '0'));
  setText('enemy-name', enemy.boss ? `${enemy.name} • CHEFE` : enemy.name);
  setText('enemy-description', `Nível ${enemy.level} • ${enemy.boss ? 'Chefe final da horda' : `Inimigo ${horde.current} de ${horde.size}`}`);
  setText('enemy-health', `${Math.ceil(state.enemyHp)} / ${enemy.maxHp}`);
  setBar('enemy-health-bar', state.enemyHp, enemy.maxHp);
  setText('horde-count', `${horde.defeated} / ${horde.size}`);
  setText('route-count', `${String(state.stage + 1).padStart(2, '0')} / 96`);
  setText('combat-label', state.respawnTimer > 0 ? `Recuperando forças... ${Math.ceil(state.respawnTimer)}s` : state.mode === 'farm' ? 'Farmando • ouro e itens • 25% da XP' : enemy.boss ? `Chefe • 3× ouro e XP${state.bossWins.includes(`${state.cycle}:${state.stage}`) ? ' • marco já vencido' : ' • item garantido na primeira vitória'}` : 'O combate é automático');
  $('attack-button').disabled = state.respawnTimer > 0;
  $('enemy-art').dataset.pixel = enemy.icon;
  $('enemy-avatar-art').dataset.pixel = enemy.icon;
  $('enemy-fighter').dataset.enemy = enemy.id;
  $('enemy-avatar').style.borderColor = enemy.color;
  $('enemy-avatar').style.background = `${enemy.color}25`;
  const battlefield = $('battlefield');
  battlefield.dataset.theme = enemy.id;
  const key = `${horde.defeated}:${state.stage}:${state.cycle}`;
  if (lastUiKey !== key) {
    lastUiKey = key;
    $('horde-dots').innerHTML = Array.from({ length: horde.size }, (_, index) => `<span class="${index < horde.defeated ? 'done' : ''}"></span>`).join('');
  }
  renderRoute(enemy);
  renderStrategy(enemy);
  renderScene(enemy);
  renderDashboard();
  renderUpgrades();
  renderInventory();
  renderLog();
}

function animateAttack() {
  const hero = $('hero-fighter');
  const enemy = $('enemy-fighter');
  const damage = $('damage-text');
  [hero, enemy, damage].forEach(element => {
    element.classList.remove('hit', 'hurt', 'show');
    void element.offsetWidth;
  });
  hero.classList.add('hit');
  enemy.classList.add('hurt');
  damage.textContent = `−${number(attackPower(state))}`;
  damage.classList.add('show');
  setSceneState('hero', 'attack');
  setSceneState('enemy', 'hit');
  clearTimeout(sceneTimer);
  sceneTimer = setTimeout(() => { setSceneState('enemy', 'idle'); setSceneState('hero', 'idle'); }, 280);
}

function attackNow() {
  refresh();
  if (manualAttack(state)) {
    render();
    clearTimeout(manualTimer);
    manualTimer = setTimeout(save, 150);
  }
}

function defendNow() {
  refresh();
  if (block(state)) {
    setSceneState('hero', 'block');
    clearTimeout(sceneTimer);
    sceneTimer = setTimeout(() => setSceneState('hero', 'idle'), 350);
    save(); render();
  }
}

function setTab(value) {
  tab = value;
  for (const name of ['items', 'log']) {
    $(`tab-${name}`).classList.toggle('active', name === tab);
    $(`tab-${name}`).setAttribute('aria-selected', name === tab);
    $(name).hidden = name !== tab;
  }
}

$('tab-items').addEventListener('click', () => setTab('items'));
$('tab-log').addEventListener('click', () => setTab('log'));
$('attack-button').addEventListener('click', attackNow);
$('mode-farm').addEventListener('click', () => { if (setMode(state, 'farm')) { save(); render(); } });
$('mode-advance').addEventListener('click', () => { if (setMode(state, 'advance')) { save(); render(); } });
$('defend-button').addEventListener('click', defendNow);
$('auto-block').addEventListener('change', event => { state.autoBlock = event.target.checked; save(); render(); });
$('auto-equip').addEventListener('change', event => { state.autoEquip = event.target.checked; save(); render(); });
$('battlefield').addEventListener('click', event => {
  if (!event.target.closest('button, label, input, a')) attackNow();
});
$('battle-skills').addEventListener('click', () => document.querySelector('.ability-panel').scrollIntoView({ behavior: 'smooth', block: 'start' }));
$('battle-items').addEventListener('click', () => { setTab('items'); document.querySelector('.inventory-panel').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
$('help-button').addEventListener('click', () => $('help-dialog').showModal());
$('help-close').addEventListener('click', () => $('help-dialog').close());
$('help-ok').addEventListener('click', () => $('help-dialog').close());
$('help-dialog').addEventListener('click', event => { if (event.target === $('help-dialog')) $('help-dialog').close(); });
window.addEventListener('keydown', event => {
  const active = document.activeElement;
  const typing = active?.tagName === 'TEXTAREA' || active?.tagName === 'INPUT' && active.type !== 'checkbox';
  if (event.code === 'KeyD' && !typing && !$('help-dialog').open) {
    event.preventDefault();
    defendNow();
  }
  if (event.code === 'Space' && !['BUTTON', 'INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName) && !$('help-dialog').open) {
    event.preventDefault();
    attackNow();
  }
});

function connection() {
  const status = $('connection');
  if (!storageAvailable) return;
  status.classList.toggle('offline', !navigator.onLine);
  status.querySelector('span').textContent = navigator.onLine ? 'Salvamento automático' : 'Offline • progresso salvo';
}

window.addEventListener('online', connection);
window.addEventListener('offline', connection);
window.addEventListener('pagehide', () => { refresh(); save(); });
window.addEventListener('pageshow', () => { refresh(); save(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { refresh(); save(); }
  else { refresh(); save(); }
  $('battlefield').classList.toggle('scene-paused', document.hidden || state.respawnTimer > 0);
});
window.addEventListener('storage', event => {
  if (event.key === SAVE_KEY && event.newValue) {
    try {
      const incoming = restore(JSON.parse(event.newValue));
      if (incoming && incoming.lastUpdate > state.lastUpdate) { state = incoming; render(); }
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
  }
});

setInterval(() => {
  const now = Date.now();
  if (now - lastRender >= 100) { refresh(now); lastRender = now; }
  if (now - lastSaved >= 5000) save();
}, 250);

connection();
refresh();
save();
startPixelScene($('pixel-scene'), $('battlefield'));

if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname))) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(error => {
      console.warn('Não foi possível ativar o modo offline:', error);
      toast('O modo offline não pôde ser ativado. O jogo continua funcionando enquanto esta página estiver aberta.');
    });
  });
}
