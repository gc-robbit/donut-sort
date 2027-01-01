/**
 * Shared inline SVG sprite sheet for all 8 donut flavors.
 * Rendered once per document; `.donut.color-N` references `#donut-N` via `<use>`.
 */
const ICING_COLORS = [
  '#ff8fb1', // 0 strawberry
  '#7ec8ff', // 1 blueberry
  '#8fd694', // 2 pistachio
  '#ffd166', // 3 lemon
  '#b39ddb', // 4 lavender
  '#ff9f68', // 5 orange
  '#4dd0c1', // 6 mint
  '#c98a5b', // 7 cocoa
];

/** Distinct topping geometries so flavors stay readable without color. */
const TOPPINGS = [
  // 0: white diagonal sprinkles
  `<g stroke="#fffdf9" stroke-width="3.6" stroke-linecap="round">
    <path d="m20 21 6-6"/><path d="m36 15 6 6"/><path d="m52 22 6-6"/>
    <path d="m68 15 6 6"/><path d="m84 21 6-6"/><path d="m100 15 6 6"/>
  </g>`,
  // 1: golden berries
  `<g fill="#ffe08a" stroke="#e5a94a" stroke-width="0.8">
    <circle cx="22" cy="17" r="3"/><circle cx="40" cy="23" r="3"/><circle cx="56" cy="14" r="3"/>
    <circle cx="72" cy="22" r="3"/><circle cx="90" cy="16" r="3"/><circle cx="104" cy="23" r="2.6"/>
  </g>`,
  // 2: cocoa drizzle
  `<g fill="none" stroke="#5c3420" stroke-width="2.8" stroke-linecap="round">
    <path d="M10 14 Q20 22 30 14 T50 14 T70 14 T90 14 T110 14"/>
    <path d="M16 22 Q26 28 36 21 T56 21 T76 21 T96 21"/>
  </g>`,
  // 3: sugar sparkles
  `<g fill="#fffdf9">
    <path d="m22 11 2 4 4 2-4 2-2 4-2-4-4-2 4-2Z"/><path d="m44 19 1.8 3.6 3.6 1.8-3.6 1.8-1.8 3.6-1.8-3.6-3.6-1.8 3.6-1.8Z"/>
    <path d="m66 11 2 4 4 2-4 2-2 4-2-4-4-2 4-2Z"/><path d="m88 19 1.8 3.6 3.6 1.8-3.6 1.8-1.8 3.6-1.8-3.6-3.6-1.8 3.6-1.8Z"/>
  </g>`,
  // 4: cream flecks
  `<g fill="#fff7e8">
    <ellipse cx="24" cy="18" rx="4" ry="2.2" transform="rotate(-25 24 18)"/>
    <ellipse cx="43" cy="14" rx="3.5" ry="2" transform="rotate(30 43 14)"/>
    <ellipse cx="60" cy="22" rx="4" ry="2.2" transform="rotate(-15 60 22)"/>
    <ellipse cx="78" cy="15" rx="3.5" ry="2" transform="rotate(25 78 15)"/>
    <ellipse cx="97" cy="21" rx="4" ry="2.2" transform="rotate(-30 97 21)"/>
  </g>`,
  // 5: cocoa chunks
  `<g fill="#5e341e">
    <rect x="19" y="13" width="7" height="5" rx="1.5" transform="rotate(12 22 15)"/>
    <rect x="39" y="19" width="7" height="5" rx="1.5" transform="rotate(-18 42 21)"/>
    <rect x="58" y="12" width="7" height="5" rx="1.5" transform="rotate(20 61 14)"/>
    <rect x="78" y="19" width="7" height="5" rx="1.5" transform="rotate(-10 81 21)"/>
    <rect x="98" y="13" width="7" height="5" rx="1.5" transform="rotate(15 101 15)"/>
  </g>`,
  // 6: rainbow sprinkles
  `<g stroke-width="3.4" stroke-linecap="round">
    <path d="m18 21 6-5" stroke="#ff8fb1"/><path d="m34 14 6 6" stroke="#fff2a6"/>
    <path d="m50 21 6-5" stroke="#ffffff"/><path d="m66 14 6 6" stroke="#ff8fb1"/>
    <path d="m82 21 6-5" stroke="#fff2a6"/><path d="m98 15 6 5" stroke="#ffffff"/>
  </g>`,
  // 7: cream drizzle
  `<g fill="none" stroke="#fff5e1" stroke-width="2.8" stroke-linecap="round">
    <path d="M10 15 Q20 22 30 15 T50 15 T70 15 T90 15 T110 15"/>
    <path d="M16 23 Q26 29 36 22 T56 22 T76 22 T96 22"/>
  </g>`,
];

const ICING_PATH = 'M6 21 C6 10 22 5 60 5 C98 5 114 10 114 21 C114 27 107 30 101 27 C95 24 89 31 82 29 C75 27 69 22 62 26 C55 30 48 30 42 26 C35 22 28 29 21 27 C14 25 6 27 6 21 Z';

export function renderDonutSprites(): string {
  const symbols = ICING_COLORS.map((icing, index) => `
      <symbol id="donut-${index}" viewBox="0 0 120 48">
        <use href="#donut-base"/>
        <use href="#donut-icing" fill="${icing}"/>
        <g clip-path="url(#donut-icing-clip)">${TOPPINGS[index]}</g>
        <path d="M18 13 C32 8 54 7 70 8" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="3" stroke-linecap="round"/>
      </symbol>`).join('');

  return `<svg class="donut-sprites" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="donut-dough" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#f9d8a7"/>
        <stop offset="100%" stop-color="#e3ab6d"/>
      </linearGradient>
      <path id="donut-icing" d="${ICING_PATH}"/>
      <clipPath id="donut-icing-clip"><path d="${ICING_PATH}"/></clipPath>
      <g id="donut-base">
        <rect x="2" y="3" width="116" height="42" rx="21" fill="url(#donut-dough)" stroke="#a66b3a" stroke-width="2.4"/>
        <ellipse cx="60" cy="42" rx="50" ry="2.5" fill="rgba(150,90,45,0.16)"/>
      </g>
      <symbol id="donut-hidden" viewBox="0 0 120 48">
        <use href="#donut-base"/>
        <use href="#donut-icing" fill="#ddd1c8"/>
        <path d="M18 13 C32 8 54 7 70 8" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="3" stroke-linecap="round"/>
        <g clip-path="url(#donut-icing-clip)" fill="rgba(255,255,255,0.22)">
          <ellipse cx="30" cy="18" rx="16" ry="7"/>
          <ellipse cx="72" cy="14" rx="18" ry="6"/>
          <ellipse cx="96" cy="22" rx="12" ry="5"/>
        </g>
      </symbol>
      ${symbols}
    </defs>
  </svg>`;
}
