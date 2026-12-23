import { pixelIcon } from './pixel-art.js';

export const icon = (name) => pixelIcon(name);
export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const units = ['', 'K', 'M', 'B', 'T', 'Q', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
const plainNumber = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const compactNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2, useGrouping: false });

export function number(value) {
  if (!Number.isFinite(value)) return plainNumber.format(value);
  const absolute = Math.abs(value);
  if (absolute < 1000 && Math.round(absolute * 10) / 10 < 1000) return plainNumber.format(value);
  let unit = Math.min(Math.floor(Math.log10(absolute) / 3), units.length - 1);
  let scaled = absolute / 1000 ** unit;
  if (Number(compactNumber.format(scaled)) >= 1000 && unit < units.length - 1) {
    unit++;
    scaled /= 1000;
  }
  if (scaled >= 1000) return value.toExponential(2).replace(/\.?0+e/, 'e');
  const formatted = compactNumber.format(scaled);
  const suffix = unit === 1 && formatted.includes('.') ? 'k' : units[unit];
  return `${value < 0 ? '-' : ''}${formatted}${suffix}`;
}

export function fixed(value, digits) {
  return Math.abs(value) >= 1000 ? number(value) : value.toFixed(digits);
}

export const time = (seconds) => {
  if (seconds < 60) return `${Math.floor(seconds)}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}min`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ${Math.floor(seconds % 3600 / 60)}min`;
  return `${Math.floor(seconds / 86400)}d ${Math.floor(seconds % 86400 / 3600)}h`;
};

export function createUi(root = document) {
  const $ = (id) => root.getElementById(id);
  return {
    $,
    text(id, value) {
      const element = $(id);
      if (element.textContent !== String(value)) element.textContent = value;
    },
    bar(id, value, max) {
      const width = `${Math.min(100, Math.max(0, value / max * 100))}%`;
      if ($(id).style.width !== width) $(id).style.width = width;
    },
    html(id, key, markup) {
      const element = $(id);
      if (element.dataset.key === key) return false;
      element.dataset.key = key;
      element.innerHTML = markup;
      return true;
    },
    list(id, className, entries, empty) {
      if (new Set(entries.map(entry => entry.id)).size !== entries.length) throw new Error(`Linhas duplicadas: ${id}`);
      const element = $(id);
      let wrapper = element.firstElementChild;
      if (!entries.length) {
        if (element.dataset.empty !== 'true') {
          element.innerHTML = empty;
          element.dataset.empty = 'true';
        }
        return;
      }
      if (element.dataset.empty === 'true' || !wrapper || !wrapper.classList.contains(className)) {
        element.innerHTML = `<div class="${className}"></div>`;
        wrapper = element.firstElementChild;
        element.dataset.empty = 'false';
      }
      const existing = new Map([...wrapper.children].map(row => [row.dataset.rowKey, row]));
      for (const [index, entry] of entries.entries()) {
        let row = existing.get(entry.id);
        if (!row || row.dataset.rowVersion !== entry.key) {
          const template = root.createElement('template');
          template.innerHTML = entry.markup;
          const next = template.content.firstElementChild;
          next.dataset.rowKey = entry.id;
          next.dataset.rowVersion = entry.key;
          if (row) wrapper.replaceChild(next, row);
          row = next;
        }
        if (wrapper.children[index] !== row) {
          wrapper.insertBefore(row, wrapper.children[index] || null);
        }
        existing.delete(entry.id);
      }
      for (const row of existing.values()) row.remove();
    },
    action(id, selector, handler) {
      $(id).addEventListener('click', event => {
        const button = event.target.closest(selector);
        if (button && !button.disabled && $(id).contains(button)) handler(button);
      });
    }
  };
}

export function createCardRegistry(cards, ui, actions) {
  const definitions = new Map();
  for (const card of cards) {
    if (definitions.has(card.id)) throw new Error(`Card duplicado: ${card.id}`);
    definitions.set(card.id, card);
    if (card.action) {
      if (typeof actions[card.action.name] !== 'function') throw new Error(`Ação não registrada: ${card.action.name}`);
      ui.action(card.id, card.action.selector, button => actions[card.action.name](button));
    }
  }
  return {
    render(state, enemy) {
      for (const card of definitions.values()) card.render(state, enemy, ui);
    }
  };
}
