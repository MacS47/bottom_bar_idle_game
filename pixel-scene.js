import { ATLAS, PIXEL_TILES } from './pixel-art.js';

const palettes = {
  goblin: { sky: '#11162b', horizon: '#233d35', back: '#263d44', middle: '#1e3339', front: '#17282b', grass: '#83ba53', grassDark: '#426d3c', earth: '#282a30' },
  elf: { sky: '#15132b', horizon: '#34274a', back: '#3c3559', middle: '#2a2540', front: '#201e33', grass: '#9274c8', grassDark: '#594981', earth: '#282438' },
  orc: { sky: '#151528', horizon: '#392c39', back: '#443749', middle: '#302636', front: '#241e2b', grass: '#b0b765', grassDark: '#647247', earth: '#30272e' }
};

const hash = (value) => {
  const n = Math.sin(value * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
};

function mountain(context, width, base, height, color, offset, seed) {
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(-8, base);
  for (let x = -8; x <= width + 8; x += 4) {
    const point = Math.floor((x + offset) / 24);
    const rise = hash(point + seed) * height;
    const y = Math.round((base - rise) / 3) * 3;
    context.lineTo(x, y);
    context.lineTo(x + 4, y);
  }
  context.lineTo(width + 8, base);
  context.closePath();
  context.fill();
}

function tile(context, atlas, name, x, y, size = 8) {
  if (!atlas.complete || !atlas.naturalWidth) return;
  const index = PIXEL_TILES[name];
  context.drawImage(atlas, index % 16 * 8, Math.floor(index / 16) * 8, 8, 8, Math.round(x), Math.round(y), size, size);
}

export function startPixelScene(canvas, container) {
  const context = canvas.getContext('2d');
  if (!context) return () => {};
  const atlas = new Image();
  atlas.src = ATLAS;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let width = 0;
  let height = 0;
  let last = 0;
  let distance = 0;
  let theme = 'goblin';

  function resize() {
    width = Math.max(120, Math.round(container.clientWidth / 3));
    height = Math.max(85, Math.round(container.clientHeight / 3));
    canvas.width = width;
    canvas.height = height;
    context.imageSmoothingEnabled = false;
  }

  function draw(time) {
    if (document.hidden) { frame = requestAnimationFrame(draw); return; }
    if (last && !motion.matches) distance += Math.min(0.05, (time - last) / 1000) * (container.dataset.mode === 'farm' ? 3 : 7);
    last = time;
    theme = container.dataset.theme || 'goblin';
    const p = palettes[theme] || palettes.goblin;
    context.clearRect(0, 0, width, height);
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, p.sky);
    sky.addColorStop(1, p.horizon);
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);
    for (let i = 0; i < 25; i++) {
      const x = Math.floor(hash(i + 1) * width);
      const y = Math.floor(hash(i + 60) * height * 0.6);
      context.fillStyle = i % 4 === 0 ? '#e4d88c' : '#7e8b99';
      context.fillRect(x, y, 1, 1);
    }
    const moonX = Math.round(width * 0.51);
    const moonY = Math.round(height * 0.23);
    context.fillStyle = '#f3d97d';
    for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) {
      if (x * x + y * y <= 45 && (x - 3) * (x - 3) + (y + 2) * (y + 2) > 36) context.fillRect(moonX + x, moonY + y, 1, 1);
    }
    const ground = height - Math.round(Math.min(34, height * 0.28));
    mountain(context, width, ground - 5, 24, p.back, distance * 0.15, 2);
    mountain(context, width, ground - 1, 18, p.middle, distance * 0.4, 8);
    mountain(context, width, ground + 5, 13, p.front, distance * 0.8, 18);
    context.fillStyle = p.earth;
    context.fillRect(0, ground, width, height - ground);
    for (let x = -8; x < width + 8; x += 4) {
      const rise = hash(x + 91) > 0.5 ? 1 : 0;
      context.fillStyle = p.grassDark;
      context.fillRect(x - Math.floor(distance % 4), ground - 2 + rise, 4, 5);
      context.fillStyle = p.grass;
      context.fillRect(x - Math.floor(distance % 4), ground - 3 + rise, 4, 2);
      if (hash(x + 91) > 0.7) context.fillRect(x - Math.floor(distance % 4) + 2, ground - 5 + rise, 1, 3);
    }
    for (let i = 0; i < 8; i++) {
      const x = Math.floor(hash(i + 140) * width);
      context.fillStyle = i % 2 ? '#34413b' : '#263332';
      context.fillRect(x, ground + 2 + i % 3, 2, 1);
    }
    for (const position of [0.09, 0.91]) {
      const x = Math.round(width * position);
      context.fillStyle = '#543b31';
      context.fillRect(x, ground - 10, 2, 11);
      tile(context, atlas, 'torch', x - 3, ground - 17, 8);
    }
    for (const position of [0.18, 0.78]) tile(context, atlas, 'plant', Math.round(width * position), ground - 8, 8);
    frame = requestAnimationFrame(draw);
  }

  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  atlas.addEventListener('load', () => { if (!frame) frame = requestAnimationFrame(draw); });
  frame = requestAnimationFrame(draw);
  return () => { cancelAnimationFrame(frame); observer.disconnect(); };
}
