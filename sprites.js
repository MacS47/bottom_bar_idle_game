// Optional sprite sheets. Empty animations keep the default Kenney pixel art.
export const SPRITES = {
  hero: { scale: 1, facing: 'right', animations: {} },
  goblin: { scale: 1, facing: 'left', animations: {} },
  elf: { scale: 1, facing: 'left', animations: {} },
  orc: { scale: 1, facing: 'left', animations: {} }
};

export function spriteAnimation(character, state) {
  const sprite = SPRITES[character];
  if (!sprite) return null;
  const animation = sprite.animations[state] || sprite.animations.idle;
  return animation ? { ...sprite, ...animation } : null;
}

export function applySprite(element, character, state) {
  const visual = element.querySelector('.sprite-visual');
  if (!visual) return false;
  const animation = spriteAnimation(character, state);
  const key = animation ? `${character}:${state}:${animation.src}:${animation.row ?? 0}:${animation.frames}:${animation.fps}` : '';
  if (visual.dataset.key === key) return Boolean(animation);
  visual.dataset.key = key;
  if (!animation) {
    element.classList.remove('has-sprite');
    visual.removeAttribute('style');
    return false;
  }
  const { width, height, frames, fps, src, row = 0, sheetHeight = height, scale = 1, facing = 'right', loop = state !== 'death' } = animation;
  if (![width, height, frames, fps].every(value => Number.isFinite(value) && value > 0) || !src) {
    element.classList.remove('has-sprite');
    visual.removeAttribute('style');
    return false;
  }
  visual.style.width = `${width}px`;
  visual.style.height = `${height}px`;
  visual.style.left = '50%';
  visual.style.top = '100%';
  visual.style.transform = `translate(-50%, -100%) scale(${scale})`;
  visual.style.backgroundImage = `url("${src}")`;
  visual.style.backgroundSize = `${width * frames}px ${sheetHeight}px`;
  visual.style.backgroundPosition = `0 ${-row * height}px`;
  visual.style.setProperty('--sprite-distance', `${-width * frames}px`);
  visual.style.animation = `sprite-play ${frames / fps}s steps(${frames}) ${loop ? 'infinite' : '1 forwards'}`;
  const flip = character === 'hero' ? facing === 'left' : facing === 'right';
  visual.style.scale = flip ? '-1 1' : '1 1';
  element.classList.add('has-sprite');
  return true;
}
