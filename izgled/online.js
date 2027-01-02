// Online igra: ulazak u sobu, čekaonica i praćenje onoga što šalje server.
import { VRSTE_KARTE, vrsteZa, kartaZa, ponudjeniNarodi, mozeOdabrati, sastavi, NAJMANJE_IGRACA, NAJVISE_IGRACA } from '../igra/podaci/karte.js';
import { nazivPolja } from '../igra/pravila.js';
import { valjaneSekunde, PORUKA_SEKUNDE, NAJMANJE_SEKUNDI, NAJVISE_SEKUNDI } from '../igra/zajednicko.js';
import { $, cisti, cekaj, igra, postaviPlocu, crtajFigure, crtajPanel, poruka, gumbi, prozor, zatvoriProzor, pitajPromociju, pokreniSat, zaustaviSat, biraj, prekiniBiranje, pokaziVojsku, prikaziKrug, narod, narodIme, nazivFigure, tekstKraja, mojIgrac } from './prikaz.js';
import { t, prevedi } from './jezik.js';
import { IME_IGRE } from '../igra/ime.js';

const SPREMISTE = 'sah-svijeta-soba';
const imeIgraca = (y) => (y.racunalo ? y.ime.replace('Računalo', prevedi('Računalo')) : y.ime);
let veza = null; // { kod, kljuc, prekid, natrag }

async function zovi(radnja, podaci = {}) {
  let o;
  try {
    o = await fetch(`/api/${radnja}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...podaci, ...(veza && { kod: veza.kod, kljuc: veza.kljuc }) }) });
  } catch { throw new Error(t`Nema veze sa serverom.`); }
  const x = await o.json().catch(() => ({}));
  if (!o.ok) throw new Error(prevedi(x.greska ?? 'Greška na serveru.'));
  return x;
}

const spremljenaSoba = () => {
  try { return JSON.parse(localStorage.getItem(SPREMISTE)); } catch { return null; }
};
export const imaSobu = (kod) => {
  const x = spremljenaSoba();
  return x && (!kod || x.kod === kod) ? x : null;
};

// ---------- ulazak ----------

// Vraća false ako se igrač predomislio.
export async function udjiUSobu(natrag, zadaniKod = '') {
  let ime = localStorage.getItem('sah-svijeta-ime') ?? '';
  let kod = zadaniKod;
  let greska = '';
  for (;;) {
    const d = $('prozor');
    const odgovor = await prozor(`<h2>${t`Online igra`}</h2>
      <label>${t`Tvoje ime`} <input id="ime" maxlength="20" autocomplete="nickname" value="${cisti(ime)}"></label>
      ${zadaniKod ? '' : `<button class="glavni" data-vrijednost="nova">${t`Napravi novu sobu`}</button><p class="tiho sredina">${t`ili uđi u prijateljevu`}</p>`}
      <label>${t`Kod sobe`} <input id="kod" maxlength="5" autocapitalize="characters" autocomplete="off" value="${cisti(kod)}"></label>
      <button class="${zadaniKod ? 'glavni' : 'sirok'}" data-vrijednost="udji">${t`Uđi u sobu`}</button>
      <p class="greska" role="alert">${cisti(greska)}</p>
      <button class="sirok" data-vrijednost="">${t`Natrag`}</button>`);
    if (!odgovor) return false;
    ime = d.querySelector('#ime').value;
    kod = d.querySelector('#kod').value.trim().toUpperCase();
    localStorage.setItem('sah-svijeta-ime', ime);
    try {
      const x = await zovi(odgovor === 'nova' ? 'soba' : 'udji', { ime, kod });
      localStorage.setItem(SPREMISTE, JSON.stringify(x));
      spojiSe(x, natrag);
      return true;
    } catch (e) { greska = e.message; }
  }
}

export function spojiSe({ kod, kljuc }, natrag) {
  veza = { kod, kljuc, natrag, prekid: new AbortController() };
  history.replaceState(null, '', `?soba=${kod}`);
  prati(veza);
}

export async function izadjiIzSobe() {
  if (!veza) return;
  const stara = veza;
  try { await zovi('napusti'); } catch { /* soba možda više ne postoji */ }
  ocisti(stara);
}

function ocisti(v) {
  v.prekid.abort();
  if (veza === v) veza = null;
  localStorage.removeItem(SPREMISTE);
  history.replaceState(null, '', location.pathname);
  prekiniBiranje();
  zaustaviSat();
}

// ---------- veza sa serverom ----------

// Čita prikaze sa servera i sam se ponovno spaja ako veza pukne.
async function prati(v) {
  const red = { najnoviji: null, probudi: () => {} };
  prikazuj(v, red);
  while (veza === v) {
    const pokusaj = new AbortController();
    const prekini = () => pokusaj.abort();
    v.prekid.signal.addEventListener('abort', prekini);
    let tisina;
    const ziva = () => { clearTimeout(tisina); tisina = setTimeout(prekini, 40000); };
    try {
      ziva();
      const o = await fetch('/api/slusaj', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kod: v.kod, kljuc: v.kljuc }), signal: pokusaj.signal });
      if (o.status === 400) { // sobe više nema
        const { greska } = await o.json();
        if (veza !== v) return;
        ocisti(v);
        await prozor(`<h2>${t`Soba je zatvorena`}</h2><p>${cisti(prevedi(greska))}</p><button class="glavni" data-vrijednost="ok">${t`U redu`}</button>`);
        return v.natrag();
      }
      const citac = o.body.getReader();
      const tekst = new TextDecoder();
      let ostatak = '';
      $('veza').hidden = true;
      for (;;) {
        const { done, value } = await citac.read();
        if (done) break;
        ziva();
        const redovi = (ostatak + tekst.decode(value, { stream: true })).split('\n');
        ostatak = redovi.pop();
        const zadnji = redovi.filter((r) => r.startsWith('data: ')).at(-1);
        if (zadnji) {
          red.najnoviji = { ...JSON.parse(zadnji.slice(6)), stigao: Date.now() };
          red.probudi();
        }
      }
    } catch { /* pokušavamo ponovno */ }
    clearTimeout(tisina);
    v.prekid.signal.removeEventListener('abort', prekini);
    if (veza !== v) return;
    $('veza').hidden = false;
    await cekaj(1500);
  }
}

// ---------- prikaz ----------

async function prikazuj(v, red) {
  const prekinuto = () => veza !== v;
  let krugNaEkranu = null; // stanje koje igrač trenutačno vidi
  let biramKrug = null;
  let pitamKrug = null;
  v.prekid.signal.addEventListener('abort', () => red.probudi());

  for (;;) {
    if (!red.najnoviji) await new Promise((ok) => { red.probudi = ok; });
    if (prekinuto()) return;
    const x = red.najnoviji;
    red.najnoviji = null;
    if (!x) continue;

    if (x.status === 'cekanje') {
      cekaonica(v, x);
      continue;
    }

    if (krugNaEkranu === null) { // početak igre ili povratak u nju
      zatvoriProzor();
      igra.opis = sastavi(x.karta, x.narodi);
      igra.imena = x.igraci.map(imeIgraca);
      igra.zapis = [];
      igra.s = x.s;
      mojIgrac.i = x.ja;
      postaviPlocu();
      crtajFigure(x.s);
      if (innerWidth <= 760) pokaziVojsku(x.ja);
      krugNaEkranu = x.s.krug;
    }

    if (x.s.krug !== krugNaEkranu) {
      if (biramKrug !== null) prekiniBiranje();
      biramKrug = null;
      zatvoriPromociju();
      zaustaviSat();
      if (x.zadnji.krug === krugNaEkranu) await prikaziKrug(igra.s, x.zadnji.dogadaji, prekinuto);
      if (prekinuto()) return;
      krugNaEkranu = x.s.krug;
    }
    const promoviran = igra.s.promocija !== null && x.s.promocija === null && x.s.figure.find((f) => f.id === igra.s.promocija);
    if (promoviran) igra.zapis.push(t`${narod(promoviran.igrac)}: pješak na ${nazivPolja(x.s, promoviran)} postaje ${nazivFigure(promoviran.tip)}`);
    igra.s = x.s;
    igra.gotovi = x.igraci.map((y) => y.predao);
    igra.imena = x.igraci.map((y) => imeIgraca(y) + (y.napustio ? t`, izašao` : ''));
    crtajFigure(x.s);
    crtajPanel();

    if (x.status === 'kraj') {
      zatvoriPromociju();
      zaustaviSat();
      poruka(x.s.kraj ? tekstKraja() : t`Partija je prekinuta zbog greške na serveru.`);
      gumbi([t`Natrag na izbornik`, async () => { await izadjiIzSobe(); v.natrag(); }, true]);
      continue;
    }

    pokreniSat(x.ostaloMs - (Date.now() - x.stigao));
    const ja = x.s.igraci[x.ja];
    if (x.s.promocija !== null) {
      const vlasnik = x.s.figure.find((f) => f.id === x.s.promocija).igrac;
      if (vlasnik !== x.ja) poruka(t`${narodIme(vlasnik)} bira promociju.`);
      else if (pitamKrug !== x.s.krug) {
        pitamKrug = x.s.krug;
        poruka(t`Odaberi promociju.`);
        pitajPromociju().then((tip) => tip && !(promocijaOtvorena = false) && zovi('promocija', { krug: x.s.krug, tip }).catch(() => {}));
        promocijaOtvorena = true;
      }
      continue;
    }
    zatvoriPromociju();
    if (ja.ziv && !x.igraci[x.ja].predao) {
      if (biramKrug === x.s.krug) continue;
      biramKrug = x.s.krug;
      posaljiIzbor(v, x, () => { biramKrug = null; });
    } else {
      const cekamo = x.igraci.flatMap((y, i) => (!y.racunalo && !y.napustio && !y.predao && x.s.igraci[i].ziv ? [cisti(y.ime) + (y.spojen ? '' : t` (nije spojen)`)] : []));
      poruka(ja.ziv ? t`Potez je predan.` : t`Tvoj kralj je uzet. Možeš gledati do kraja.`, cekamo.length ? t`Čekamo: ${cekamo.join(', ')}` : '');
      gumbi();
    }
  }

  async function posaljiIzbor(vezaPoteza, x, ponovi) {
    let napomena = '';
    for (;;) {
      const izbor = biraj(x.ja);
      if (napomena) poruka(napomena, t`Pokušaj ponovno.`);
      const potez = await izbor;
      if (potez === undefined || veza !== vezaPoteza) return;
      poruka(t`Šaljem potez…`);
      try {
        await zovi('potez', { krug: x.s.krug, potez });
        return;
      } catch (e) {
        if (veza !== vezaPoteza || krugNaEkranu !== x.s.krug || biramKrug !== x.s.krug) return ponovi();
        napomena = cisti(e.message);
      }
    }
  }
}

let promocijaOtvorena = false;
function zatvoriPromociju() {
  if (promocijaOtvorena) zatvoriProzor();
  promocijaOtvorena = false;
}

// ---------- čekaonica ----------

let slanjeSekundi = null;

function cekaonica(v, x) {
  const domacin = x.ja === x.domacin;
  const broj = x.igraci.length + x.racunala;
  const poveznica = `${location.origin}/?soba=${x.kod}`;
  const karta = broj < NAJMANJE_IGRACA ? null : kartaZa(broj, x.vrsta, x.igraci.map((y) => y.narod));
  const vrste = karta ? vrsteZa(broj) : [];
  const vrsta = vrste.includes(x.vrsta) ? x.vrsta : vrste[0]; // ono što se pokazuje kao odabrano
  const tudji = x.igraci.filter((y, i) => i !== x.ja && y.narod).map((y) => y.narod);
  const naKarti = (narod) => karta?.narodi.some((n) => n.ime === narod);
  const mojNarod = naKarti(x.igraci[x.ja].narod) ? x.igraci[x.ja].narod : null;
  const fokus = document.activeElement?.dataset?.narod; // da tipkovnica ne izgubi mjesto kad se popis osvježi
  // Ako domaćin upravo upisuje sekunde, osvježavanje popisa mu ne smije obrisati upis.
  const upis = document.activeElement?.id === 'sekundi' ? document.activeElement : null;
  const upisano = upis && [upis.value, upis.selectionStart];
  const gumbNaroda = (ime, natpis, boja = null) => {
    const vlasnik = ime && x.igraci.find((y, i) => i !== x.ja && y.narod === ime);
    return `<button data-narod="${ime}" aria-pressed="${(mojNarod ?? '') === ime}"${vlasnik || (ime && !mozeOdabrati(broj, x.vrsta, tudji, ime)) ? ' disabled' : ''}>${boja ? `<span class="boja" style="background:${boja}"></span>` : ''}${natpis}${vlasnik ? ` <span class="tiho">${cisti(vlasnik.ime)}</span>` : ''}</button>`;
  };
  const ishod = prozor(`<h2>${t`Soba ${x.kod}`}</h2>
    <p>${t`Pošalji prijateljima ovu poveznicu ili kod:`}</p>
    <p><input id="poveznica" readonly value="${poveznica}" aria-label="${t`Poveznica za ulazak`}"></p>
    <button class="sirok" id="kopiraj">${navigator.share ? t`Podijeli` : t`Kopiraj poveznicu`}</button>
    <h3>${t`Igrači (${broj})`}</h3>
    <ul class="igraci">${x.igraci.map((y, i) => `<li>${cisti(y.ime)} <span class="tiho">${[i === x.domacin && t`domaćin`, i === x.ja && t`ti`, y.narod && prevedi(y.narod) + (naKarti(y.narod) ? '' : t` (nema na ovoj karti)`), !y.spojen && t`nije spojen`].filter(Boolean).join(', ')}</span></li>`).join('')}${x.racunala ? `<li>${t`Računala: ${x.racunala}`}</li>` : ''}</ul>
    ${karta ? `<h3>${t`Tvoj narod`}</h3><div class="narodi">${gumbNaroda('', t`Slučajno`)}${ponudjeniNarodi(broj, x.vrsta).map((n) => gumbNaroda(n.ime, prevedi(n.ime), n.boja)).join('')}</div>` : ''}
    ${vrste.length ? `<label>${t`Karta`} <select id="vrsta"${domacin ? '' : ' disabled'}>${vrste.map((y) => `<option value="${y}"${y === vrsta ? ' selected' : ''}>${prevedi(VRSTE_KARTE[y])}</option>`).join('')}</select></label>` : ''}
    ${vrsta === 'auto' ? `<p class="tiho">${t`Automatski: karta je bez Amerika, osim ako netko odabere Sijukse, Maje ili Inke.`}</p>` : ''}
    <label>${t`Igrači koje vodi računalo`} <select id="racunala"${domacin ? '' : ' disabled'}>${Array.from({ length: NAJVISE_IGRACA - x.igraci.length + 1 }, (_, i) => `<option${i === x.racunala ? ' selected' : ''}>${i}</option>`).join('')}</select></label>
    <label><span>${t`Sekundi za potez`} <span class="tiho">(${NAJMANJE_SEKUNDI}-${NAJVISE_SEKUNDI})</span></span><input id="sekundi" class="broj" inputmode="numeric" maxlength="3" autocomplete="off" value="${x.sekundi}"${domacin ? '' : ' disabled'}></label>
    <p class="tiho">${broj < NAJMANJE_IGRACA ? t`Potrebna su barem 2 igrača. Narod biraš kad se netko pridruži.` : t`Igra se na karti: ${prevedi(karta.naziv)}. Tko ne odabere narod, dobiva ga ždrijebom.`}</p>
    <p class="greska" role="alert"></p>
    ${domacin ? `<button class="glavni" id="kreni"${broj < NAJMANJE_IGRACA ? ' disabled' : ''}>${t`Počni igru`}</button>` : `<p class="sredina">${t`Čekamo da domaćin pokrene igru.`}</p>`}
    <button class="sirok" data-vrijednost="izadji">${t`Izađi iz sobe`}</button>`);
  ishod.then(async (odgovor) => {
    if (odgovor !== 'izadji') return;
    await izadjiIzSobe();
    v.natrag();
  });
  const d = $('prozor');
  const javiGresku = (e) => { d.querySelector('.greska').textContent = e.message; };
  d.onchange = (e) => {
    if (e.target.id === 'vrsta') zovi('postavke', { vrsta: e.target.value }).catch(javiGresku);
    if (e.target.id === 'racunala') zovi('postavke', { racunala: Number(e.target.value) }).catch(javiGresku);
  };
  // Sekunde se šalju čim igrač zastane s tipkanjem, a najkasnije prije početka igre.
  const polje = d.querySelector('#sekundi');
  const posaljiSekunde = async () => {
    clearTimeout(slanjeSekundi);
    const n = /^\d+$/.test(polje.value.trim()) ? Number(polje.value) : NaN;
    if (!valjaneSekunde(n)) throw new Error(prevedi(PORUKA_SEKUNDE));
    d.querySelector('.greska').textContent = '';
    if (n !== x.sekundi) await zovi('postavke', { sekundi: n });
  };
  if (domacin) {
    if (upisano) {
      polje.value = upisano[0];
      polje.focus({ preventScroll: true });
      polje.setSelectionRange(upisano[1], upisano[1]);
    }
    clearTimeout(slanjeSekundi);
    polje.oninput = () => {
      clearTimeout(slanjeSekundi);
      slanjeSekundi = setTimeout(() => posaljiSekunde().catch(javiGresku), 600);
    };
    if (upisano && upisano[0] !== String(x.sekundi)) polje.oninput(); // nedovršen upis čeka i nakon osvježavanja
  }
  for (const b of d.querySelectorAll('[data-narod]')) {
    b.onclick = () => zovi('narod', { narod: b.dataset.narod || null }).catch(javiGresku);
    if (b.dataset.narod === fokus) b.focus({ preventScroll: true });
  }
  if (domacin) d.querySelector('#kreni').onclick = () => posaljiSekunde().then(() => zovi('kreni')).catch(javiGresku);
  d.querySelector('#kopiraj').onclick = async (e) => {
    const gumb = e.currentTarget;
    try {
      if (navigator.share) await navigator.share({ title: IME_IGRE, url: poveznica });
      else {
        await navigator.clipboard.writeText(poveznica);
        gumb.textContent = t`Kopirano`;
      }
    } catch { d.querySelector('#poveznica').select(); }
  };
}
