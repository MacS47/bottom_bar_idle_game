import { SAVE_KEY, newGame, currentEnemy, buyUpgrade, manualAttack, update, restore, equipItem, setMode, block, claimContract } from './engine.js';
import { createUi, createCardRegistry, escapeHtml, number, time } from './ui.js';
import { DASHBOARD_CARDS } from './cards.js';
import { createBattleView } from './battle-view.js';
import { createSceneController } from './scene-controller.js';
import { startPixelScene } from './pixel-scene.js';

const ui = createUi();
const $ = ui.$;
const battle = createBattleView(ui);
const scene = createSceneController(ui);
const cards = createCardRegistry(DASHBOARD_CARDS, ui, {
  buyUpgrade: button => { if (buyUpgrade(state, button.dataset.upgrade)) { save(); render(); } },
  equipItem: button => { if (equipItem(state, Number(button.dataset.item))) { save(); render(); } },
  claimContract: button => {
    if (claimContract(state, button.dataset.contract)) { save(); render(); toast('Contrato concluído! Ouro e título recebidos.'); }
  }
});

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
let tab = 'items';
let toastTimer;
let manualTimer;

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

function render() {
  const enemy = currentEnemy(state);
  cards.render(state, enemy);
  battle.render(state, enemy);
  scene.render(state, enemy);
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
    scene.block();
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
$('battle-upgrades').addEventListener('click', () => document.querySelector('.upgrade-panel').scrollIntoView({ behavior: 'smooth', block: 'start' }));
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
