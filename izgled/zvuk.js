// Zvukovi poteza, napravljeni u kodu (Web Audio), bez zvučnih datoteka.
import { t, priPromjeniJezika } from './jezik.js';

const SPREMISTE = 'sah-svijeta-zvuk';
let ukljucen = true;
try { ukljucen = localStorage.getItem(SPREMISTE) !== 'ne'; } catch { /* bez spremanja zvuk je uključen */ }
let zvucnik = null;

// Preglednici dopuštaju zvuk tek nakon dodira, a mobitel ga zna i ponovno
// zaustaviti (poziv, druga aplikacija). Zato ga svaki dodir po potrebi budi.
async function probudi() {
  if (!ukljucen) return;
  try {
    zvucnik ??= new (window.AudioContext ?? window.webkitAudioContext)();
    if (zvucnik.state !== 'running') await zvucnik.resume();
  } catch { /* uređaj bez zvuka: igra radi i dalje */ }
}
for (const d of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(d, probudi, true);

// Kratak kucaj: ton koji brzo pada i utihne.
function kucaj(ctx, kad, od, na, trajanje, glasnoca) {
  const ton = ctx.createOscillator();
  const jacina = ctx.createGain();
  ton.type = 'triangle';
  ton.frequency.setValueAtTime(od, kad);
  ton.frequency.exponentialRampToValueAtTime(na, kad + trajanje);
  jacina.gain.setValueAtTime(0.0001, kad);
  jacina.gain.exponentialRampToValueAtTime(glasnoca, kad + 0.006);
  jacina.gain.exponentialRampToValueAtTime(0.0001, kad + trajanje);
  ton.connect(jacina).connect(ctx.destination);
  ton.start(kad);
  ton.stop(kad + trajanje);
}

// Pomak je jedan kucaj, a uzimanje dva, drugi dublji.
export function odsviraj(ctx, uzima, kad = ctx.currentTime) {
  if (!uzima) return kucaj(ctx, kad, 520, 330, 0.09, 0.14);
  kucaj(ctx, kad, 620, 390, 0.08, 0.16);
  kucaj(ctx, kad + 0.09, 330, 170, 0.16, 0.2);
}

export function zvukPoteza(uzima) {
  if (ukljucen && zvucnik?.state === 'running') odsviraj(zvucnik, uzima);
}

const gumb = document.getElementById('zvuk');
function prikaziGumb() {
  gumb.setAttribute('aria-pressed', ukljucen);
  gumb.title = ukljucen ? t`Isključi zvuk` : t`Uključi zvuk`;
}
export const zvukUkljucen = () => ukljucen;
export async function postaviZvuk(da) {
  ukljucen = da;
  prikaziGumb();
  try { localStorage.setItem(SPREMISTE, ukljucen ? 'da' : 'ne'); } catch { /* izbor vrijedi do zatvaranja */ }
  if (!ukljucen) return;
  await probudi();
  zvukPoteza(false); // da se odmah čuje da radi
}
gumb.onclick = () => postaviZvuk(!ukljucen);
prikaziGumb();
priPromjeniJezika(prikaziGumb);
