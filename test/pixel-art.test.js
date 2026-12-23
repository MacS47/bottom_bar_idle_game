import test from 'node:test';
import assert from 'node:assert/strict';
import { PIXEL_TILES, tileCoordinates, pixelIcon } from '../pixel-art.js';

test('all displayed pixel tiles are within the Kenney packed atlas', () => {
  for (const name of Object.keys(PIXEL_TILES)) {
    const position = tileCoordinates(name);
    assert.ok(position.x >= 0 && position.x < 16);
    assert.ok(position.y >= 0 && position.y < 10);
  }
  assert.deepEqual(tileCoordinates('hero'), { x: 7, y: 0 });
  assert.deepEqual(tileCoordinates('goblin'), { x: 11, y: 0 });
  assert.equal(tileCoordinates('missing'), null);
});

test('pixel icons do not depend on SVG markup', () => {
  assert.equal(pixelIcon('sword'), '<span class="pixel-icon" data-pixel="sword" aria-hidden="true"></span>');
  assert.equal(pixelIcon('hero', 'pixel-tile'), '<span class="pixel-tile" data-pixel="hero" aria-hidden="true"></span>');
});
