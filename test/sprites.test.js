import test from 'node:test';
import assert from 'node:assert/strict';
import { SPRITES, spriteAnimation, applySprite } from '../sprites.js';

function element() {
  const style = { setProperty(key, value) { this[key] = value; } };
  return { querySelector: () => ({ style, dataset: {}, removeAttribute() { delete style.backgroundImage; } }), classList: { add() {}, remove() {} } };
}

test('all characters keep the default pixel art when optional animations are absent', () => {
  for (const character of ['hero', 'goblin', 'elf', 'orc']) {
    assert.equal(spriteAnimation(character, 'attack'), null);
    assert.equal(applySprite(element(), character, 'attack'), false);
  }
  assert.equal(spriteAnimation('unknown', 'idle'), null);
});

test('sprite adapter uses state animations, frame geometry and facing', () => {
  const character = 'hero';
  const previous = SPRITES[character].animations;
  SPRITES[character].animations = { idle: { src: './assets/hero.png', width: 32, height: 40, frames: 4, fps: 8, sheetHeight: 80 } };
  try {
    const target = element();
    assert.equal(applySprite(target, character, 'walk'), true);
    assert.equal(target.querySelector().style.backgroundImage, 'url("./assets/hero.png")');
    assert.equal(target.querySelector().style.backgroundSize, '128px 80px');
    assert.equal(target.querySelector().style['--sprite-distance'], '-128px');
    assert.equal(target.querySelector().style.animation, 'sprite-play 0.5s steps(4) infinite');
    assert.equal(target.querySelector().style.scale, '1 1');
    SPRITES[character].animations.idle.facing = 'left';
    delete target.querySelector().dataset.key;
    applySprite(target, character, 'idle');
    assert.equal(target.querySelector().style.scale, '-1 1');
  } finally { SPRITES[character].animations = previous; }
});
