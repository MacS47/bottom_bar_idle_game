import { BLOCK_WARNING, BLOCK_WINDOW, stats, xpNeeded, hordeProgress, riskAssessment, bossHeavy, canBlock, availableUpgrades, combatMetrics } from './engine.js';
import { fixed, number } from './ui.js';

const BATTLE_TITLES = { goblin: 'Floresta dos Goblins', elf: 'Bosque dos Elfos Negros', orc: 'Montanhas dos Orcs' };
const SCENE_LABELS = { goblin: 'FLORESTA SOMBRIA', elf: 'BOSQUE DAS SOMBRAS', orc: 'MONTANHAS SELVAGENS' };

function renderStrategy(state, enemy, ui) {
  for (const mode of ['farm', 'advance']) {
    const button = ui.$(`mode-${mode}`);
    button.classList.toggle('active', state.mode === mode);
    button.setAttribute('aria-pressed', state.mode === mode);
  }
  ui.$('mode-farm').title = 'Repetir a horda atual com 25% da experiência; se for chefe, farmar a horda anterior.';
  ui.$('mode-advance').title = 'Vencer a horda atual e desbloquear a próxima com experiência integral.';
  const upcoming = state.mode === 'advance' && !enemy.milestone && state.stage < 95 ? state.stage + 1 : state.stage;
  const risk = riskAssessment(state, upcoming);
  ui.$('risk').dataset.level = risk.label;
  [...ui.$('risk-meter').children].forEach((dot, index) => dot.classList.toggle('filled', index < (risk.label === 'Alto' ? 5 : risk.label === 'Médio' ? 3 : 1)));
  ui.text('risk-label', `Risco ${upcoming === state.stage ? 'da horda' : 'da próxima'}: ${risk.label}`);
  ui.text('risk-detail', `${risk.enemy.name} ${risk.enemy.level} • ${number(risk.enemy.maxHp)} vida • ${number(risk.enemy.damage)} dano${risk.enemy.boss ? ' • Chefe' : ''}`);
  ui.$('risk').title = `Dano previsto sem bloqueio: ${number(risk.incoming)}; vida atual: ${number(Math.ceil(state.heroHp))} / ${number(stats(state).maxHp)}. DPS estimado: ${fixed(risk.dps, 1)}. ${state.mode === 'farm' ? 'Farmar concede 25% da experiência.' : 'Avançar concede experiência integral.'}`;
  ui.text('risk-summary', `${fixed(risk.dps, 1)} DPS • ${number(Math.ceil(state.heroHp))}/${number(stats(state).maxHp)} vida`);
  if (risk.enemy.boss) ui.$('risk').title += ` Recompensa: ${number(risk.enemy.gold)} ouro e ${number(risk.enemy.xp)} XP${state.bossWins.includes(`${state.cycle}:${upcoming}`) ? '' : '; item raro ou melhor garantido na primeira vitória'}.`;
  ui.$('retreat-note').hidden = !state.lastRetreat;
  ui.text('retreat-note', state.lastRetreat);
  ui.$('auto-block').checked = state.autoBlock;
  const warning = ui.$('boss-warning');
  const heavy = bossHeavy(state);
  warning.hidden = !enemy.boss || !heavy || state.enemyTimer > BLOCK_WARNING || state.enemyTimer <= 0 || state.respawnTimer > 0;
  if (!warning.hidden) {
    warning.classList.toggle('ready', state.enemyTimer <= BLOCK_WINDOW);
    warning.textContent = state.enemyTimer <= BLOCK_WINDOW ? 'BLOQUEIE AGORA! • D' : 'GOLPE PESADO EM BREVE!';
  }
  const defend = ui.$('defend-button');
  defend.classList.toggle('ready', canBlock(state));
  defend.disabled = !canBlock(state);
  ui.text('defend-label', state.blockTimer > 0 ? 'Bloqueado!' : state.blockCooldown > 0 ? `${Math.ceil(state.blockCooldown)}s` : 'Bloquear');
  ui.$('battlefield').classList.toggle('boss-fight', enemy.boss);
}

function renderAvailability(state, ui) {
  for (const [id, specialized, label] of [['battle-upgrades', false, 'Melhorias'], ['battle-skills', true, 'Habilidades']]) {
    const button = ui.$(id);
    const available = availableUpgrades(state, specialized);
    button.classList.toggle('available', available > 0);
    if (available) button.setAttribute('aria-label', `${label}: ${available} ${available === 1 ? 'disponível' : 'disponíveis'}`);
    else button.removeAttribute('aria-label');
    button.title = available ? `${available} ${available === 1 ? 'opção disponível' : 'opções disponíveis'} em ${label.toLowerCase()}` : label;
    ui.text(`${id}-notice`, available ? '!' : '');
    ui.$(`${id}-notice`).hidden = available === 0;
  }
}

export function createBattleView(ui) {
  let lastUiKey = '';
  return {
    render(state, enemy) {
      const player = stats(state);
      const horde = hordeProgress(state);
      ui.text('battle-hero-health', `${number(Math.ceil(state.heroHp))} / ${number(player.maxHp)}`);
      ui.bar('battle-hero-bar', state.heroHp, player.maxHp);
      ui.text('battle-hero-level', `Nível ${number(state.level)} • ${number(state.xp)} / ${number(xpNeeded(state.level))} XP`);
      ui.text('battle-hero-name', state.activeTitle || 'O Errante');
      ui.text('battle-title', BATTLE_TITLES[enemy.id]);
      ui.text('scene-label', SCENE_LABELS[enemy.id]);
      ui.text('horde-number', String(state.stage + 1).padStart(3, '0'));
      ui.text('enemy-name', enemy.boss ? `${enemy.name} • CHEFE` : enemy.name);
      ui.text('enemy-description', `Nível ${enemy.level} • ${enemy.boss ? 'Chefe final da horda' : `Inimigo ${horde.current} de ${horde.size}`}`);
      ui.text('enemy-health', `${number(Math.ceil(state.enemyHp))} / ${number(enemy.maxHp)}`);
      ui.bar('enemy-health-bar', state.enemyHp, enemy.maxHp);
      ui.text('horde-count', `${horde.defeated} / ${horde.size}`);
      ui.text('combat-label', state.respawnTimer > 0 ? `Recuperando forças... ${Math.ceil(state.respawnTimer)}s` : state.mode === 'farm' ? 'Farmando • ouro e itens • 25% da XP' : enemy.boss ? `Chefe • 3× ouro e XP${state.bossWins.includes(`${state.cycle}:${state.stage}`) ? ' • marco já vencido' : ' • item garantido na primeira vitória'}` : 'O combate é automático');
      const metrics = combatMetrics(state, enemy);
      ui.text('combat-dps', `${fixed(metrics.dps, 1)} DPS${state.manualBoost ? ` • Ímpeto +${state.manualBoost * 25}%` : ''}`);
      ui.$('attack-button').disabled = state.respawnTimer > 0;
      ui.$('enemy-art').dataset.pixel = enemy.icon;
      ui.$('enemy-avatar-art').dataset.pixel = enemy.icon;
      ui.$('enemy-fighter').dataset.enemy = enemy.id;
      ui.$('enemy-avatar').style.borderColor = enemy.color;
      ui.$('enemy-avatar').style.background = `${enemy.color}25`;
      ui.$('battlefield').dataset.theme = enemy.id;
      const key = `${horde.defeated}:${state.stage}:${state.cycle}`;
      if (lastUiKey !== key) {
        lastUiKey = key;
        ui.$('horde-dots').innerHTML = Array.from({ length: horde.size }, (_, index) => `<span class="${index < horde.defeated ? 'done' : ''}"></span>`).join('');
      }
      renderStrategy(state, enemy, ui);
      renderAvailability(state, ui);
    }
  };
}
