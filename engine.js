export const ENEMIES = [
  { id: 'goblin', name: 'Goblin', title: 'O saqueador da floresta', color: '#b8ee78', hp: 28, damage: 3, gold: 4, xp: 8, speed: 2.6, icon: 'goblin', hpMultiplier: 0.85, damageMultiplier: 0.85, goldMultiplier: 1 },
  { id: 'elf', name: 'Elfo negro', title: 'A sombra da floresta', color: '#b59bff', hp: 38, damage: 5, gold: 6, xp: 13, speed: 2.15, icon: 'elf', hpMultiplier: 1, damageMultiplier: 1, goldMultiplier: 1.2 },
  { id: 'orc', name: 'Orc', title: 'O martelo das montanhas', color: '#ffad7b', hp: 44, damage: 7, gold: 7, xp: 19, speed: 3.1, icon: 'orc', hpMultiplier: 1.25, damageMultiplier: 1.2, goldMultiplier: 1.5 }
];

export const BALANCE = {
  levelsPerCycle: 96, cycleMultiplier: { hp: 6, damage: 2.5, gold: 3, xp: 2 },
  bossMultiplier: { hp: 3, damage: 1.5, gold: 3, xp: 3 },
  player: { damage: 6, hp: 65, levelDamage: 1.06, levelHp: 1.045, upgradeDamage: 4, upgradeHp: 15 },
  minimumHits: { normal: 2, boss: 6 }, manual: { interval: 0.3, duration: 3, bonus: 0.25, max: 4 }
};
const INITIAL_ENEMY_HP = Math.round(ENEMIES[0].hp * ENEMIES[0].hpMultiplier);

export const UPGRADES = [
  { id: 'attack', name: 'Lâmina afiada', description: '+4 de dano base por golpe', base: 15, growth: 1.62, icon: 'sword' },
  { id: 'speed', name: 'Mãos rápidas', description: '−6% no intervalo de ataque', base: 25, growth: 1.65, icon: 'speed' },
  { id: 'health', name: 'Pele de ferro', description: '+15 de vida base', base: 20, growth: 1.55, icon: 'heart' },
  { id: 'goblinHunter', name: 'Caçador de goblins', description: '+10% de dano contra goblins', base: 35, growth: 1.7, icon: 'sword' },
  { id: 'elfHunter', name: 'Caçador de elfos', description: '+10% de dano contra elfos', base: 45, growth: 1.7, icon: 'sword' },
  { id: 'orcHunter', name: 'Caçador de orcs', description: '+10% de dano contra orcs', base: 55, growth: 1.7, icon: 'sword' },
  { id: 'resistance', name: 'Escudo de batalha', description: '−8% no dano de golpes pesados', base: 40, growth: 1.65, icon: 'shield', cap: 8 },
  { id: 'recovery', name: 'Segundo fôlego', description: '+5% de vida entre hordas', base: 35, growth: 1.6, icon: 'heart', cap: 10 }
];

export const EFFECTS = {
  farmGold: { name: 'Saques de ouro', description: '+15% de ouro em Farmar', slot: 'charm' },
  elfGuard: { name: 'Guarda sombria', description: '−15% no dano de elfos', slot: 'armor' },
  blockDamage: { name: 'Contra-ataque', description: '+25% de dano por 3s após bloquear', slot: 'weapon' }
};

export const CONTRACTS = [
  { id: 'firstBoss', name: 'Primeiro chefe', description: 'Vença seu primeiro chefe.', target: 1, gold: 100, title: 'Caçador de chefes' },
  { id: 'cycleBosses', name: 'Chefes do ciclo', description: 'Vença três chefes no ciclo atual.', target: 3, gold: 250, title: 'Quebra-hordas' },
  { id: 'orcs', name: 'Caçada aos orcs', description: 'Derrote 10 orcs no total.', target: 10, gold: 150, title: 'Aço contra orcs' }
];

const RARITIES = [
  { id: 'common', name: 'Comum', chance: 0.62, power: 1, color: '#a8b4a8' },
  { id: 'uncommon', name: 'Incomum', chance: 0.25, power: 1.5, color: '#aee575' },
  { id: 'rare', name: 'Raro', chance: 0.10, power: 2.2, color: '#83bcff' },
  { id: 'epic', name: 'Épico', chance: 0.03, power: 3.3, color: '#c29bff' }
];

const SLOTS = {
  weapon: { name: 'Arma', icon: 'sword', prefixes: ['Adaga', 'Lâmina', 'Machado'] },
  armor: { name: 'Armadura', icon: 'shield', prefixes: ['Cota', 'Manto', 'Peitoral'] },
  charm: { name: 'Amuleto', icon: 'spark', prefixes: ['Talismã', 'Amuleto', 'Troféu'] }
};

export const SAVE_KEY = 'horde-hero-save-v1';
export const MAX_INVENTORY = 60;
const MAX_LOG = 35;
const hordeSize = 5;
export const BOSS_LEVELS = [8, 16, 24, 32];
export const BLOCK_COOLDOWN = 15;
export const BLOCK_WINDOW = 1;
export const BLOCK_WARNING = 2;
const BOSS_INTERVAL = 4;

export function isBossLevel(level) {
  return BOSS_LEVELS.includes(level);
}

export function newGame(now = Date.now()) {
  return {
    version: 1, gold: 0, level: 1, xp: 0, totalKills: 0, clearedHordes: 0, stage: 0, cycle: 1,
    enemyIndex: 0, enemyHp: INITIAL_ENEMY_HP, heroHp: 65, heroTimer: 0, enemyTimer: 2.6, respawnTimer: 0,
    deaths: 0, upgrades: Object.fromEntries(UPGRADES.map(upgrade => [upgrade.id, 0])), inventory: [], equipped: {},
    log: [], lastUpdate: now, lastManual: 0, lootId: 0, offline: null, mode: 'advance', frontier: 0,
    bossWins: [], bossAttack: 0, blockCooldown: 0, blockTimer: 0, autoBlock: false, lastRetreat: '',
    afterBlock: 0, killsByEnemy: { goblin: 0, elf: 0, orc: 0 }, claimedContracts: [], activeTitle: '', autoEquip: true,
    manualBoost: 0, manualBoostTimer: 0, goldEarned: 0, playTime: 0, balanceVersion: 2, encounterKey: '1:0:0', encounterMaxHp: INITIAL_ENEMY_HP
  };
}

export function globalLevel(cycle, stage) {
  return (cycle - 1) * BALANCE.levelsPerCycle + stage + 1;
}

export function scalingFactor(attribute, level) {
  return BALANCE.cycleMultiplier[attribute] ** ((level - 1) / BALANCE.levelsPerCycle);
}

function encounterKey(state) {
  return `${state.cycle}:${state.stage}:${state.enemyIndex}`;
}

function trackEncounter(state) {
  const key = encounterKey(state);
  if (state.encounterKey !== key) {
    state.encounterKey = key;
    state.encounterMaxHp = 0;
  }
  state.encounterMaxHp = Math.max(state.encounterMaxHp, currentEnemy(state).maxHp);
}

export function currentEnemy(state, overrideStage = state.stage) {
  const enemy = ENEMIES[Math.floor(overrideStage / 32) % ENEMIES.length];
  const level = overrideStage % 32 + 1;
  const global = globalLevel(state.cycle, overrideStage);
  const boss = (overrideStage !== state.stage || state.enemyIndex === hordeSize - 1) && isBossLevel(level);
  const hp = Math.round(enemy.hp * enemy.hpMultiplier * scalingFactor('hp', global));
  const damage = Math.max(1, Math.round(enemy.damage * enemy.damageMultiplier * scalingFactor('damage', global)));
  const gold = Math.round(enemy.gold * enemy.goldMultiplier * scalingFactor('gold', global));
  const xp = Math.round(enemy.xp * scalingFactor('xp', global));
  const base = { ...enemy, level, boss, globalLevel: global };
  const minimum = attackPower(state, base, false) * BALANCE.minimumHits[boss ? 'boss' : 'normal'];
  const encounter = overrideStage === state.stage && state.encounterKey === encounterKey(state) ? state.encounterMaxHp : 0;
  return {
    ...base, maxHp: Math.max(hp * (boss ? BALANCE.bossMultiplier.hp : 1), minimum, encounter || 0),
    damage: boss ? Math.max(1, Math.round(damage * BALANCE.bossMultiplier.damage)) : damage,
    gold: gold * (boss ? BALANCE.bossMultiplier.gold : 1), xp: xp * (boss ? BALANCE.bossMultiplier.xp : 1), milestone: isBossLevel(level),
    speed: boss ? BOSS_INTERVAL : enemy.speed, stage: overrideStage
  };
}

export function bossHeavy(state) {
  return currentEnemy(state).boss && state.bossAttack % 3 === 2;
}

export function canBlock(state) {
  return bossHeavy(state) && state.enemyTimer > 0.0000001 && state.enemyTimer <= BLOCK_WINDOW && state.blockCooldown <= 0.0000001 && state.blockTimer <= 0.0000001 && state.respawnTimer <= 0;
}

export function block(state) {
  if (!canBlock(state)) return false;
  state.blockTimer = BLOCK_WINDOW;
  state.blockCooldown = BLOCK_COOLDOWN;
  state.afterBlock = 3;
  return true;
}

export function setMode(state, mode) {
  if (!['farm', 'advance'].includes(mode) || state.mode === mode) return false;
  state.mode = mode;
  state.lastRetreat = '';
  if (mode === 'farm') {
    if (isBossLevel(currentEnemy(state).level)) {
      state.stage = Math.max(0, state.stage - 1);
      resetHorde(state);
    }
  } else if (state.stage < state.frontier) {
    state.stage = state.frontier;
    resetHorde(state);
  }
  addLog(state, mode === 'farm' ? 'Modo Farmar: ouro e itens; experiência reduzida.' : 'Modo Avançar: enfrente a próxima horda.', 'stage');
  return true;
}

export function riskAssessment(state, stage = state.stage) {
  const enemy = currentEnemy({ ...state, enemyIndex: hordeSize - 1 }, stage);
  const player = stats(state);
  const metrics = combatMetrics(state, enemy, false);
  const hits = Math.max(0, Math.ceil((metrics.hitsToKill - 1) * player.speed / enemy.speed));
  const heavy = enemy.boss ? Math.floor((hits + 2) / 3) : 0;
  const incoming = (hits - heavy) * enemyDamage(state, enemy, false) + heavy * enemyDamage(state, enemy, true);
  const ratio = incoming / Math.max(1, state.heroHp);
  return { label: ratio < 0.3 ? 'Baixo' : ratio < 0.7 ? 'Médio' : 'Alto', enemy, hits, incoming, ratio, dps: metrics.dps, ...metrics };
}

function resetHorde(state) {
  state.enemyIndex = 0;
  state.deaths = 0;
  state.bossAttack = 0;
  state.blockTimer = 0;
  state.enemyHp = currentEnemy(state).maxHp;
  trackEncounter(state);
  state.enemyTimer = currentEnemy(state).speed;
  state.heroTimer = 0;
  state.respawnTimer = 0;
}

export function xpNeeded(level) {
  return Math.round(24 + (level - 1) * 15 + (level - 1) ** 1.35 * 3);
}

export function stats(state) {
  const gear = Object.values(state.equipped).map(id => state.inventory.find(item => item.id === id)).filter(Boolean);
  const bonus = (stat) => gear.reduce((sum, item) => sum + (item.stat === stat ? item.power : 0), 0);
  const speed = Math.max(0.45, 1.45 * 0.94 ** state.upgrades.speed / (1 + bonus('speed') / 100));
  const { damage, hp, levelDamage, levelHp, upgradeDamage, upgradeHp } = BALANCE.player;
  return {
    attack: Math.ceil(damage * levelDamage ** (state.level - 1) * (1 + state.upgrades.attack * upgradeDamage / damage) * (1 + bonus('attack') / damage)),
    maxHp: Math.ceil(hp * levelHp ** (state.level - 1) * (1 + state.upgrades.health * upgradeHp / hp) * (1 + bonus('health') / hp)),
    speed, haste: Math.round((1.45 / speed - 1) * 100)
  };
}

function equippedItems(state) {
  return Object.values(state.equipped).map(id => state.inventory.find(item => item.id === id)).filter(Boolean);
}

export function hasEffect(state, effect) {
  return equippedItems(state).some(item => item.effect === effect);
}

export function attackPower(state, enemy = currentEnemy(state), includeTransient = true) {
  const specialization = enemy.id === 'goblin' ? 'goblinHunter' : enemy.id === 'elf' ? 'elfHunter' : 'orcHunter';
  const factor = 1 + (state.upgrades[specialization] || 0) * 0.1
    + (includeTransient && state.afterBlock > 0 && hasEffect(state, 'blockDamage') ? 0.25 : 0);
  const damage = Math.max(1, Math.round(stats(state).attack * factor));
  return includeTransient && state.manualBoostTimer > 0 ? damage * (1 + state.manualBoost * BALANCE.manual.bonus) : damage;
}

export function combatMetrics(state, enemy = currentEnemy(state), includeTransient = true) {
  const player = stats(state);
  const damage = attackPower(state, enemy, includeTransient);
  const hitsToKill = Math.ceil(enemy.maxHp / damage);
  const hitsToDefeatPlayer = Math.ceil(state.heroHp / enemyDamage(state, enemy));
  return {
    dps: damage / player.speed, hitsToKill, timeToKill: hitsToKill * player.speed,
    hitsToDefeatPlayer, survivalTime: hitsToDefeatPlayer * enemy.speed
  };
}

export function goldPerMinute(totalGoldEarned, elapsedSeconds) {
  return elapsedSeconds > 0 ? totalGoldEarned * 60 / elapsedSeconds : 0;
}

export function enemyDamage(state, enemy = currentEnemy(state), heavy = false) {
  const resistance = 1 - Math.min(0.64, (state.upgrades.resistance || 0) * 0.08);
  const guard = enemy.id === 'elf' && hasEffect(state, 'elfGuard') ? 0.85 : 1;
  return Math.max(1, Math.round(enemy.damage * (heavy ? 2 : 1) * (heavy ? resistance : 1) * guard));
}

export function itemScore(item) {
  return item.power + (EFFECTS[item.effect] ? 8 : 0);
}

export function contractProgress(state, id) {
  if (id === 'firstBoss') return Math.min(1, state.bossWins.length);
  if (id === 'cycleBosses') return Math.min(3, state.bossWins.filter(key => key.startsWith(`${state.cycle}:`)).length);
  if (id === 'orcs') return Math.min(10, state.killsByEnemy.orc || 0);
  return 0;
}

export function contractKey(state, id) {
  return id === 'cycleBosses' ? `${id}:${state.cycle}` : id;
}

export function claimContract(state, id) {
  const contract = CONTRACTS.find(entry => entry.id === id);
  if (!contract || state.claimedContracts.includes(contractKey(state, id)) || contractProgress(state, id) < contract.target) return false;
  state.claimedContracts.push(contractKey(state, id));
  state.gold += contract.gold;
  state.goldEarned += contract.gold;
  state.activeTitle = contract.title;
  addLog(state, `Contrato concluído: ${contract.name}. +${contract.gold} ouro e título ${contract.title}!`, 'level');
  return true;
}

export function upgradeCost(state, id) {
  const upgrade = UPGRADES.find(item => item.id === id);
  if (upgrade?.cap !== undefined && state.upgrades[id] >= upgrade.cap) return Infinity;
  return upgrade ? Math.ceil(upgrade.base * upgrade.growth ** state.upgrades[id]) : Infinity;
}

export function upgradeAvailable(state, id) {
  const cost = upgradeCost(state, id);
  return Number.isFinite(cost) && state.gold >= cost && (id !== 'speed' || stats(state).speed > 0.45);
}

export function availableUpgrades(state, specialized) {
  return UPGRADES.filter(upgrade => (['attack', 'speed', 'health'].includes(upgrade.id)) !== specialized && upgradeAvailable(state, upgrade.id)).length;
}

export function buyUpgrade(state, id) {
  const cost = upgradeCost(state, id);
  if (!upgradeAvailable(state, id)) return false;
  const oldMax = stats(state).maxHp;
  const oldEnemyMax = currentEnemy(state).maxHp;
  trackEncounter(state);
  state.gold -= cost;
  state.upgrades[id]++;
  if (id === 'health') state.heroHp = Math.min(stats(state).maxHp, state.heroHp + stats(state).maxHp - oldMax);
  if (id === 'attack' || id.endsWith('Hunter')) state.enemyHp = Math.min(currentEnemy(state).maxHp, state.enemyHp + Math.max(0, currentEnemy(state).maxHp - oldEnemyMax));
  trackEncounter(state);
  addLog(state, `Melhoria comprada: ${UPGRADES.find(item => item.id === id).name}.`, 'upgrade');
  return true;
}

function addLog(state, text, type = 'info') {
  state.log.unshift({ text, type, time: state.lastUpdate });
  if (state.log.length > MAX_LOG) state.log.length = MAX_LOG;
}

function rarity(random) {
  let roll = random();
  for (const entry of RARITIES) {
    roll -= entry.chance;
    if (roll < 0) return entry;
  }
  return RARITIES[0];
}

export function itemDetails(item) {
  return { ...SLOTS[item.slot], rarity: RARITIES.find(entry => entry.id === item.rarity) };
}

function dropItem(state, enemy, random, reward, minimumRare = false) {
  const slot = state.totalKills === 3 ? 'weapon' : ['weapon', 'armor', 'charm'][Math.min(2, Math.floor(random() * 3))];
  let quality = rarity(random);
  if (minimumRare && RARITIES.indexOf(quality) < 2) quality = RARITIES[2];
  const stat = slot === 'weapon' ? 'attack' : slot === 'armor' ? 'health' : 'speed';
  const power = stat === 'attack' ? Math.max(1, Math.round((2 + enemy.level * 0.28 + (state.cycle - 1)) * quality.power))
    : stat === 'health' ? Math.round((7 + enemy.level * 0.7 + (state.cycle - 1) * 3) * quality.power)
      : Math.round((2 + enemy.level * 0.12 + (state.cycle - 1)) * quality.power);
  const item = {
    id: ++state.lootId, slot, stat, power, rarity: quality.id,
    name: `${SLOTS[slot].prefixes[ENEMIES.findIndex(entry => entry.id === enemy.id)]} ${['do saqueador', 'das sombras', 'de guerra'][ENEMIES.findIndex(entry => entry.id === enemy.id)]}`,
    level: enemy.level
  };
  if (RARITIES.indexOf(quality) >= 1) item.effect = slot === 'weapon' ? 'blockDamage' : slot === 'armor' ? 'elfGuard' : 'farmGold';
  if (state.inventory.length >= MAX_INVENTORY) {
    const removable = state.inventory.filter(entry => state.equipped[entry.slot] !== entry.id)
      .sort((a, b) => (RARITIES.findIndex(entry => entry.id === a.rarity) - RARITIES.findIndex(entry => entry.id === b.rarity)) || a.power - b.power)[0];
    if (removable) state.inventory = state.inventory.filter(entry => entry.id !== removable.id);
    else return;
  }
  state.inventory.push(item);
  if (reward) reward.items++;
  addLog(state, `Você encontrou ${item.name} (${quality.name})!`, 'loot');
  const equipped = state.inventory.find(entry => entry.id === state.equipped[slot]);
  if (state.autoEquip && (!equipped || itemScore(item) > itemScore(equipped))) equipItem(state, item.id, false);
}

export function equipItem(state, id, notify = true) {
  const item = state.inventory.find(entry => entry.id === id);
  if (!item) return false;
  const oldMax = stats(state).maxHp;
  const oldEnemyMax = currentEnemy(state).maxHp;
  trackEncounter(state);
  state.equipped[item.slot] = item.id;
  if (item.slot === 'armor') state.heroHp = Math.min(stats(state).maxHp, state.heroHp + Math.max(0, stats(state).maxHp - oldMax));
  if (item.slot === 'weapon') state.enemyHp = Math.min(currentEnemy(state).maxHp, state.enemyHp + Math.max(0, currentEnemy(state).maxHp - oldEnemyMax));
  trackEncounter(state);
  if (notify) addLog(state, `${item.name} equipado.`, 'loot');
  return true;
}

function award(state, enemy, random, reward) {
  const xp = state.mode === 'farm' ? Math.max(1, Math.floor(enemy.xp * 0.25)) : enemy.xp;
  const gold = enemy.gold + (state.mode === 'farm' && hasEffect(state, 'farmGold') ? Math.ceil(enemy.gold * 0.15) : 0);
  state.gold += gold;
  state.goldEarned += gold;
  state.xp += xp;
  state.totalKills++;
  state.killsByEnemy[enemy.id] = (state.killsByEnemy[enemy.id] || 0) + 1;
  if (reward) { reward.gold += gold; reward.kills++; reward.xp += xp; }
  while (state.xp >= xpNeeded(state.level)) {
    state.xp -= xpNeeded(state.level);
    state.level++;
    state.heroHp = Math.min(stats(state).maxHp, state.heroHp + Math.ceil(stats(state).maxHp * 0.15));
    if (reward) reward.levels++;
    addLog(state, `Você alcançou o nível ${state.level}!`, 'level');
  }
  const bossKey = `${state.cycle}:${state.stage}`;
  const firstBoss = enemy.boss && !state.bossWins.includes(bossKey);
  if (firstBoss) {
    state.bossWins.push(bossKey);
    if (reward) reward.bosses++;
    addLog(state, `Chefe vencido: ${enemy.name} nível ${enemy.level}!`, 'stage');
  }
  if (state.totalKills === 3 || random() < 0.13 || firstBoss) dropItem(state, enemy, random, reward, firstBoss);
}

function nextHorde(state, reward) {
  state.clearedHordes++;
  if (reward) reward.hordes++;
  state.deaths = 0;
  state.enemyIndex = 0;
  state.bossAttack = 0;
  state.blockTimer = 0;
  if (state.mode === 'advance') {
    state.stage++;
    if (state.stage === 96) {
      state.stage = 0;
      state.cycle++;
      state.frontier = 0;
      addLog(state, `Ciclo ${state.cycle}: as hordas estão mais fortes!`, 'stage');
    }
    state.frontier = Math.max(state.frontier, state.stage);
  }
  const enemy = currentEnemy(state);
  state.enemyHp = enemy.maxHp;
  trackEncounter(state);
  state.heroHp = Math.min(stats(state).maxHp, state.heroHp + Math.ceil(stats(state).maxHp * Math.min(0.75, 0.25 + (state.upgrades.recovery || 0) * 0.05)));
  state.enemyTimer = enemy.speed;
  if (state.mode === 'advance' && state.stage % 32 === 0 && state.stage !== 0) addLog(state, `Novo inimigo: ${enemy.name}!`, 'stage');
  else if (state.mode === 'advance' && isBossLevel(enemy.level)) addLog(state, `Chefe à frente: ${enemy.name} nível ${enemy.level}.`, 'stage');
}

export function attack(state, random = Math.random, reward = null) {
  if (state.respawnTimer > 0 || state.enemyHp <= 0) return false;
  const enemy = currentEnemy(state);
  state.enemyHp = Math.max(0, state.enemyHp - attackPower(state, enemy));
  if (state.enemyHp === 0) {
    award(state, enemy, random, reward);
    state.enemyIndex++;
    if (state.enemyIndex >= hordeSize) nextHorde(state, reward);
    else {
      const next = currentEnemy(state);
      state.enemyHp = next.maxHp;
      trackEncounter(state);
      state.enemyTimer = next.speed;
      state.bossAttack = next.boss ? 2 : 0;
      state.blockTimer = 0;
    }
  }
  return true;
}

export function manualAttack(state, now = Date.now(), random = Math.random) {
  if (now - state.lastManual < BALANCE.manual.interval * 1000 || state.respawnTimer > 0) return false;
  state.lastManual = now;
  state.manualBoost = Math.min(BALANCE.manual.max, state.manualBoost + 1);
  state.manualBoostTimer = BALANCE.manual.duration;
  attack(state, random);
  return true;
}

export function offlineSummary() {
  return { seconds: 0, gold: 0, kills: 0, hordes: 0, xp: 0, levels: 0, items: 0, bosses: 0, retreats: 0 };
}

export function advance(state, seconds, random = Math.random, reward = null) {
  if (!Number.isFinite(seconds) || seconds <= 0) return;
  state.playTime += seconds;
  let remaining = seconds;
  while (remaining > 0.0000001) {
    if (state.respawnTimer > 0) {
      const step = Math.min(remaining, state.respawnTimer);
      remaining -= step;
      state.respawnTimer = Math.max(0, state.respawnTimer - step);
      state.blockCooldown = Math.max(0, state.blockCooldown - step);
      state.afterBlock = Math.max(0, state.afterBlock - step);
      state.manualBoostTimer = Math.max(0, state.manualBoostTimer - step);
      if (state.manualBoostTimer <= 0.0000001) state.manualBoost = 0;
      if (state.respawnTimer <= 0.0000001) {
        state.respawnTimer = 0;
        state.heroHp = Math.max(state.heroHp, stats(state).maxHp);
        state.enemyHp = currentEnemy(state).maxHp;
        trackEncounter(state);
        state.enemyTimer = currentEnemy(state).speed;
        state.heroTimer = 0;
        state.bossAttack = 0;
        state.blockTimer = 0;
      }
      continue;
    }
    const timers = [remaining, state.heroTimer, state.enemyTimer];
    if (state.blockTimer > 0) timers.push(state.blockTimer);
    if (state.blockCooldown > 0) timers.push(state.blockCooldown);
    if (state.afterBlock > 0) timers.push(state.afterBlock);
    if (state.manualBoostTimer > 0) timers.push(state.manualBoostTimer);
    if (bossHeavy(state) && state.enemyTimer > BLOCK_WINDOW) timers.push(state.enemyTimer - BLOCK_WINDOW);
    const step = Math.min(...timers);
    remaining -= step;
    state.heroTimer = Math.max(0, state.heroTimer - step);
    state.enemyTimer = Math.max(0, state.enemyTimer - step);
    state.blockCooldown = Math.max(0, state.blockCooldown - step);
    state.afterBlock = Math.max(0, state.afterBlock - step);
    state.manualBoostTimer = Math.max(0, state.manualBoostTimer - step);
    if (state.manualBoostTimer <= 0.0000001) state.manualBoost = 0;
    const guarded = state.blockTimer > 0.0000001;
    state.blockTimer = Math.max(0, state.blockTimer - step);
    if (bossHeavy(state) && state.autoBlock && state.enemyTimer <= BLOCK_WINDOW + 0.0000001 && state.enemyTimer > 0.0000001) block(state);
    if (state.heroTimer <= 0.0000001) {
      state.heroTimer = 0;
      attack(state, random, reward);
      state.heroTimer = stats(state).speed;
    }
    if (state.enemyTimer <= 0.0000001) {
      state.enemyTimer = 0;
      const enemy = currentEnemy(state);
      const heavy = bossHeavy(state);
      const damage = enemyDamage(state, enemy, heavy);
      state.heroHp = Math.max(0, state.heroHp - (guarded || state.blockTimer > 0 ? Math.ceil(damage * 0.3) : damage));
      if (enemy.boss) state.bossAttack++;
      state.enemyTimer = enemy.speed;
      if (state.heroHp <= 0) {
        state.deaths++;
        state.respawnTimer = 6;
        state.blockTimer = 0;
        if (state.deaths >= 2 && state.stage > 0) {
          state.stage = Math.max(0, state.stage - 1);
          if (isBossLevel(currentEnemy(state).level) && state.stage > 0) state.stage--;
          state.mode = 'farm';
          state.lastRetreat = 'Duas derrotas: você recuou para uma horda segura e voltou a farmar. Melhore seu equipamento e escolha Avançar para tentar novamente.';
          if (reward) reward.retreats++;
          resetHorde(state);
          state.respawnTimer = 6;
          addLog(state, state.lastRetreat, 'stage');
        } else addLog(state, 'Você caiu em combate. Voltando em 6 segundos!', 'stage');
      }
    }
  }
}

export function update(state, now = Date.now(), random = Math.random) {
  const elapsed = Math.max(0, (now - state.lastUpdate) / 1000);
  state.lastUpdate = now;
  if (elapsed < 0.001) return null;
  const reward = elapsed >= 10 ? offlineSummary() : null;
  if (reward) reward.seconds = elapsed;
  advance(state, elapsed, random, reward);
  return reward;
}

export function restore(raw, now = Date.now()) {
  if (!raw || raw.version !== 1 || !Number.isFinite(raw.stage) || raw.stage < 0 || raw.stage >= 96) return null;
  const state = newGame(now);
  if (!Number.isFinite(raw.lastUpdate) || raw.lastUpdate < 0) return null;
  if (!raw.upgrades || !UPGRADES.every(upgrade => !(upgrade.id in raw.upgrades) || Number.isInteger(raw.upgrades[upgrade.id]) && raw.upgrades[upgrade.id] >= 0 && raw.upgrades[upgrade.id] <= 1000)) return null;
  if (!['attack', 'speed', 'health'].every(id => Number.isInteger(raw.upgrades[id]))) return null;
  if (!Number.isInteger(raw.level) || raw.level < 1 || !Number.isFinite(raw.gold) || raw.gold < 0 || !Number.isFinite(raw.xp) || raw.xp < 0) return null;
  if (!Number.isInteger(raw.cycle) || raw.cycle < 1 || !Number.isInteger(raw.stage) || !Number.isInteger(raw.enemyIndex) || raw.enemyIndex < 0 || raw.enemyIndex >= hordeSize) return null;
  for (const field of ['heroHp', 'enemyHp', 'heroTimer', 'enemyTimer', 'respawnTimer', 'deaths', 'totalKills', 'clearedHordes', 'lootId']) {
    if (!Number.isFinite(raw[field]) || raw[field] < 0) return null;
  }
  if (!Array.isArray(raw.inventory) || raw.inventory.length > MAX_INVENTORY || !raw.equipped || typeof raw.equipped !== 'object' || !Array.isArray(raw.log)) return null;
  const validItem = item => item && Number.isInteger(item.id) && item.id > 0 && Object.hasOwn(SLOTS, item.slot) && RARITIES.some(entry => entry.id === item.rarity) && Number.isFinite(item.power) && item.power >= 0 && typeof item.name === 'string' && item.stat === (item.slot === 'weapon' ? 'attack' : item.slot === 'armor' ? 'health' : 'speed') && (item.effect === undefined || Object.hasOwn(EFFECTS, item.effect) && EFFECTS[item.effect].slot === item.slot);
  if (!raw.inventory.every(validItem) || new Set(raw.inventory.map(item => item.id)).size !== raw.inventory.length) return null;
  if (Object.entries(raw.equipped).some(([slot, id]) => !Object.hasOwn(SLOTS, slot) || !raw.inventory.some(item => item.slot === slot && item.id === id))) return null;
  for (const key of Object.keys(state)) if (key in raw && key !== 'offline') state[key] = raw[key];
  state.upgrades = { ...state.upgrades };
  for (const upgrade of UPGRADES) {
    if (!(upgrade.id in raw.upgrades)) state.upgrades[upgrade.id] = 0;
    if (!Number.isInteger(state.upgrades[upgrade.id]) || state.upgrades[upgrade.id] < 0 || state.upgrades[upgrade.id] > 1000) return null;
  }
  if (!state.killsByEnemy || !ENEMIES.every(enemy => Number.isInteger(state.killsByEnemy[enemy.id]) && state.killsByEnemy[enemy.id] >= 0)) return null;
  if (!Array.isArray(state.claimedContracts) || !state.claimedContracts.every(key => typeof key === 'string' && CONTRACTS.some(contract => key === contract.id || contract.id === 'cycleBosses' && key.startsWith('cycleBosses:')))) return null;
  if (typeof state.activeTitle !== 'string') return null;
  if (typeof state.autoEquip !== 'boolean') return null;
  if (!Number.isFinite(state.afterBlock) || state.afterBlock < 0) return null;
  if (!Number.isFinite(state.goldEarned) || state.goldEarned < 0 || !Number.isFinite(state.playTime) || state.playTime < 0) return null;
  if (!Number.isInteger(state.manualBoost) || state.manualBoost < 0 || state.manualBoost > BALANCE.manual.max || !Number.isFinite(state.manualBoostTimer) || state.manualBoostTimer < 0) return null;
  if (typeof state.encounterKey !== 'string' || !Number.isFinite(state.encounterMaxHp) || state.encounterMaxHp < 0) return null;
  if (!('frontier' in raw)) state.frontier = state.stage;
  if (!['farm', 'advance'].includes(state.mode) || !Number.isInteger(state.frontier) || state.frontier < state.stage || state.frontier >= 96) return null;
  if (!Array.isArray(state.bossWins) || !state.bossWins.every(key => typeof key === 'string' && /^\d+:\d+$/.test(key))) return null;
  for (const field of ['bossAttack', 'blockCooldown', 'blockTimer']) if (!Number.isFinite(state[field]) || state[field] < 0) return null;
  if (typeof state.autoBlock !== 'boolean' || typeof state.lastRetreat !== 'string') return null;
  if (!('mode' in raw)) state.mode = 'advance';
  if (!('bossAttack' in raw) && currentEnemy(state).boss) state.bossAttack = 2;
  state.log = state.log.filter(entry => entry && typeof entry.text === 'string').slice(0, MAX_LOG);
  state.heroHp = Math.min(stats(state).maxHp, state.heroHp);
  if (!('goldEarned' in raw)) state.goldEarned = raw.gold;
  if (state.manualBoostTimer <= (now - raw.lastUpdate) / 1000) { state.manualBoost = 0; state.manualBoostTimer = 0; }
  if (raw.balanceVersion !== 2 && raw.enemyHp > 0) {
    const enemy = currentEnemy(state);
    const oldBase = { goblin: 17, elf: 29, orc: 43 }[enemy.id];
    const oldScale = (1 + (enemy.level - 1) * 0.17) * 1.18 ** Math.min(state.cycle - 1, 100);
    const oldMax = Math.round(oldBase * oldScale) * (enemy.boss ? 3 : 1);
    state.enemyHp = Math.max(1, enemy.maxHp - Math.max(0, oldMax - raw.enemyHp));
  }
  state.balanceVersion = 2;
  if (state.enemyHp === 0 || !('mode' in raw) && currentEnemy(state).boss) state.enemyHp = currentEnemy(state).maxHp;
  else state.enemyHp = Math.min(currentEnemy(state).maxHp, state.enemyHp);
  trackEncounter(state);
  if (raw.lastUpdate > now) state.lastUpdate = now;
  return state;
}

export function hordeProgress(state) {
  return { current: state.enemyIndex + 1, size: hordeSize, defeated: state.enemyIndex };
}
