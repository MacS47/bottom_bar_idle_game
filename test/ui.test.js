import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createUi, createCardRegistry, escapeHtml, fixed, number } from '../ui.js';
import { DASHBOARD_CARDS } from '../cards.js';
import { createBattleView } from '../battle-view.js';
import { createSceneController } from '../scene-controller.js';
import { newGame, currentEnemy } from '../engine.js';

class Element {
  constructor() {
    this.dataset = {};
    this.style = {};
    this.children = [];
    this.listeners = {};
    this.classes = new Set();
    this.classList = {
      add: (...names) => names.forEach(name => this.classes.add(name)),
      remove: (...names) => names.forEach(name => this.classes.delete(name)),
      toggle: (name, force) => force ? this.classes.add(name) : this.classes.delete(name),
      contains: name => this.classes.has(name)
    };
  }
  get firstElementChild() { return this.children[0]; }
  set innerHTML(value) {
    this.markup = value;
    if (value.startsWith('<div class="')) {
      const match = value.match(/^<div class="([^"]+)">/);
      if (match) {
        const wrapper = new Element();
        wrapper.classList.add(match[1]);
        this.children = [wrapper];
      }
    } else this.children = [];
  }
  get innerHTML() { return this.markup || ''; }
  querySelectorAll() { return this.children; }
  addEventListener(name, listener) { this.listeners[name] = listener; }
  setAttribute(name, value) { this[name] = value; }
  removeAttribute(name) { delete this[name]; }
  contains(target) { return target === this || this.children.some(child => child.contains(target)); }
  insertBefore(target, before) {
    if (target.parent) target.parent.children = target.parent.children.filter(child => child !== target);
    const index = before ? this.children.indexOf(before) : -1;
    this.children.splice(index < 0 ? this.children.length : index, 0, target);
    target.parent = this;
  }
  replaceChild(target, previous) {
    const index = this.children.indexOf(previous);
    this.children[index] = target;
    target.parent = this;
    previous.parent = null;
  }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter(child => child !== this); }
}

function root() {
  const elements = new Map();
  return {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, new Element());
      return elements.get(id);
    },
    createElement() {
      const template = new Element();
      Object.defineProperty(template, 'innerHTML', { set(markup) { template.content = { firstElementChild: new Element() }; template.content.firstElementChild.markup = markup; } });
      return template;
    }
  };
}

test('numbers use compact suffixes, decimal precision and safe scale transitions', () => {
  for (const [value, expected] of [
    [0, '0'], [999, '999'], [1000, '1K'], [1350, '1.35k'], [12345, '12.35k'],
    [999999, '1M'], [1000000, '1M'], [1250000, '1.25M'], [1000000000, '1B'],
    [1000000000000, '1T'], [1000000000000000, '1Q'], [1000000000000000000, '1Qi'],
    [1e33, '1Dc'], [1e36, '1e+36'], [-1350, '-1.35k'], [7.5, '7,5'], [NaN, 'NaN']
  ]) assert.equal(number(value), expected, `${value}`);
  assert.equal(fixed(4.1, 1), '4.1');
  assert.equal(fixed(1350, 1), '1.35k');
});

test('card registry rejects duplicates and delegates only enabled actions', () => {
  const document = root();
  const ui = createUi(document);
  const calls = [];
  const registry = createCardRegistry([{ id: 'items', render: (state, enemy) => calls.push([state, enemy]), action: { selector: '[data-item]', name: 'equip' } }], ui, { equip: button => calls.push(button.id) });
  const state = newGame(0);
  const enemy = currentEnemy(state);
  registry.render(state, enemy);
  const target = document.getElementById('items');
  const button = new Element();
  button.id = '1';
  button.closest = () => button;
  target.insertBefore(button, null);
  target.listeners.click({ target: button });
  button.disabled = true;
  target.listeners.click({ target: button });
  assert.deepEqual(calls, [[state, enemy], '1']);
  assert.throws(() => createCardRegistry([{ id: 'same' }, { id: 'same' }], ui, {}), /Card duplicado: same/);
  assert.throws(() => createCardRegistry([{ id: 'items', action: { selector: 'button', name: 'missing' } }], ui, {}), /Ação não registrada: missing/);
});

test('keyed lists keep unchanged rows and move or remove changed rows', () => {
  const document = root();
  const ui = createUi(document);
  const row = (id, key = id) => ({ id, key, markup: `<div>${id}</div>` });
  ui.list('items', 'item-list', [row('a'), row('b')], '');
  const wrapper = document.getElementById('items').firstElementChild;
  const a = wrapper.children[0];
  const b = wrapper.children[1];
  ui.list('items', 'item-list', [row('b'), row('a')], '');
  assert.deepEqual(wrapper.children, [b, a]);
  ui.list('items', 'item-list', [row('a', 'changed'), row('c')], '');
  assert.notEqual(wrapper.children[0], a);
  assert.equal(wrapper.children[1].dataset.rowKey, 'c');
  assert.equal(wrapper.children.length, 2);
  ui.list('items', 'item-list', [], '<div class="empty">vazio</div>');
  assert.equal(document.getElementById('items').dataset.empty, 'true');
  assert.equal(document.getElementById('items').innerHTML, '<div class="empty">vazio</div>');
  assert.throws(() => ui.list('items', 'item-list', [row('a'), row('a')], ''), /Linhas duplicadas: items/);
});

test('cards and battle render from state and preserve mounted targets', () => {
  const document = root();
  const ui = createUi(document);
  const state = newGame(0);
  state.gold = 1234;
  state.activeTitle = 'Explorador';
  const cards = createCardRegistry(DASHBOARD_CARDS, ui, { buyUpgrade() {}, equipItem() {}, claimContract() {} });
  cards.render(state, currentEnemy(state));
  assert.equal(document.getElementById('gold').textContent, '1.23k');
  assert.equal(document.getElementById('player-title').textContent, 'Explorador');
  assert.equal(document.getElementById('hero-health').textContent, '65 / 65');
  assert.equal(document.getElementById('items').firstElementChild.classList.contains('empty'), true);
  assert.equal(document.getElementById('contracts').firstElementChild.children.length, 3);
  assert.equal(document.getElementById('contracts').firstElementChild.children[0].markup.includes('0 / 1'), true);
  const battle = createBattleView(ui);
  battle.render(state, currentEnemy(state));
  assert.equal(document.getElementById('battle-title').textContent, 'Floresta dos Goblins');
  assert.equal(document.getElementById('horde-dots').innerHTML.match(/<span/g).length, 5);
  assert.equal(document.getElementById('battle-upgrades-notice').hidden, false);
  assert.equal(document.getElementById('battle-skills-notice').hidden, false);
  state.gold = 0;
  battle.render(state, currentEnemy(state));
  assert.equal(document.getElementById('battle-upgrades-notice').hidden, true);
  assert.equal(document.getElementById('battle-skills-notice').hidden, true);
  state.stage = 32;
  battle.render(state, currentEnemy(state));
  assert.equal(document.getElementById('battle-title').textContent, 'Bosque dos Elfos Negros');
  assert.equal(document.getElementById('battlefield').dataset.theme, 'elf');
  assert.equal(escapeHtml('<teste & "ok">'), '&lt;teste &amp; &quot;ok&quot;&gt;');
});

test('large values are compact in cards and battle while identifiers and bars stay numeric', () => {
  const document = root();
  const ui = createUi(document);
  const state = newGame(0);
  state.level = 1350;
  state.heroHp = 1350000;
  state.gold = 1350;
  state.totalKills = 1000000;
  state.enemyHp = 1350000;
  state.log = [{ text: 'Você alcançou o nível 1350!', type: 'level' }];
  const cards = createCardRegistry(DASHBOARD_CARDS, ui, { buyUpgrade() {}, equipItem() {}, claimContract() {} });
  cards.render(state, currentEnemy(state));
  assert.equal(document.getElementById('gold').textContent, '1.35k');
  assert.equal(document.getElementById('kills-stat').textContent, '1M');
  assert.equal(document.getElementById('player-level').textContent, '1.35k');
  assert.equal(document.getElementById('hero-health').textContent.split(' / ')[0], '1.35M');
  assert.ok(document.getElementById('log').innerHTML.includes('nível 1.35k'));
  const battle = createBattleView(ui);
  battle.render(state, currentEnemy(state));
  assert.equal(document.getElementById('enemy-health').textContent.split(' / ')[0], '1.35M');
  assert.ok(document.getElementById('battle-hero-level').textContent.includes('Nível 1.35k'));
  assert.ok(Number.parseFloat(document.getElementById('hero-health-bar').style.width) < 100);
  ui.bar('hero-health-bar', 1350, 1350);
  assert.equal(document.getElementById('hero-health-bar').style.width, '100%');
});

test('scene separates visual timers and resets sprites when an enemy enters', () => {
  const document = root();
  const ui = createUi(document);
  const sprites = [];
  const timers = new Map();
  let nextTimer = 0;
  const scene = createSceneController(ui, {
    sprite: (element, character, state) => sprites.push([character, state]),
    schedule: (callback, duration) => { const id = ++nextTimer; timers.set(id, { callback, duration }); return id; },
    cancel: id => timers.delete(id),
    hidden: () => false
  });
  const state = newGame(0);
  scene.render(state, currentEnemy(state));
  assert.deepEqual(sprites.slice(0, 2), [['goblin', 'walk'], ['hero', 'walk']]);
  assert.equal([...timers.values()][0].duration, 420);
  state.enemyHp--;
  scene.render(state, currentEnemy(state));
  assert.deepEqual(sprites.slice(-4, -2), [['hero', 'attack'], ['goblin', 'hit']]);
  assert.equal(document.getElementById('damage-text').textContent, '−6');
  scene.block();
  assert.equal(sprites.at(-1)[1], 'block');
  assert.equal([...timers.values()][0].duration, 350);
  scene.destroy();
  assert.equal(timers.size, 0);
});

test('all imported browser modules are served and precached, and card IDs exist', async () => {
  const source = async file => readFile(new URL(`../${file}`, import.meta.url), 'utf8');
  const modules = new Set();
  async function visit(file) {
    if (modules.has(file)) return;
    modules.add(file);
    const content = await source(file);
    for (const match of content.matchAll(/from ['"]\.\/([^'"]+\.js)['"]/g)) await visit(match[1]);
  }
  await visit('game.js');
  const [server, worker, html] = await Promise.all([source('server.js'), source('sw.js'), source('index.html')]);
  const version = worker.match(/const CACHE = '([^']+)'/)[1];
  assert.match(version, /^horda-eterna-v\d+$/);
  for (const file of modules) {
    assert.ok(server.includes(`'${file}'`), `${file} não está permitido no servidor`);
    assert.ok(worker.includes(`'./${file}'`), `${file} não está no cache offline`);
  }
  assert.ok(html.includes('href="./styles.css"'));
  assert.ok(worker.includes("'./styles.css'"));
  assert.match(await source('styles.css'), /font-variant-numeric:\s*tabular-nums/);
  for (const card of DASHBOARD_CARDS) assert.ok(html.includes(`id="${card.id}"`), `${card.id} não existe no HTML`);
});

test('Silkscreen regular is served locally and precached in both subsets at weight 500', async () => {
  const source = async file => readFile(new URL(`../${file}`, import.meta.url), 'utf8');
  const [css, worker, server, license] = await Promise.all([source('styles.css'), source('sw.js'), source('server.js'), source('assets/fonts/OFL.txt')]);
  assert.match(css, /font-family:"Silkscreen",monospace/);
  assert.doesNotMatch(css, /Pixelify|pixelify/);
  assert.match(license, /Silkscreen Project Authors/);
  assert.match(server, /assets\\\/\(\?:fonts\\\/\)\?/);
  const fonts = [...css.matchAll(/url\("\.\/(assets\/fonts\/[^"]+\.woff2)"\)/g)].map(match => match[1]);
  assert.deepEqual(fonts.sort(), ['silkscreen-latin-ext.woff2', 'silkscreen-latin.woff2'].map(file => `assets/fonts/${file}`).sort());
  for (const font of fonts) {
    assert.ok(worker.includes(`'./${font}'`), `${font} não está no cache offline`);
    const bytes = await readFile(new URL(`../${font}`, import.meta.url));
    assert.equal(bytes.subarray(0, 4).toString(), 'wOF2');
  }
  assert.match(css, /font-family:"Silkscreen";font-style:normal;font-weight:500/);
  assert.match(css, /\*\{font-weight:500\}/);
  assert.deepEqual([...new Set([...css.matchAll(/font-weight:([^;}]+)/g)].map(match => match[1]))], ['500']);
});
