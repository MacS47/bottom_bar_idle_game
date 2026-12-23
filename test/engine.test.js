import test from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES, UPGRADES, MAX_INVENTORY, BOSS_LEVELS, BLOCK_COOLDOWN, EFFECTS, CONTRACTS, BALANCE, newGame, currentEnemy, stats, xpNeeded, upgradeCost, buyUpgrade, availableUpgrades, attack, manualAttack, advance, update, restore, hordeProgress, equipItem, setMode, riskAssessment, bossHeavy, canBlock, block, attackPower, enemyDamage, itemScore, hasEffect, contractProgress, claimContract, globalLevel, scalingFactor, combatMetrics, goldPerMinute } from '../engine.js';

const random = (seed = 13) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

function defeat(state, luck = () => 0.95) {
  const kills = state.totalKills;
  for (let i = 0; i < 10 && state.totalKills === kills; i++) attack(state, luck);
  assert.equal(state.totalKills, kills + 1);
}

test('three enemies each have 32 levels, in order, and cycle infinitely', () => {
  const state = newGame(0);
  assert.deepEqual(ENEMIES.map(enemy => enemy.name), ['Goblin', 'Elfo negro', 'Orc']);
  for (let index = 0; index < 96; index++) {
    state.stage = index;
    const enemy = currentEnemy(state);
    assert.equal(enemy.id, ENEMIES[Math.floor(index / 32)].id);
    assert.equal(enemy.level, index % 32 + 1);
    if (index % 32 > 0) assert.ok(enemy.maxHp >= currentEnemy({ ...state, stage: index - 1 }, index - 1).maxHp);
    if (index % 32 > 3) assert.ok(enemy.maxHp > currentEnemy({ ...state, stage: index - 4 }, index - 4).maxHp);
  }
  state.stage = 95;
  state.enemyIndex = 4;
  state.enemyHp = 1;
  attack(state, random());
  assert.equal(state.stage, 0);
  assert.equal(state.cycle, 2);
  assert.equal(state.frontier, 0);
  assert.equal(currentEnemy(state).name, 'Goblin');
  assert.equal(currentEnemy(state).level, 1);
  assert.ok(currentEnemy(state).maxHp > currentEnemy(newGame(0)).maxHp);
  setMode(state, 'farm');
  setMode(state, 'advance');
  assert.equal(state.stage, 0);
});

test('each horde contains five enemies and awards gold and XP for each kill', () => {
  const state = newGame(0);
  state.upgrades.attack = 10;
  state.enemyHp = currentEnemy(state).maxHp;
  for (let i = 0; i < 5; i++) {
    assert.deepEqual(hordeProgress(state), { current: i + 1, size: 5, defeated: i });
    defeat(state, random());
  }
  assert.equal(state.totalKills, 5);
  assert.equal(state.gold, 20);
  assert.equal(state.clearedHordes, 1);
  assert.equal(state.stage, 1);
  assert.equal(state.level, 2);
  assert.equal(state.xp, 40 - xpNeeded(1));
  assert.equal(currentEnemy(state).level, 2);
  assert.deepEqual(hordeProgress(state), { current: 1, size: 5, defeated: 0 });
});

test('upgrades change combat, spend gold, and have increasing costs', () => {
  const state = newGame(0);
  assert.equal(stats(state).attack, 6);
  assert.equal(stats(state).speed, 1.45);
  assert.equal(buyUpgrade(state, 'attack'), false);
  state.gold = 1000;
  assert.equal(buyUpgrade(state, 'attack'), true);
  assert.equal(stats(state).attack, 10);
  assert.equal(state.gold, 1000 - 15);
  assert.ok(upgradeCost(state, 'attack') > 15);
  buyUpgrade(state, 'health');
  assert.equal(stats(state).maxHp, 80);
  assert.equal(state.heroHp, 80);
  for (let i = 0; i < 15; i++) {
    state.gold = 1000000;
    buyUpgrade(state, 'speed');
  }
  assert.ok(stats(state).speed >= 0.45);
  assert.ok(stats(state).speed < 1.45);
  state.upgrades.speed = 100;
  assert.equal(stats(state).speed, 0.45);
  assert.equal(buyUpgrade(state, 'speed'), false);
  assert.equal(upgradeCost(state, 'invalid'), Infinity);
  assert.equal(UPGRADES.length, 8);
});

test('automatic attacks and manual attacks honor timing and do not hit during respawn', () => {
  const state = newGame(0);
  advance(state, 0.01, random());
  assert.equal(state.enemyHp, 18);
  assert.equal(state.heroHp, 65);
  advance(state, 4.36, random());
  assert.equal(state.totalKills, 1);
  assert.equal(manualAttack(state, 1000, random()), true);
  assert.equal(manualAttack(state, 1100, random()), false);
  assert.equal(manualAttack(state, 1300, random()), true);
  state.respawnTimer = 2;
  assert.equal(manualAttack(state, 1600, random()), false);
  assert.equal(attack(state, random()), false);
});

test('enemy retaliation, recovery and retreat do not erase rewards', () => {
  const state = newGame(0);
  state.stage = 8;
  state.heroHp = 1;
  state.heroTimer = 100;
  state.enemyTimer = 0.1;
  state.enemyHp = currentEnemy(state).maxHp;
  advance(state, 0.1, random());
  assert.equal(state.heroHp, 0);
  assert.equal(state.respawnTimer, 6);
  assert.equal(state.deaths, 1);
  advance(state, 6, random());
  assert.equal(state.heroHp, stats(state).maxHp);
  assert.equal(state.respawnTimer, 0);
  state.heroHp = 1;
  state.heroTimer = 100;
  state.enemyTimer = 0.1;
  advance(state, 0.1, random());
  assert.equal(state.stage, 6);
  assert.equal(state.deaths, 0);
  assert.equal(state.mode, 'farm');
  assert.equal(state.gold, 0);
});

test('loot is guaranteed early, automatically equipped, and manually replaceable', () => {
  const state = newGame(0);
  state.upgrades.attack = 100;
  for (let i = 0; i < 3; i++) defeat(state);
  assert.equal(state.inventory.length, 1);
  const first = state.inventory[0];
  assert.equal(first.slot, 'weapon');
  assert.equal(state.equipped.weapon, first.id);
  assert.ok(stats(state).attack > 6 + 400);
  const other = { ...first, id: 2, power: 1 };
  state.inventory.push(other);
  assert.equal(equipItem(state, 2), true);
  assert.equal(state.equipped.weapon, 2);
  assert.equal(equipItem(state, 300), false);
  assert.equal(MAX_INVENTORY, 60);
});

test('offline gains match online simulation and do not accrue twice', () => {
  const online = newGame(0);
  const offline = newGame(0);
  const randomOnline = random();
  const randomOffline = random();
  for (let i = 0; i < 3600; i++) update(online, (i + 1) * 1000, randomOnline);
  const reward = update(offline, 3600000, randomOffline);
  assert.ok(reward.gold > 0);
  assert.ok(reward.kills > 0);
  assert.equal(offline.gold, online.gold);
  assert.equal(offline.totalKills, online.totalKills);
  assert.equal(offline.stage, online.stage);
  assert.equal(offline.level, online.level);
  assert.equal(offline.inventory.length, online.inventory.length);
  assert.equal(reward.gold, offline.gold);
  assert.equal(reward.kills, offline.totalKills);
  assert.equal(reward.seconds, 3600);
  const before = offline.gold;
  assert.equal(update(offline, 3600000, randomOffline), null);
  assert.equal(offline.gold, before);
});

test('save round trip preserves gear and offline catch-up; invalid saves are rejected', () => {
  const state = newGame(1000);
  state.gold = 90;
  state.totalKills = 3;
  state.inventory = [{ id: 1, slot: 'weapon', stat: 'attack', power: 3, rarity: 'common', name: 'Teste', level: 1 }];
  state.equipped.weapon = 1;
  const saved = restore(JSON.parse(JSON.stringify(state)), 2000);
  assert.equal(saved.gold, 90);
  assert.equal(saved.equipped.weapon, 1);
  assert.equal(stats(saved).attack, 9);
  assert.equal(restore({ ...state, stage: 97 }), null);
  assert.equal(restore({ ...state, upgrades: { attack: -1, speed: 0, health: 0 } }), null);
  assert.equal(restore({ ...state, equipped: { weapon: 500 } }), null);
  assert.equal(restore({ ...state, inventory: [{ id: 1 }] }), null);
  assert.equal(restore({ ...state, lastUpdate: 'bad' }), null);
});

test('bosses replace the fifth enemy at each milestone and have threefold rewards', () => {
  assert.deepEqual(BOSS_LEVELS, [8, 16, 24, 32]);
  for (const stage of [7, 15, 23, 31, 39, 47, 55, 63, 71, 79, 87, 95]) {
    const state = newGame(0);
    state.stage = stage;
    const common = currentEnemy(state);
    state.enemyIndex = 4;
    const boss = currentEnemy(state);
    assert.equal(boss.boss, true);
    assert.equal(boss.maxHp, common.maxHp * 3);
    assert.equal(boss.damage, Math.round(common.damage * 1.5));
    assert.equal(boss.gold, common.gold * 3);
    assert.equal(boss.xp, common.xp * 3);
  }
  const state = newGame(0);
  state.stage = 7;
  state.enemyIndex = 3;
  state.enemyHp = 1;
  state.heroTimer = 100;
  state.enemyTimer = 100;
  attack(state, () => 0.95);
  assert.equal(state.enemyIndex, 4);
  assert.equal(currentEnemy(state).boss, true);
  assert.equal(state.enemyHp, currentEnemy(state).maxHp);
  assert.equal(state.enemyTimer, 4);
});

test('farm repeats safely at 25 percent XP; advance resumes frontier without losing rewards', () => {
  const state = newGame(0);
  state.stage = 7;
  state.frontier = 7;
  state.upgrades.attack = 100;
  assert.equal(setMode(state, 'farm'), true);
  assert.equal(state.stage, 6);
  assert.equal(state.frontier, 7);
  for (let i = 0; i < 10; i++) defeat(state);
  assert.equal(state.stage, 6);
  assert.equal(state.clearedHordes, 2);
  assert.equal(state.xp, Math.max(1, Math.floor(currentEnemy(state).xp * 0.25)) * 10);
  assert.equal(state.level, 1);
  assert.ok(state.gold > 0);
  assert.equal(setMode(state, 'advance'), true);
  assert.equal(state.stage, 7);
  assert.equal(state.frontier, 7);
  state.enemyHp = 1;
  state.enemyIndex = 4;
  const xp = state.xp;
  attack(state, () => 0.95);
  assert.equal(state.stage, 8);
  assert.equal(state.frontier, 8);
  assert.ok(state.xp >= xp);
});

test('first boss victory gives a guaranteed rare item once per cycle', () => {
  const state = newGame(0);
  state.stage = 7;
  state.frontier = 7;
  state.enemyIndex = 4;
  state.enemyHp = 1;
  state.totalKills = 20;
  attack(state, () => 0.95);
  assert.deepEqual(state.bossWins, ['1:7']);
  assert.equal(state.inventory.length, 1);
  assert.equal(state.inventory[0].rarity, 'rare');
  state.stage = 7;
  state.enemyIndex = 4;
  state.enemyHp = 1;
  attack(state, () => 0.95);
  assert.equal(state.inventory.length, 1);
  state.cycle = 2;
  state.stage = 7;
  state.enemyIndex = 4;
  state.enemyHp = 1;
  attack(state, () => 0.95);
  assert.deepEqual(state.bossWins, ['1:7', '2:7']);
  assert.equal(state.inventory.length, 2);
});

test('boss telegraph allows precise blocking and optional automatic blocking', () => {
  const state = newGame(0);
  state.stage = 7;
  state.frontier = 7;
  state.enemyIndex = 4;
  state.enemyHp = currentEnemy(state).maxHp;
  state.heroTimer = 100;
  state.enemyTimer = 4;
  state.bossAttack = 2;
  assert.equal(bossHeavy(state), true);
  assert.equal(canBlock(state), false);
  advance(state, 2.5, () => 0.95);
  assert.equal(canBlock(state), false);
  advance(state, 0.5, () => 0.95);
  assert.equal(canBlock(state), true);
  assert.equal(block(state), true);
  assert.equal(state.blockCooldown, BLOCK_COOLDOWN);
  const hp = state.heroHp;
  advance(state, 1, () => 0.95);
  assert.equal(state.heroHp, hp - Math.ceil(currentEnemy(state).damage * 2 * 0.3));
  assert.equal(state.blockTimer, 0);
  assert.equal(canBlock(state), false);
  const automatic = newGame(0);
  automatic.stage = 7;
  automatic.frontier = 7;
  automatic.enemyIndex = 4;
  automatic.enemyHp = currentEnemy(automatic).maxHp;
  automatic.heroTimer = 100;
  automatic.enemyTimer = 4;
  automatic.bossAttack = 2;
  automatic.autoBlock = true;
  advance(automatic, 4, () => 0.95);
  assert.equal(automatic.heroHp, 65 - Math.ceil(currentEnemy(automatic).damage * 2 * 0.3));
  assert.equal(automatic.blockCooldown, 14);
});

test('boss deaths preserve progress and after two attempts retreat to safe farming', () => {
  const state = newGame(0);
  state.stage = 7;
  state.frontier = 7;
  state.enemyIndex = 4;
  state.enemyHp = currentEnemy(state).maxHp;
  state.heroTimer = 100;
  state.enemyTimer = 0.1;
  state.heroHp = 1;
  state.gold = 123;
  advance(state, 0.1, () => 0.95);
  assert.equal(state.deaths, 1);
  advance(state, 6, () => 0.95);
  assert.equal(state.enemyIndex, 4);
  assert.equal(state.deaths, 1);
  state.heroHp = 1;
  state.heroTimer = 100;
  state.enemyTimer = 0.1;
  advance(state, 0.1, () => 0.95);
  assert.equal(state.mode, 'farm');
  assert.equal(state.stage, 6);
  assert.equal(state.frontier, 7);
  assert.equal(state.gold, 123);
  assert.ok(state.lastRetreat);
  advance(state, 6, () => 0.95);
  assert.equal(state.stage, 6);
  setMode(state, 'advance');
  assert.equal(state.stage, 7);
});

test('risk describes future horde and save migration preserves frontier and mode', () => {
  const state = newGame(0);
  state.stage = 6;
  state.frontier = 6;
  assert.equal(riskAssessment(state, 7).enemy.boss, true);
  assert.equal(riskAssessment(state, 6).enemy.boss, false);
  state.autoBlock = true;
  state.bossWins = ['1:7'];
  state.mode = 'farm';
  const saved = restore(JSON.parse(JSON.stringify(state)), 1000);
  assert.equal(saved.mode, 'farm');
  assert.equal(saved.autoBlock, true);
  assert.equal(saved.frontier, 6);
  assert.deepEqual(saved.bossWins, ['1:7']);
  const old = { ...state };
  delete old.mode;
  delete old.frontier;
  delete old.autoBlock;
  delete old.bossWins;
  const migrated = restore(old, 1000);
  assert.equal(migrated.mode, 'advance');
  assert.equal(migrated.frontier, 6);
  assert.equal(migrated.autoBlock, false);
  assert.deepEqual(migrated.bossWins, []);
  assert.equal(restore({ ...state, bossWins: [1] }), null);
});

test('specializations apply only to their enemy and caps stop purchases', () => {
  const state = newGame(0);
  state.gold = 1000000;
  assert.equal(buyUpgrade(state, 'goblinHunter'), true);
  assert.equal(attackPower(state, currentEnemy(state)), 7);
  state.stage = 32;
  assert.equal(attackPower(state, currentEnemy(state)), 6);
  assert.equal(buyUpgrade(state, 'elfHunter'), true);
  assert.equal(attackPower(state, currentEnemy(state)), 7);
  for (let i = 0; i < 8; i++) buyUpgrade(state, 'resistance');
  assert.equal(state.upgrades.resistance, 8);
  assert.equal(buyUpgrade(state, 'resistance'), false);
  assert.equal(upgradeCost(state, 'resistance'), Infinity);
});

test('equipment effects apply to farming, elves and a three-second counterattack', () => {
  const state = newGame(0);
  state.mode = 'farm';
  state.inventory = [
    { id: 1, slot: 'charm', stat: 'speed', power: 2, rarity: 'rare', name: 'Teste', effect: 'farmGold' },
    { id: 2, slot: 'armor', stat: 'health', power: 8, rarity: 'rare', name: 'Teste', effect: 'elfGuard' },
    { id: 3, slot: 'weapon', stat: 'attack', power: 3, rarity: 'rare', name: 'Teste', effect: 'blockDamage' }
  ];
  state.equipped = { charm: 1, armor: 2, weapon: 3 };
  assert.equal(hasEffect(state, 'farmGold'), true);
  assert.equal(itemScore(state.inventory[0]), 10);
  state.enemyHp = 1;
  attack(state, () => 0.95);
  assert.equal(state.gold, 5);
  state.stage = 32;
  assert.equal(enemyDamage(state, currentEnemy(state)), Math.round(currentEnemy(state).damage * 0.85));
  state.afterBlock = 3;
  assert.equal(attackPower(state), Math.round(stats(state).attack * 1.25));
  assert.equal(attackPower(state, currentEnemy(state), false), stats(state).attack);
  state.afterBlock = 0;
  assert.equal(attackPower(state), stats(state).attack);
  assert.equal(EFFECTS.farmGold.slot, 'charm');
});

test('recovery and resistance influence combat without changing base progression', () => {
  const state = newGame(0);
  state.upgrades.recovery = 2;
  state.heroHp = 1;
  state.enemyIndex = 4;
  state.enemyHp = 1;
  attack(state, () => 0.95);
  assert.equal(state.heroHp, 1 + Math.ceil(stats(state).maxHp * 0.35));
  state.upgrades.resistance = 2;
  const enemy = { ...currentEnemy(state), damage: 10 };
  assert.equal(enemyDamage(state, enemy, true), 17);
  assert.equal(enemyDamage(state, enemy, false), 10);
});

test('contracts can be claimed once, reward titles, and repeat per cycle when applicable', () => {
  const state = newGame(0);
  assert.equal(claimContract(state, 'firstBoss'), false);
  state.bossWins = ['1:7', '1:15', '1:23'];
  assert.equal(contractProgress(state, 'firstBoss'), 1);
  assert.equal(contractProgress(state, 'cycleBosses'), 3);
  assert.equal(claimContract(state, 'firstBoss'), true);
  assert.equal(state.gold, 100);
  assert.equal(state.activeTitle, 'Caçador de chefes');
  assert.equal(claimContract(state, 'firstBoss'), false);
  assert.equal(claimContract(state, 'cycleBosses'), true);
  assert.equal(state.gold, 350);
  state.cycle = 2;
  assert.equal(contractProgress(state, 'cycleBosses'), 0);
  state.bossWins.push('2:7', '2:15', '2:23');
  assert.equal(claimContract(state, 'cycleBosses'), true);
  state.killsByEnemy.orc = 10;
  assert.equal(contractProgress(state, 'orcs'), 10);
  assert.equal(claimContract(state, 'orcs'), true);
  assert.equal(CONTRACTS.length, 3);
});

test('migration adds missing upgrades and counters while preserving equipped legacy items', () => {
  const state = newGame(0);
  const raw = JSON.parse(JSON.stringify(state));
  raw.upgrades = { attack: 2, speed: 0, health: 1 };
  delete raw.killsByEnemy;
  delete raw.claimedContracts;
  delete raw.activeTitle;
  delete raw.afterBlock;
  raw.inventory = [{ id: 1, slot: 'weapon', stat: 'attack', power: 3, rarity: 'common', name: 'Antiga' }];
  raw.equipped.weapon = 1;
  const restored = restore(raw, 1000);
  assert.equal(restored.upgrades.attack, 2);
  assert.equal(restored.upgrades.elfHunter, 0);
  assert.deepEqual(restored.killsByEnemy, { goblin: 0, elf: 0, orc: 0 });
  assert.deepEqual(restored.claimedContracts, []);
  assert.equal(restored.inventory[0].effect, undefined);
  assert.equal(restored.equipped.weapon, 1);
  assert.equal(raw.upgrades.elfHunter, undefined);
  assert.equal(restored.autoEquip, true);
  assert.equal(restore({ ...state, inventory: [{ id: 1, slot: 'weapon', stat: 'attack', power: 3, rarity: 'common', name: 'Inválida', effect: 'farmGold' }] }), null);
});

test('auto-equipment can be disabled without losing guaranteed drops', () => {
  const state = newGame(0);
  state.autoEquip = false;
  state.upgrades.attack = 100;
  for (let i = 0; i < 3; i++) defeat(state);
  assert.equal(state.inventory.length, 1);
  assert.equal(state.equipped.weapon, undefined);
  assert.equal(equipItem(state, state.inventory[0].id), true);
  assert.equal(state.equipped.weapon, state.inventory[0].id);
});

test('global scaling is continuous and independent for enemy attributes and rewards', () => {
  assert.deepEqual([globalLevel(1, 0), globalLevel(1, 32), globalLevel(1, 64), globalLevel(2, 0)], [1, 33, 65, 97]);
  assert.equal(scalingFactor('hp', 97), 6);
  assert.equal(scalingFactor('damage', 97), 2.5);
  assert.equal(scalingFactor('gold', 97), 3);
  assert.equal(scalingFactor('xp', 97), 2);
  const state = newGame(0);
  const goblin = currentEnemy(state);
  assert.deepEqual([goblin.maxHp, goblin.damage, goblin.gold, goblin.xp], [24, 3, 4, 8]);
  for (const stage of [1, 31, 32, 63, 64, 95]) {
    const enemy = currentEnemy(state, stage);
    const next = currentEnemy({ ...state, cycle: 2 }, stage);
    assert.ok(Math.abs(next.maxHp - enemy.maxHp * 6) / next.maxHp < 0.02);
    assert.ok(Math.abs(next.gold - enemy.gold * 3) <= 3);
    assert.ok(Math.abs(next.xp - enemy.xp * 2) <= 3);
  }
});

test('enemy resistance prevents one-hit kills while preserving damage from purchases and gear', () => {
  const state = newGame(0);
  assert.equal(combatMetrics(state).hitsToKill, 4);
  state.enemyHp -= 6;
  state.gold = 1000;
  buyUpgrade(state, 'attack');
  assert.equal(state.enemyHp, 18);
  assert.equal(combatMetrics(state).hitsToKill, 3);
  state.inventory = [{ id: 1, slot: 'weapon', stat: 'attack', power: 100, rarity: 'common', name: 'Teste' }];
  equipItem(state, 1);
  assert.equal(combatMetrics(state).hitsToKill, 2);
  state.stage = 7;
  state.enemyIndex = 4;
  assert.ok(combatMetrics(state).hitsToKill >= BALANCE.minimumHits.boss);
});

test('manual attacks increase DPS temporarily, stack with a cap and expire without affecting risk', () => {
  const state = newGame(0);
  const baseline = combatMetrics(state).dps;
  const risk = riskAssessment(state);
  assert.equal(manualAttack(state, 1000, () => 0.95), true);
  assert.equal(state.manualBoost, 1);
  assert.equal(combatMetrics(state).dps, 7.5 / stats(state).speed);
  assert.equal(riskAssessment(state).dps, risk.dps);
  for (let i = 2; i <= 5; i++) manualAttack(state, 1000 + (i - 1) * 300, () => 0.95);
  assert.equal(state.manualBoost, 4);
  assert.equal(combatMetrics(state).dps, 12 / stats(state).speed);
  advance(state, 3, () => 0.95);
  assert.equal(state.manualBoost, 0);
  assert.equal(combatMetrics(state).dps, attackPower(state, currentEnemy(state), false) / stats(state).speed);
  assert.ok(combatMetrics(state).dps >= baseline);
  assert.equal(manualAttack(state, 3000, () => 0.95), true);
  const restored = restore(JSON.parse(JSON.stringify(state)), 7000);
  assert.equal(restored.manualBoost, 0);
});

test('economy and availability account for purchases, caps and contracts', () => {
  const state = newGame(0);
  assert.deepEqual([availableUpgrades(state, false), availableUpgrades(state, true)], [0, 0]);
  state.gold = 15;
  assert.deepEqual([availableUpgrades(state, false), availableUpgrades(state, true)], [1, 0]);
  state.gold = 100;
  assert.deepEqual([availableUpgrades(state, false), availableUpgrades(state, true)], [3, 5]);
  state.upgrades.resistance = 8;
  assert.equal(availableUpgrades(state, true), 4);
  assert.equal(goldPerMinute(0, 0), 0);
  assert.equal(goldPerMinute(120, 120), 60);
  state.enemyHp = 1;
  attack(state, () => 0.95);
  assert.equal(state.goldEarned, 4);
  state.bossWins = ['1:7'];
  claimContract(state, 'firstBoss');
  assert.equal(state.goldEarned, 104);
  state.heroTimer = 100;
  state.enemyTimer = 100;
  advance(state, 60, () => 0.95);
  assert.equal(state.playTime, 60);
  assert.equal(goldPerMinute(state.goldEarned, state.playTime), 104);
});

test('legacy balance migration preserves current damage and starts an economy baseline', () => {
  const state = newGame(0);
  state.enemyHp = 11;
  state.gold = 90;
  const raw = JSON.parse(JSON.stringify(state));
  for (const key of ['balanceVersion', 'goldEarned', 'playTime', 'manualBoost', 'manualBoostTimer']) delete raw[key];
  const migrated = restore(raw, 1000);
  assert.equal(migrated.enemyHp, 18);
  assert.equal(migrated.goldEarned, 90);
  assert.equal(migrated.playTime, 0);
  assert.equal(migrated.manualBoost, 0);
  const metrics = combatMetrics(migrated);
  assert.equal(metrics.timeToKill, metrics.hitsToKill * stats(migrated).speed);
  assert.equal(metrics.survivalTime, metrics.hitsToDefeatPlayer * currentEnemy(migrated).speed);
});
