export const ATLAS = './kenney_micro-roguelike/Tilemap/colored_tilemap_packed.png';

export const PIXEL_TILES = {
  hero: 7, goblin: 11, elf: 15, orc: 28, sword: 70, shield: 107, heart: 102,
  coin: 88, spark: 99, bag: 62, clock: 39, chevron: 73, skull: 25, speed: 90,
  magic: 73, plant: 69, torch: 89
};

export function tileCoordinates(name) {
  const tile = PIXEL_TILES[name];
  return Number.isInteger(tile) ? { x: tile % 16, y: Math.floor(tile / 16) } : null;
}

export function pixelIcon(name, className = 'pixel-icon') {
  return `<span class="${className}" data-pixel="${name}" aria-hidden="true"></span>`;
}
