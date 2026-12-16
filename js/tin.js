// Draws a tea tin as inline SVG, coloured per tea. Saves shipping a dozen product photos.

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v + 255 * amount)));
  const r = ch(n >> 16), g = ch((n >> 8) & 255), b = ch(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

export function tin(tea, { size = 'md' } = {}) {
  const body = tea.color;
  const dark = shade(body, -0.12);
  const light = shade(body, 0.1);
  const words = tea.name.split(' ');
  const line1 = words.slice(0, Math.ceil(words.length / 2)).join(' ');
  const line2 = words.slice(Math.ceil(words.length / 2)).join(' ');
  const id = `g-${tea.slug}-${size}`;

  return `
  <svg class="tin tin-${size}" viewBox="0 0 120 160" role="img" aria-label="${tea.name} tin">
    <defs>
      <linearGradient id="${id}" x1="0" x2="1">
        <stop offset="0" stop-color="${dark}"/>
        <stop offset=".35" stop-color="${light}"/>
        <stop offset="1" stop-color="${dark}"/>
      </linearGradient>
    </defs>
    <ellipse cx="60" cy="150" rx="46" ry="6" fill="rgba(28,38,32,.12)"/>
    <rect x="16" y="28" width="88" height="120" rx="4" fill="url(#${id})"/>
    <rect x="13" y="16" width="94" height="22" rx="4" fill="${dark}"/>
    <rect x="13" y="16" width="94" height="4" rx="2" fill="${light}" opacity=".6"/>
    <rect x="22" y="62" width="76" height="56" fill="#f6f3ea"/>
    <text x="60" y="${line2 ? 86 : 94}" text-anchor="middle" class="tin-name">${line1}</text>
    ${line2 ? `<text x="60" y="100" text-anchor="middle" class="tin-name">${line2}</text>` : ''}
    <line x1="40" x2="80" y1="108" y2="108" stroke="${body}" stroke-width="1"/>
    <text x="60" y="54" text-anchor="middle" class="tin-type" fill="#f6f3ea">${tea.type}</text>
  </svg>`;
}
