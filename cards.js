import { ENEMIES, UPGRADES, EFFECTS, CONTRACTS, BOSS_LEVELS, stats, xpNeeded, attackPower, itemScore, upgradeCost, itemDetails, contractProgress, contractKey, goldPerMinute } from './engine.js';
import { escapeHtml, icon, number } from './ui.js';
import { pixelIcon } from './pixel-art.js';

const statName = (stat) => stat === 'attack' ? 'dano' : stat === 'health' ? 'vida' : 'velocidade';
const itemStat = (item) => `+${number(item.power)}${item.stat === 'speed' ? '%' : ''} ${statName(item.stat)}`;
const logText = (text) => text
  .replace(/^(Você alcançou o nível )(\d+)(!)$/, (_, prefix, value, suffix) => `${prefix}${number(Number(value))}${suffix}`)
  .replace(/^(Ciclo )(\d+)(:)/, (_, prefix, value, suffix) => `${prefix}${number(Number(value))}${suffix}`)
  .replace(/^(Contrato concluído: .*? \+)(\d+)( ouro)/, (_, prefix, value, suffix) => `${prefix}${number(Number(value))}${suffix}`);

function heroCard(state, enemy, ui) {
  const player = stats(state);
  ui.text('player-level', number(state.level));
  ui.text('player-title', state.activeTitle || 'Sobrevivente');
  ui.text('hero-health', `${number(Math.ceil(state.heroHp))} / ${number(player.maxHp)}`);
  ui.bar('hero-health-bar', state.heroHp, player.maxHp);
  ui.text('xp-text', `${number(state.xp)} / ${number(xpNeeded(state.level))}`);
  ui.bar('xp-bar', state.xp, xpNeeded(state.level));
  ui.text('attack-stat', number(attackPower(state, enemy)));
  ui.text('speed-stat', `${player.speed.toFixed(2)}s`);
  ui.text('kills-stat', number(state.totalKills));
}

function upgradesCard(specialized) {
  const upgrades = UPGRADES.filter(upgrade => (['attack', 'speed', 'health'].includes(upgrade.id)) !== specialized);
  return (state, enemy, ui) => {
    const target = ui.$(specialized ? 'special-upgrades' : 'upgrades');
    if (!target.children.length) {
      target.innerHTML = upgrades.map(upgrade => `<div class="upgrade"><span class="upgrade-icon">${icon(upgrade.icon)}</span><div class="upgrade-info"><strong>${upgrade.name}</strong><small>${upgrade.description}</small></div><button class="upgrade-buy" data-upgrade="${upgrade.id}" aria-label="Comprar ${upgrade.name}"></button></div>`).join('');
    }
    for (const button of target.querySelectorAll('button')) {
      const id = button.dataset.upgrade;
      const cost = upgradeCost(state, id);
      const maxed = !Number.isFinite(cost) || id === 'speed' && stats(state).speed <= 0.45;
      const markup = maxed ? 'MÁX' : `${icon('coin')} ${number(cost)}`;
      if (button.innerHTML !== markup) button.innerHTML = markup;
      button.disabled = maxed || state.gold < cost;
      button.title = maxed ? 'Nível máximo atingido' : `Nível ${number(state.upgrades[id])} • Custo: ${number(cost)} ouro • ${upgrades.find(upgrade => upgrade.id === id).description}`;
    }
  };
}

function routeCard(state, enemy, ui) {
  const selected = ENEMIES.findIndex(entry => entry.id === enemy.id);
  const route = ui.$('enemy-route');
  if (!route.children.length) {
    route.innerHTML = ENEMIES.map(entry => `<article class="enemy-card" data-enemy="${entry.id}">${pixelIcon(entry.icon, 'pixel-tile route-art')}<div><strong>${entry.name}</strong><small>${entry.title}</small></div></article>`).join('');
  }
  route.querySelectorAll('.enemy-card').forEach((card, index) => {
    card.classList.toggle('active', index === selected);
    card.classList.toggle('locked', index > selected);
    card.setAttribute('aria-label', `${ENEMIES[index].name}: ${index < selected ? 'concluído' : index === selected ? `nível ${enemy.level} de 32` : 'bloqueado'}`);
    card.title = card.getAttribute('aria-label');
  });
  const track = ui.$('level-track');
  if (!track.children.length) track.innerHTML = Array.from({ length: 32 }, (_, index) => `<span title="Nível ${index + 1}" aria-label="Nível ${index + 1}"></span>`).join('');
  [...track.children].forEach((level, index) => {
    level.classList.toggle('done', index < enemy.level - 1);
    level.classList.toggle('active', index === enemy.level - 1);
    level.classList.toggle('boss', BOSS_LEVELS.includes(index + 1));
    level.title = `Nível ${index + 1}${BOSS_LEVELS.includes(index + 1) ? ' • Chefe' : ''}`;
    level.setAttribute('aria-label', level.title);
  });
  track.setAttribute('aria-label', `Nível ${enemy.level} de 32 do ${enemy.name}`);
  ui.text('route-count', `${String(state.stage + 1).padStart(2, '0')} / 96`);
}

function generalCard(state, enemy, ui) {
  const values = [
    ['Hordas concluídas', state.clearedHordes],
    ['Chefes vencidos', state.bossWins.length],
    ['Horda desbloqueada', state.frontier + 1],
    ['Modo atual', state.mode === 'farm' ? 'Farmar' : 'Avançar'],
    ['Ouro por minuto', Math.floor(goldPerMinute(state.goldEarned, state.playTime))]
  ];
  ui.html('general-stats', values.map(([, value]) => value).join(':'), values.map(([label, value]) => `<div><span>${label}</span><strong>${typeof value === 'number' ? number(value) : value}</strong></div>`).join(''));
}

function modifiersCard(state, enemy, ui) {
  const items = Object.values(state.equipped).map(id => state.inventory.find(item => item.id === id)).filter(Boolean);
  const entries = [
    ...UPGRADES.filter(upgrade => state.upgrades[upgrade.id] > 0).map(upgrade => [upgrade.name, `Nível ${number(state.upgrades[upgrade.id])}`]),
    ...items.map(item => [item.name, itemStat(item)]),
    ...items.filter(item => EFFECTS[item.effect]).map(item => [EFFECTS[item.effect].name, EFFECTS[item.effect].description])
  ];
  if (!entries.length) entries.push(['Nenhum modificador ativo', 'Compre melhorias ou equipe itens.']);
  ui.html('modifiers', JSON.stringify(entries), `<div class="modifier-list">${entries.map(([label, value]) => `<div><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join('')}</div>`);
}

function treasuryCard(state, enemy, ui) {
  ui.text('gold', number(state.gold));
}

function inventoryCard(state, enemy, ui) {
  ui.$('auto-equip').checked = state.autoEquip;
  ui.text('inventory-count', number(state.inventory.length));
  const entries = [...state.inventory].reverse().map(item => {
    const details = itemDetails(item);
    const equipped = state.equipped[item.slot] === item.id;
    const current = state.inventory.find(entry => entry.id === state.equipped[item.slot]);
    const difference = current && !equipped ? itemScore(item) - itemScore(current) : 0;
    const effect = EFFECTS[item.effect];
    return {
      id: String(item.id), key: JSON.stringify([item, equipped, difference]),
      markup: `<div class="item" style="--item-color:${details.rarity.color}">${icon(details.icon)}<div><strong>${escapeHtml(item.name)}</strong><small>${details.rarity.name} • ${itemStat(item)}</small>${effect ? `<small class="item-comparison">${effect.description}</small>` : ''}${difference ? `<small class="item-comparison">${difference > 0 ? '+' : ''}${number(difference)} pontos de comparação</small>` : ''}</div><button data-item="${item.id}" ${equipped ? 'disabled' : ''}>${equipped ? 'Equipado' : 'Equipar'}</button></div>`
    };
  });
  ui.list('items', 'item-list', entries, `<div class="empty">${icon('bag')}<strong>Nada por aqui... ainda.</strong><small>Derrote inimigos para encontrar itens.</small></div>`);
}

function contractsCard(state, enemy, ui) {
  const goals = CONTRACTS.map(contract => [contract.id, contract.name, contract.description, contractProgress(state, contract.id), contract.target, state.claimedContracts.includes(contractKey(state, contract.id)), contract.gold]);
  ui.list('contracts', 'contract-list', goals.map(([id, label, description, progress, target, claimed, gold]) => ({
    id, key: JSON.stringify([progress, claimed, state.cycle]),
    markup: `<div class="contract-row"><div><strong>${label}</strong><small>${description} +${number(gold)} ouro.</small></div>${claimed ? '<span>Resgatado</span>' : progress >= target ? `<button data-contract="${id}">Resgatar</button>` : `<span>${number(progress)} / ${number(target)}</span>`}</div>`
  })), '');
}

function logCard(state, enemy, ui) {
  const key = JSON.stringify(state.log.map(entry => [entry.text, entry.time, entry.type]));
  if (!state.log.length) {
    ui.html('log', key, `<div class="empty">${icon('clock')}<strong>Uma nova jornada.</strong><small>As novidades do combate aparecem aqui.</small></div>`);
    return;
  }
  ui.html('log', key, `<div class="log-list">${state.log.map(entry => `<div class="log-entry ${['loot', 'level', 'stage', 'upgrade'].includes(entry.type) ? entry.type : ''}"><i></i><span>${escapeHtml(logText(entry.text))}</span></div>`).join('')}</div>`);
}

function cycleCard(state, enemy, ui) {
  ui.text('cycle', state.cycle < 100 ? String(state.cycle).padStart(2, '0') : number(state.cycle));
}

export const DASHBOARD_CARDS = [
  { id: 'player-level', render: heroCard },
  { id: 'upgrades', render: upgradesCard(false), action: { selector: '[data-upgrade]', name: 'buyUpgrade' } },
  { id: 'special-upgrades', render: upgradesCard(true), action: { selector: '[data-upgrade]', name: 'buyUpgrade' } },
  { id: 'enemy-route', render: routeCard },
  { id: 'general-stats', render: generalCard },
  { id: 'modifiers', render: modifiersCard },
  { id: 'gold', render: treasuryCard },
  { id: 'items', render: inventoryCard, action: { selector: '[data-item]', name: 'equipItem' } },
  { id: 'contracts', render: contractsCard, action: { selector: '[data-contract]', name: 'claimContract' } },
  { id: 'log', render: logCard },
  { id: 'cycle', render: cycleCard }
];
