// Hand-drawn SVG portraits for the hero and every ash-creature.
// Pure string builders: no image files, no network, crisp at any size.

function eyes(x1, x2, y, r, color) {
  return `<circle cx="${x1}" cy="${y}" r="${r}" fill="${color}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${color}"/>
    <circle cx="${x1 + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.38}" fill="#fff8e6"/>
    <circle cx="${x2 + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.38}" fill="#fff8e6"/>`;
}

export function heroArt() {
  return `<svg viewBox="0 0 200 230" class="portrait" role="img" aria-label="The Lantern-Keeper">
  <defs><radialGradient id="hg" cx="50%" cy="38%"><stop offset="0%" stop-color="#ffe9b0"/><stop offset="100%" stop-color="#f2a541" stop-opacity="0"/></radialGradient></defs>
  <circle cx="100" cy="105" r="92" fill="url(#hg)" opacity=".55"/>
  <path d="M100 30 L138 78 L146 205 L54 205 L62 78 Z" fill="#2e4a6b"/>
  <path d="M100 30 L138 78 L132 205 L100 205 Z" fill="#3a5d84"/>
  <path d="M62 78 L100 112 L138 78 L128 62 L100 88 L72 62 Z" fill="#f2a541"/>
  <circle cx="100" cy="58" r="26" fill="#f4c99b"/>
  <path d="M72 58 a28 28 0 0 1 56 0 l4 -18 a34 20 0 0 0 -64 0 Z" fill="#22344d"/>
  <path d="M66 44 q34 -26 68 0 l-6 -16 q-28 -14 -56 0 Z" fill="#f2a541"/>
  ${eyes(90, 110, 60, 3.4, "#2b1c10")}
  <path d="M92 74 q8 5 16 0" stroke="#8a5a33" stroke-width="3" fill="none" stroke-linecap="round"/>
  <rect x="140" y="104" width="30" height="42" rx="7" fill="#22344d" stroke="#f2a541" stroke-width="3"/>
  <circle cx="155" cy="125" r="11" fill="#ffd166"/><circle cx="155" cy="125" r="5" fill="#fff3d6"/>
  <path d="M146 104 q9 -16 18 0" stroke="#f2a541" stroke-width="4" fill="none"/>
  <path d="M128 118 q16 2 20 10" stroke="#f4c99b" stroke-width="9" fill="none" stroke-linecap="round"/>
  <path d="M70 120 q-14 26 -6 52" stroke="#2e4a6b" stroke-width="13" fill="none" stroke-linecap="round"/>
  <rect x="82" y="150" width="36" height="8" rx="4" fill="#f2a541"/>
  </svg>`;
}

const SHAPES = {
  moth: (h) => `
    <ellipse cx="52" cy="86" rx="46" ry="66" fill="hsl(${h} 62% 72%)" transform="rotate(-24 52 86)"/>
    <ellipse cx="148" cy="86" rx="46" ry="66" fill="hsl(${h} 62% 62%)" transform="rotate(24 148 86)"/>
    <circle cx="48" cy="70" r="13" fill="hsl(${h} 80% 42%)"/><circle cx="152" cy="70" r="13" fill="hsl(${h} 80% 42%)"/>
    <ellipse cx="100" cy="118" rx="27" ry="58" fill="hsl(${h} 45% 34%)"/>
    <path d="M84 66 q-20 -34 -38 -40 M116 66 q20 -34 38 -40" stroke="hsl(${h} 50% 30%)" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${eyes(90, 110, 88, 6, "#ffd166")}
    <path d="M88 118 h24 M86 136 h28 M88 154 h24" stroke="hsl(${h} 70% 60%)" stroke-width="5" stroke-linecap="round"/>`,
  imp: (h) => `
    <path d="M62 60 L40 18 L84 40 Z" fill="hsl(${h} 85% 45%)"/><path d="M138 60 L160 18 L116 40 Z" fill="hsl(${h} 85% 45%)"/>
    <ellipse cx="100" cy="122" rx="52" ry="66" fill="hsl(${h} 78% 50%)"/>
    <ellipse cx="100" cy="148" rx="30" ry="38" fill="hsl(${h} 90% 68%)"/>
    ${eyes(82, 118, 96, 7, "#2b0f08")}
    <path d="M76 128 q24 18 48 0 l-8 14 l-8 -10 l-8 12 l-8 -12 l-8 10 Z" fill="#fff3d6"/>
    <path d="M52 128 q-30 10 -34 40 M148 128 q30 10 34 40" stroke="hsl(${h} 78% 44%)" stroke-width="13" fill="none" stroke-linecap="round"/>
    <path d="M100 44 q6 -22 22 -26 q-4 16 -12 24 q10 0 16 8 q-14 8 -26 -6Z" fill="#ffd166"/>`,
  golem: (h) => `
    <rect x="34" y="66" width="132" height="122" rx="16" fill="hsl(${h} 26% 38%)"/>
    <rect x="34" y="66" width="132" height="26" rx="12" fill="hsl(${h} 34% 50%)"/>
    <rect x="48" y="104" width="18" height="72" fill="#c94f38"/><rect x="72" y="104" width="14" height="72" fill="#e9b44c"/>
    <rect x="92" y="104" width="18" height="72" fill="#3f7f8c"/><rect x="116" y="104" width="14" height="72" fill="#7a4f9d"/>
    <rect x="136" y="104" width="16" height="72" fill="#c94f38"/>
    ${eyes(78, 122, 80, 6, "#ffd166")}
    <rect x="8" y="92" width="30" height="84" rx="13" fill="hsl(${h} 26% 32%)"/>
    <rect x="162" y="92" width="30" height="84" rx="13" fill="hsl(${h} 26% 32%)"/>
    <path d="M60 40 h80 l-8 26 h-64 Z" fill="hsl(${h} 30% 46%)"/>`,
  wraith: (h) => `
    <path d="M100 22 q52 22 50 84 q-1 44 -14 76 l-14 -22 l-12 26 l-12 -24 l-12 24 l-12 -26 l-14 22 q-13 -32 -14 -76 q-2 -62 54 -84Z" fill="hsl(${h} 45% 66%)" opacity=".94"/>
    <path d="M100 22 q52 22 50 84 q-1 30 -8 56 q-30 -18 -42 -52 q-12 34 -42 52 q-7 -26 -8 -56 q-2 -62 50 -84Z" fill="hsl(${h} 52% 78%)"/>
    ${eyes(82, 118, 92, 8, "#241038")}
    <ellipse cx="100" cy="126" rx="11" ry="17" fill="#241038"/>
    <path d="M52 118 q-26 16 -30 42 M148 118 q26 16 30 42" stroke="hsl(${h} 45% 60%)" stroke-width="12" fill="none" stroke-linecap="round"/>
    <rect x="86" y="150" width="28" height="20" rx="3" fill="#fff3d6" transform="rotate(-8 100 160)"/>`,
  hound: (h) => `
    <ellipse cx="100" cy="138" rx="62" ry="44" fill="hsl(${h} 30% 40%)"/>
    <circle cx="146" cy="92" r="38" fill="hsl(${h} 32% 48%)"/>
    <path d="M122 66 L104 24 L142 48 Z" fill="hsl(${h} 30% 34%)"/><path d="M158 60 L160 16 L182 50 Z" fill="hsl(${h} 30% 34%)"/>
    <path d="M168 104 q26 4 24 20 q-2 14 -26 12 Z" fill="hsl(${h} 28% 36%)"/>
    <circle cx="190" cy="116" r="6" fill="#1c1410"/>
    ${eyes(140, 164, 88, 5.5, "#ffd166")}
    <path d="M158 128 l5 12 l6 -11 l6 11 l5 -12" stroke="#fff3d6" stroke-width="4" fill="none"/>
    <path d="M44 122 q-30 -22 -24 -52 q20 8 30 34Z" fill="hsl(${h} 34% 52%)"/>
    <rect x="58" y="168" width="15" height="38" rx="7" fill="hsl(${h} 30% 34%)"/>
    <rect x="122" y="168" width="15" height="38" rx="7" fill="hsl(${h} 30% 34%)"/>
    <path d="M76 108 q10 -14 24 -12 M104 104 q12 -12 26 -8" stroke="#ffb703" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  knight: (h) => `
    <path d="M100 14 q14 30 4 52 l-16 0 q-6 -28 12 -52Z" fill="hsl(${h} 80% 52%)"/>
    <path d="M58 62 a42 40 0 0 1 84 0 l0 34 q-42 20 -84 0Z" fill="hsl(${h} 14% 30%)"/>
    <rect x="66" y="76" width="68" height="10" rx="5" fill="#ffd166"/>
    <path d="M52 112 h96 l10 84 h-116Z" fill="hsl(${h} 16% 36%)"/>
    <path d="M100 112 v84 M52 142 h106" stroke="hsl(${h} 70% 50%)" stroke-width="6"/>
    <path d="M158 108 l30 66 l-40 26 l-16 -44Z" fill="hsl(${h} 20% 44%)" stroke="#ffd166" stroke-width="4"/>
    <path d="M44 116 L14 178" stroke="#d9dee6" stroke-width="9" stroke-linecap="round"/>
    <path d="M30 148 l20 8" stroke="#f2a541" stroke-width="7" stroke-linecap="round"/>`,
  serpent: (h) => `
    <path d="M40 196 q60 -26 118 -8 q26 8 14 20 q-12 12 -58 6 q-58 -8 -74 -18Z" fill="hsl(${h} 48% 36%)"/>
    <path d="M64 188 q-6 -70 30 -104 q30 -28 58 -14" stroke="hsl(${h} 52% 44%)" stroke-width="30" fill="none" stroke-linecap="round"/>
    <ellipse cx="158" cy="70" rx="30" ry="24" fill="hsl(${h} 52% 50%)" transform="rotate(18 158 70)"/>
    ${eyes(150, 172, 62, 5.5, "#ffd166")}
    <path d="M182 82 q18 4 24 -6 M206 76 l8 -8 M206 76 l10 2" stroke="#e63946" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M76 150 q16 8 30 2 M84 118 q16 8 30 0 M102 88 q14 6 28 -2" stroke="hsl(${h} 70% 68%)" stroke-width="6" fill="none" stroke-linecap="round"/>
    <rect x="52" y="96" width="16" height="44" rx="3" fill="#e63946" transform="rotate(14 60 118)"/>`,
  librarian: (h) => `
    <path d="M100 26 L150 84 L160 208 L40 208 L50 84 Z" fill="hsl(${h} 38% 26%)"/>
    <path d="M100 26 L150 84 L144 208 L100 208 Z" fill="hsl(${h} 42% 34%)"/>
    <circle cx="100" cy="66" r="30" fill="#e8e0f0"/>
    <path d="M68 62 a32 32 0 0 1 64 0 l6 -24 a40 24 0 0 0 -76 0Z" fill="#d8d2e8"/>
    <circle cx="88" cy="68" r="11" fill="none" stroke="#ffd166" stroke-width="3.5"/>
    <circle cx="114" cy="68" r="11" fill="none" stroke="#ffd166" stroke-width="3.5"/>
    <path d="M99 68 h4" stroke="#ffd166" stroke-width="3.5"/>
    ${eyes(88, 114, 68, 3.6, "#3a1450")}
    <path d="M90 88 q10 -5 20 0" stroke="#7a4f9d" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <rect x="126" y="118" width="52" height="66" rx="6" fill="#5b2a86" transform="rotate(8 152 151)"/>
    <rect x="134" y="126" width="36" height="50" rx="3" fill="#fff3d6" transform="rotate(8 152 151)"/>
    <circle cx="152" cy="146" r="9" fill="none" stroke="#e63946" stroke-width="3.5"/>
    <path d="M58 124 q-22 30 -14 62" stroke="hsl(${h} 38% 30%)" stroke-width="14" fill="none" stroke-linecap="round"/>
    <path d="M76 116 h48" stroke="#ffd166" stroke-width="6" stroke-linecap="round"/>`,
};

export function enemyArt(enemy) {
  const draw = SHAPES[enemy.shape] || SHAPES.imp;
  return `<svg viewBox="0 0 200 220" class="portrait" role="img" aria-label="${enemy.name}">
    <ellipse cx="100" cy="206" rx="66" ry="11" fill="#000" opacity=".35"/>${draw(enemy.hue)}</svg>`;
}

export function cardArt(card) {
  return `<svg viewBox="0 0 120 74" class="card-art" aria-hidden="true">
    <rect width="120" height="74" fill="hsl(${card.hue} 55% 26%)"/>
    <circle cx="60" cy="40" r="30" fill="hsl(${card.hue} 85% 55%)" opacity=".5"/>
    <circle cx="60" cy="40" r="19" fill="hsl(${card.hue} 90% 66%)" opacity=".65"/>
    <path d="M0 74 L34 34 L58 58 L84 26 L120 74 Z" fill="hsl(${card.hue} 60% 18%)" opacity=".8"/>
    <text x="60" y="52" text-anchor="middle" font-size="30">${card.icon}</text></svg>`;
}
