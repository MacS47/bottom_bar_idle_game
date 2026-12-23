import { attackPower } from './engine.js';
import { applySprite } from './sprites.js';
import { number } from './ui.js';

export function createSceneController(ui, { sprite = applySprite, schedule = setTimeout, cancel = clearTimeout, hidden = () => document.hidden } = {}) {
  let sceneKey = '';
  let sceneHp = null;
  let sceneKills = null;
  let heroVisual = 'idle';
  let enemyVisual = 'idle';
  let timer;
  let enemyId = 'goblin';

  function setState(character, stateName) {
    const hero = character === 'hero';
    const element = ui.$(hero ? 'hero-fighter' : 'enemy-fighter');
    if (hero) heroVisual = stateName; else enemyVisual = stateName;
    sprite(element, hero ? 'hero' : enemyId, stateName);
  }

  function later(callback, duration) {
    cancel(timer);
    timer = schedule(callback, duration);
  }

  function reset() {
    setState('enemy', 'idle');
    setState('hero', 'idle');
  }

  function animateAttack(state) {
    const hero = ui.$('hero-fighter');
    const enemy = ui.$('enemy-fighter');
    const damage = ui.$('damage-text');
    [hero, enemy, damage].forEach(element => {
      element.classList.remove('hit', 'hurt', 'show');
      void element.offsetWidth;
    });
    hero.classList.add('hit');
    enemy.classList.add('hurt');
    damage.textContent = `−${number(attackPower(state))}`;
    damage.classList.add('show');
    setState('hero', 'attack');
    setState('enemy', 'hit');
    later(reset, 280);
  }

  return {
    render(state, enemy) {
      enemyId = enemy.id;
      const field = ui.$('battlefield');
      const key = `${state.cycle}:${state.stage}:${state.enemyIndex}`;
      const enemyElement = ui.$('enemy-fighter');
      field.dataset.mode = state.mode;
      field.classList.toggle('scene-paused', hidden() || state.respawnTimer > 0);
      if (sceneKey !== key) {
        const defeated = sceneKills !== null && state.totalKills > sceneKills;
        if (sceneKey) {
          enemyElement.classList.remove('entering', 'leaving');
          void enemyElement.offsetWidth;
          enemyElement.classList.add('entering');
        }
        sceneKey = key;
        sceneHp = state.enemyHp;
        setState('enemy', defeated ? 'death' : 'walk');
        setState('hero', 'walk');
        later(reset, 420);
      } else if (sceneHp !== null && state.enemyHp < sceneHp) {
        animateAttack(state);
      }
      sceneHp = state.enemyHp;
      sceneKills = state.totalKills;
      if (state.respawnTimer > 0) setState('hero', 'death');
      sprite(ui.$('hero-fighter'), 'hero', heroVisual);
      sprite(enemyElement, enemy.id, enemyVisual);
    },
    block() {
      setState('hero', 'block');
      later(() => setState('hero', 'idle'), 350);
    },
    destroy() {
      cancel(timer);
    }
  };
}
