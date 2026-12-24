const signs = {
  cross: '<path d="M16 3v26M3 16h26M11 8l5-5 5 5M8 11l-5 5 5 5M21 24l-5 5-5-5M24 11l5 5-5 5" fill="none"/>',
  scope:
    '<circle cx="16" cy="16" r="11" fill="none"/><circle cx="16" cy="16" r="3"/><path d="M16 2v7m0 14v7M2 16h7m14 0h7"/>',
  triple: '<path d="M4 23l12-8 12 8M4 15l12-8 12 8M6 29l10-6 10 6" fill="none"/>',
  comet: '<path d="M3 16 8 8l2 6L29 3l-9 17h6l-9 8H8l-5-5Z" fill="none"/><circle cx="12" cy="20" r="4"/>',
  vine: '<path d="M4 28Q20 25 16 11Q13 3 29 4q0 13-12 10M16 22Q2 24 3 10q10 0 13 12Z" fill="none"/>',
  wave: '<path d="M2 9q4-5 9 0t9 0q5-5 10 0M2 16q4-5 9 0t9 0q5-5 10 0M2 23q4-5 9 0t9 0q5-5 10 0" fill="none"/>',
  home: '<path d="M4 12 16 2l12 10v15H19v-9h-6v9H4Z"/><path d="M2 13 16 2l14 11"/>',
  bow: '<path d="M5 4Q28 5 28 27L5 4ZM4 28 27 5M19 5h8v8M4 21v7h7" fill="none"/>',
  gem: '<path d="M3 12 9 4h14l6 8-13 17Z" fill="#38e6ff" stroke="#26638d"/><path d="m3 12 26 0-13 17Z" fill="#0099ef" stroke="none"/><path d="m9 12 7-8 7 8-7 17Z" fill="#80ffff" stroke="none"/><path d="M8 10 11 6h4" stroke="#fff" fill="none"/>',
  heart:
    '<path d="M16 28C9 23 2 17 2 11 2 2 12 1 16 8 20 1 30 2 30 11 30 17 23 23 16 28Z" fill="#ff5966" stroke="#982f46"/><path d="M6 12Q6 7 11 7" fill="none" stroke="#fff"/>',
  pause: '<rect x="6" y="5" width="6" height="22" rx="2"/><rect x="20" y="5" width="6" height="22" rx="2"/>',
  play: '<path d="M8 4Q8 1 12 4L27 14Q30 16 27 18L12 28Q8 31 8 28Z"/>',
  left: '<path d="M21 6 10 16l11 10" stroke-width="5" fill="none"/>',
  right: '<path d="m11 6 11 10-11 10" stroke-width="5" fill="none"/>',
  turn: '<path d="M9 10C-2 12-1 22 16 22S34 12 23 10M10 16l6 6-6 6" fill="none"/>',
  book: '<path d="M16 9Q10 4 3 6v19q7-2 13 2 6-4 13-2V6q-7-2-13 3v18" fill="none"/>',
  leaf: '<path d="M8 24Q-1 8 27 4 28 26 8 24M4 28l15-15" fill="none"/>',
  star: '<path d="m16 2 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z"/>',
  sun: '<circle cx="16" cy="16" r="7"/><path d="M16 2v3m0 22v3M2 16h3m22 0h3M6 6l2 2m16 16 2 2M6 26l2-2M24 8l2-2"/>',
  wing: '<path d="M5 27C1 14 16 13 28 3q0 8-8 13h5q-3 6-12 6l2 3Z"/>',
  shield:
    '<path d="M16 3 4 8C4 19 9 26 16 29 23 26 28 19 28 8Z" fill="none"/><path d="m10 15 5 5 7-9" fill="none"/>',
  bolt: '<path d="M18 2 5 18h10l-2 12 14-18H16Z"/>',
  wind: '<path d="M4 11h15q4-1 3-5t-7 1M3 16h23q5 0 3-6M6 21h12q5 1 2 6t-6-1" fill="none"/>',
  snow: '<path d="M4 16h24M16 4v24M7 7l18 18M7 25 25 7M13 3l3 4 3-4m-6 26 3-4 3 4" fill="none"/>',
  fire: '<path d="M15 2C23 8 16 14 24 10Q35 27 16 29C-1 28 3 14 9 12Q9 20 13 16T15 2Z"/>',
  drop: '<path d="M16 3C3 16 3 28 16 28S29 16 16 3Z"/>',
  split: '<path d="M16 29V3M3 10l13 15 13-15M3 17v-7h7m12 0h7v7M11 8l5-5 5 5" fill="none"/>',
  double: '<path d="M10 29V3L5 8m5-5 5 5m7 21V3l-5 5m5-5 5 5" fill="none"/>',
  pierce: '<path d="M16 29V3l-6 6m6-6 6 6M6 15h20M6 21h20" fill="none"/>',
  bounce: '<path d="M4 25 12 8l10 15 7-13M5 4h15m-5 24h14" fill="none"/>',
};
export function icon(name) {
  return (
    '<svg viewBox="0 0 32 32" fill="currentColor" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    signs[name] +
    '</svg>'
  );
}
