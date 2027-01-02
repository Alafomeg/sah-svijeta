// Simboli figura, svaki nacrtan u kvadratu 48 × 48. Isti se koriste na karti i kasnije u igri.
import { BOJE } from './tema-ploce.js';

const POSTOLJE = '<path d="M12 43h24l-2-6H14z"/>';
const KOTAC = Array.from({ length: 4 }, (_, i) => `<path d="M24 8V40" transform="rotate(${i * 45} 24 24)"/>`).join('');

export const SIMBOLI = {
  K: `<path d="M22 3h4v4h4v4h-4v6h-4v-6h-4V7h4z"/><path d="M24 16c-3 0-4 3-4 6-8-5-16 2-10 10l4 5h20l4-5c6-8-2-15-10-10 0-3-1-6-4-6z"/><path d="M24 23v10" fill="none"/>${POSTOLJE}`,
  D: `<path d="M14 36 8 16l9 8 2-13 5 11 5-11 2 13 9-8-6 20z"/><circle cx="8" cy="14" r="2.6"/><circle cx="19" cy="9" r="2.6"/><circle cx="29" cy="9" r="2.6"/><circle cx="40" cy="14" r="2.6"/>${POSTOLJE}`,
  T: `<path d="M11 8h6v4h4V8h6v4h4V8h6v9l-4 4v11l3 4H12l3-4V21l-4-4z"/>${POSTOLJE}`,
  L: `<path d="M24 9c9 7 10 16 5 22l2 5H17l2-5c-5-6-4-15 5-22z"/><circle cx="24" cy="6.5" r="2.7"/><path d="M24 16v10M20 20h8" fill="none"/>${POSTOLJE}`,
  S: `<path d="M15 36c0-9 7-11 8-16l-6 4-5 2-3-4 8-11 2-6 4 4c10 1 15 11 12 27z"/><circle cx="20" cy="15" r="1.2" class="oko"/>${POSTOLJE}`,
  // kralj na konju: konj s krunom
  kraljNaKonju: `<g transform="translate(4.8 8.8) scale(.8)"><path d="M15 36c0-9 7-11 8-16l-6 4-5 2-3-4 8-11 2-6 4 4c10 1 15 11 12 27z"/><circle cx="20" cy="15" r="1.2" class="oko"/></g><path d="M13.500 12 11 3l5.500 3.500L20.500.500 24.500 6.500 30 3l-2.500 9z" fill="${BOJE.zlato}"/>${POSTOLJE}`,
  P: `<circle cx="24" cy="14" r="6.5"/><path d="M16 36c0-7 3-10 5-15h6c2 5 5 8 5 15z"/>${POSTOLJE}`,
  // stražar: pješak s kopljem
  G: `<path d="M36 44V12" class="drska"/><path d="m36 2 4.5 11h-9z"/><circle cx="20" cy="14" r="6"/><path d="M12 36c0-7 3-10 5-15h6l3 4 10-1v4l-9 2 1 6z"/><path d="M8 43h24l-2-6H10z"/>`,
  // kočija: drveni kotač
  O: `<g class="kotac-rub"><circle cx="24" cy="24" r="17"/>${KOTAC}</g><g class="kotac"><circle cx="24" cy="24" r="17"/>${KOTAC}</g><circle cx="24" cy="24" r="4.5"/>`,
  // slon, gleda ulijevo
  N: `<path d="M6 40c-2-9-1-17 3-22 4-6 10-7 15-4 10-2 19 2 19 13v14h-8v-9h-6v9h-8V31c-3 1-6 0-8-2-1 4 0 7-1 11z"/><path d="M20 16c7 1 8 10 1 13-4-3-5-10-1-13z"/><circle cx="12.5" cy="20" r="1.3" class="oko"/>`,
  // deva s dvije grbe, gleda ulijevo
  E: `<path d="m4 13 7-4 5 2c2 5 1 10 4 11 2-1 2-9 5.500-9s3 6 5.500 6 2-6 5-6c4 0 6 7 6 13l1 16h-5l-2-12H25l-1 12h-5l-1-13c-5-1-7-6-7-12l-6 1z"/><circle cx="11.500" cy="12.500" r="1.100" class="oko"/>`,
  // brod s jedrom
  B: `<path d="M24 4v29" class="drska"/><path d="M26 6c9 5 12 14 11 22H26z"/><path d="M22 10c-6 5-10 11-11 18h11z"/><path d="M5 32h38l-6 10H12z"/>`,
};

export const STIL_SIMBOLA = `
.simbol{fill:${BOJE.figura};stroke:${BOJE.crta};stroke-width:1.7;stroke-linejoin:round;stroke-linecap:round}
.simbol.kraljevski{fill:${BOJE.kralj}}
.simbol .oko{fill:${BOJE.crta};stroke:none}
.simbol .drska{fill:none;stroke:${BOJE.crta};stroke-width:3.4}
.simbol .kotac-rub{fill:none;stroke:${BOJE.crta};stroke-width:7.5}
.simbol .kotac{fill:none;stroke:${BOJE.drvo};stroke-width:4}`;
