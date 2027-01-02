// Igra preko cijelog zaslona. iPhone to ne dopušta web-stranicama, pa se ondje gumbi ne prikazuju
// (igra se može dodati na početni zaslon i tada se otvara bez traka preglednika).
import { t, priPromjeniJezika } from './jezik.js';

const korijen = document.documentElement;
const udji = korijen.requestFullscreen ?? korijen.webkitRequestFullscreen;
const izadji = document.exitFullscreen ?? document.webkitExitFullscreen;
export const mozeCijeliZaslon = !!udji && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? false);
const ukljucen = () => !!(document.fullscreenElement ?? document.webkitFullscreenElement);
export const natpisZaslona = () => (ukljucen() ? t`Izađi iz cijelog zaslona` : t`Cijeli zaslon`);

const gumb = document.getElementById('zaslon');
function osvjezi() {
  gumb.setAttribute('aria-pressed', ukljucen());
  gumb.title = natpisZaslona();
  gumb.setAttribute('aria-label', natpisZaslona());
  for (const b of document.querySelectorAll('[data-zaslon=natpis]')) b.textContent = natpisZaslona();
}
gumb.hidden = !mozeCijeliZaslon;
osvjezi();
priPromjeniJezika(osvjezi);
for (const d of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(d, osvjezi);
document.addEventListener('click', async (e) => {
  if (!e.target.closest('[data-zaslon]')) return;
  try { await (ukljucen() ? izadji.call(document) : udji.call(korijen)); } catch { /* preglednik nije dopustio: igra ostaje kakva jest */ }
});
