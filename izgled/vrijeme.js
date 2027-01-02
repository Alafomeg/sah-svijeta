// Izbor vremena i natpisi satova. Koriste ih Classic Chess i Nation War.
import { VREMENA } from '../igra/vremena.js';
import { t } from './jezik.js';

const natpisVremena = ([sekundi, dodatak]) => (sekundi < 60 ? `${sekundi} ${t`sek`}` : dodatak ? `${sekundi / 60}` : `${sekundi / 60} min`) + (dodatak ? ` + ${dodatak}` : '');

export const izborVremena = (odabrano) => `${Object.entries(VREMENA).map(([vrsta, popis]) => `<h3>${vrsta}</h3><div class="vremena" role="group" aria-label="${vrsta}">${popis.map((v) => `<button type="button" data-vrijeme="${v}" aria-pressed="${String(v) === String(odabrano)}">${natpisVremena(v)}</button>`).join('')}</div>`).join('')}
    <p class="tiho">${t`Prvi broj su minute za svakog igrača, a drugi sekunde koje dobiva nakon svakog poteza.`}</p>`;

export function pripremiIzborVremena(mjesto, odaberi) {
  const svi = mjesto.querySelectorAll('[data-vrijeme]');
  for (const b of svi) b.onclick = () => {
    odaberi(b.dataset.vrijeme.split(',').map(Number));
    for (const y of svi) y.setAttribute('aria-pressed', y === b);
  };
}

export function natpisSata(ms) {
  if (ms < 10000) return (Math.ceil(ms / 100) / 10).toFixed(1);
  const n = Math.ceil(ms / 1000);
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
}

// Računalo s potezom malo pričeka, da igrač stigne najaviti svoj. Bez puno vremena čeka kraće.
export const cekanjeRacunala = (ostalo) => Math.min(2000, ostalo / 40) * (0.5 + Math.random() / 2);
