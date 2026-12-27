// Zajednički prikaz partije: ploča, ploča s podacima, biranje poteza i animacija kruga.
// Koriste ga i igra na jednom uređaju (lokalno.js) i online igra (online.js).
import { FIGURE, PROMOCIJE } from '../igra/podaci/figure.js';
import { opisFigure, doseg, dopusteniPotezi, figuraNa, smijeIgrati, redPrednosti, nazivPolja } from '../igra/pravila.js';
import { brzinaPrikaza } from '../igra/zajednicko.js';
import { P, RUB, podloga, figuraSvg, SUNCE, STIL_PLOCE } from './ploca.js';
import { SIMBOLI } from './simboli.js';
import { napraviPogled } from './pogled.js';
import { zvukPoteza } from './zvuk.js';

export const $ = (id) => document.getElementById(id);
export const cekaj = (ms) => new Promise((ok) => setTimeout(ok, ms));
export const cisti = (x) => String(x).replace(/[&<>"']/g, (z) => `&#${z.charCodeAt(0)};`);
export const nazivFigure = (tip) => FIGURE[tip].ime;

// Trenutačna partija. imena[i] je ime igrača (online) ili prazno.
export const igra = { opis: null, s: null, imena: [], gotovi: [], zapis: [] };

let naRedu = null; // igrač koji upravo bira
let odabrana = null; // id odabrane figure
let cilj = null; // odabrano odredište
let zavrsiBiranje = null;
let odbrojavanje = null;

const pogled = napraviPogled($('ploca'), dodir);

// ---------- crtanje ----------

export function postaviPlocu() {
  const { karta } = igra.opis;
  $('ploca').innerHTML = `<style>${STIL_PLOCE}</style>${podloga(karta)}<g id="tragovi"></g><g id="figure"></g><g id="sunce" style="transform:${pomak(igra.s.sunce)}">${SUNCE}</g><g id="oznake" pointer-events="none"></g>`;
  $('igra').hidden = false;
  pogled.postaviGranice({ x: -RUB, y: -12, w: karta.sirina * P + RUB + 12, h: karta.visina * P + 48 });
}

const pomak = (o) => `translate(${o.c * P}px, ${o.r * P}px)`;

export function crtajFigure(stanje) {
  const sloj = $('figure');
  const postoje = new Set(stanje.figure.map((f) => String(f.id)));
  for (const el of [...sloj.children]) if (!postoje.has(el.dataset.id)) el.remove();
  for (const f of stanje.figure) {
    let el = sloj.querySelector(`[data-id="${f.id}"]`);
    if (!el) {
      el = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      el.dataset.id = f.id;
      sloj.append(el);
    }
    const izgled = f.tip + f.igrac;
    if (el.dataset.izgled !== izgled) {
      el.innerHTML = figuraSvg(f, igra.opis.narodi);
      el.dataset.izgled = izgled;
    }
    el.style.transform = pomak(f);
  }
  $('sunce').style.transform = pomak(stanje.sunce);
}

function crtajOznake() {
  const { s } = igra;
  const f = s.figure.find((x) => x.id === odabrana);
  if (!f) return ($('oznake').innerHTML = '');
  const moja = f.igrac === naRedu;
  const krug = (p, klasa, r) => `<circle class="${klasa}${moja ? '' : ' tudje'}" cx="${p.c * P + P / 2}" cy="${p.r * P + P / 2}" r="${r}"/>`;
  const polja = moja && !smijeIgrati(s, naRedu, f) ? [] : doseg(s, f);
  $('oznake').innerHTML = krug(f, 'odabrano', 26)
    + polja.map((p) => (figuraNa(s, p.r, p.c) ? krug(p, 'meta', 25) : krug(p, 'cilj', 9))).join('')
    + (cilj ? `<path class="trag" d="M${f.c * P + 28} ${f.r * P + 28}L${cilj.c * P + 28} ${cilj.r * P + 28}"/>${krug(cilj, 'odabrano', 22)}` : '');
}

export const narod = (i) => `<span class="boja" style="background:${igra.opis.narodi[i].boja}"></span>${igra.opis.narodi[i].ime}`;
export const narodIme = (i) => narod(i) + (igra.imena[i] ? ` <span class="tiho">(${cisti(igra.imena[i])})</span>` : '');

export function crtajPanel() {
  const { s, zapis, gotovi } = igra;
  $('krug').textContent = `Krug ${s.krug}`;
  $('red').innerHTML = redPrednosti(s).map((i) => `<li>${narodIme(i)} <span class="tiho">uzeo ${s.igraci[i].uzeo}${gotovi[i] ? ', spreman ✓' : ''}</span></li>`).join('');
  $('zapis').innerHTML = zapis.length ? zapis.map((x) => `<li>${x}</li>`).join('') : '<li class="tiho">Još nema poteza.</li>';
}

export function poruka(glavno, sitno = '') {
  $('poruka').innerHTML = `<p>${glavno}</p><p class="tiho">${sitno}</p>`;
}

export function gumbi(...popis) {
  $('gumbi').replaceChildren(...popis.map(([tekst, radnja, glavni, iskljucen]) => {
    const b = document.createElement('button');
    b.textContent = tekst;
    b.className = glavni ? 'glavni' : '';
    b.disabled = !!iskljucen;
    b.onclick = radnja;
    return b;
  }));
}

// Otvara prozor i čeka da igrač nešto pritisne. Vraća data-vrijednost gumba,
// ili null ako je prozor u međuvremenu zatvoren ili zamijenjen.
let odustaniOdProzora = () => {};
export function prozor(html, prozirno = false) {
  odustaniOdProzora();
  const d = $('prozor');
  d.className = prozirno ? 'prozirno' : '';
  d.innerHTML = html;
  d.onchange = d.oninput = null;
  if (!d.open) d.showModal();
  return new Promise((ok) => {
    odustaniOdProzora = () => ok(null);
    d.oncancel = (e) => e.preventDefault();
    d.onclick = (e) => {
      const b = e.target.closest('[data-vrijednost]');
      if (!b) return;
      odustaniOdProzora = () => {};
      d.close();
      ok(b.dataset.vrijednost);
    };
  });
}
export function zatvoriProzor() {
  odustaniOdProzora();
  odustaniOdProzora = () => {};
  if ($('prozor').open) $('prozor').close();
}

export function pitajPromociju() {
  const p = igra.s.figure.find((f) => f.id === igra.s.promocija);
  return prozor(`<h2>Promocija</h2><p>${narod(p.igrac)}: sunce je preskočilo pješaka na ${nazivPolja(igra.s, p)}. U što se pretvara?</p><div class="promocije">${PROMOCIJE.map((t) => `<button data-vrijednost="${t}"><svg viewBox="0 0 48 48"><g class="simbol">${SIMBOLI[t]}</g></svg>${nazivFigure(t)}</button>`).join('')}</div>`, true);
}

// ---------- sat ----------

export function pokreniSat(ms, kadIstekne = () => {}, stojiUzProzor = false) {
  zaustaviSat();
  let kraj = Date.now() + ms;
  const otkucaj = () => {
    if (stojiUzProzor && $('prozor').open) return void (kraj += 250);
    const ostalo = Math.max(0, Math.ceil((kraj - Date.now()) / 1000));
    $('sat').textContent = `${ostalo} s`;
    $('sat').className = ostalo <= 10 ? 'malo' : '';
    if (!ostalo) {
      clearInterval(odbrojavanje);
      kadIstekne();
    }
  };
  odbrojavanje = setInterval(otkucaj, 250);
  otkucaj();
}
export function zaustaviSat() {
  clearInterval(odbrojavanje);
  $('sat').textContent = '';
}

// ---------- biranje poteza ----------

function prikaziBiranje() {
  const { s } = igra;
  const f = s.figure.find((x) => x.id === odabrana);
  crtajOznake();
  if (!dopusteniPotezi(s, naRedu).length) {
    poruka(`${narod(naRedu)}: nema dopuštenog poteza.`);
    gumbi(['Dalje', () => zavrsiBiranje(null), true]);
    return;
  }
  if (!f) poruka(`Na potezu: ${narod(naRedu)}`, 'Dodirni svoju figuru. Dodir na tuđu pokazuje kamo ona može.');
  else {
    const zakljucana = f.igrac === naRedu && !smijeIgrati(s, naRedu, f);
    poruka(`${narod(f.igrac)}: ${nazivFigure(f.tip)} ${nazivPolja(s, f)}${cilj ? ' → ' + nazivPolja(s, cilj) : ''}`,
      zakljucana ? 'Ovom figurom igrao si prošli krug, odaberi drugu.' : opisFigure(s, f).opis);
  }
  gumbi(['Poništi', () => { odabrana = cilj = null; prikaziBiranje(); }, false, !f],
    ['Potvrdi potez', () => zavrsiBiranje({ figura: odabrana, na: { r: cilj.r, c: cilj.c } }), true, !cilj]);
}

function dodir({ x, y }) {
  if (naRedu === null) return;
  const { s } = igra;
  const r = Math.floor(y / P), c = Math.floor(x / P);
  const f = s.figure.find((p) => p.id === odabrana);
  const naPolju = figuraNa(s, r, c);
  if (f && f.igrac === naRedu && smijeIgrati(s, naRedu, f) && doseg(s, f).some((p) => p.r === r && p.c === c)) cilj = { r, c };
  else if (f && f.igrac === naRedu && !naPolju) {
    cilj = null;
    prikaziBiranje();
    poruka($('poruka').firstChild.innerHTML, 'Ne može na to polje. Označena su dopuštena polja; u jednom potezu teren se smije promijeniti samo jednom.');
    return;
  } else {
    odabrana = naPolju?.id ?? null;
    cilj = null;
  }
  prikaziBiranje();
}

export function pokaziVojsku(i) {
  const moje = igra.s.figure.filter((f) => f.igrac === i);
  if (!moje.length) return pogled.sve();
  const [x1, x2] = [Math.min(...moje.map((f) => f.c)) - 1, Math.max(...moje.map((f) => f.c)) + 2];
  const [y1, y2] = [Math.min(...moje.map((f) => f.r)) - 1, Math.max(...moje.map((f) => f.r)) + 2];
  pogled.prikazi({ x: x1 * P, y: y1 * P, w: (x2 - x1) * P, h: (y2 - y1) * P });
}

// Vraća odabrani potez, null (nema poteza) ili undefined (prekinuto ili isteklo vrijeme).
export function biraj(i) {
  prekiniBiranje();
  naRedu = i;
  odabrana = cilj = null;
  prikaziBiranje();
  return new Promise((ok) => {
    zavrsiBiranje = (potez) => {
      zavrsiBiranje = null;
      naRedu = odabrana = cilj = null;
      crtajOznake();
      gumbi();
      ok(potez);
    };
  });
}
export const prekiniBiranje = () => zavrsiBiranje?.(undefined);

// ---------- animacija kruga ----------

// Pokazuje događaje jedan po jedan, redom prednosti. prekinuto() zaustavlja prikaz.
export async function prikaziKrug(prije, dogadaji, prekinuto) {
  const v = structuredClone(prije);
  const { narodi } = igra.opis;
  igra.zapis = [];
  poruka('Potezi se odigravaju redom prednosti.');
  $('tragovi').innerHTML = '';
  for (const d of dogadaji) {
    const f = v.figure.find((x) => x.id === d.figura);
    let tekst = null;
    if (d.vrsta === 'potez') {
      const m = v.figure.find((x) => x.id === d.uzeta);
      tekst = `${narod(d.igrac)}: ${nazivFigure(f.tip)} ${nazivPolja(v, d.od)} → ${nazivPolja(v, d.na)}${m ? `, uzima: ${nazivFigure(m.tip)} (${narodi[m.igrac].ime})` : ''}${d.postaje ? `, postaje ${nazivFigure(d.postaje)}` : ''}`;
      if (m) v.figure = v.figure.filter((x) => x !== m);
      Object.assign(f, d.na);
      if (d.postaje) f.tip = d.postaje;
      zvukPoteza(!!m);
      $('tragovi').innerHTML += `<path class="trag" style="stroke:${narodi[d.igrac].boja}" d="M${d.od.c * P + 28} ${d.od.r * P + 28}L${d.na.c * P + 28} ${d.na.r * P + 28}"/>`;
    } else if (d.vrsta === 'propao') tekst = `${narod(d.igrac)}: potez propada, ${d.razlog}`;
    else if (d.vrsta === 'preskok') tekst = `${narod(d.igrac)}: preskače krug`;
    else if (d.vrsta === 'kraljUzet') {
      tekst = `<strong>${narod(d.igrac)} preuzima vojsku: ${narodi[d.gubitnik].ime}</strong>`;
      for (const x of v.figure) if (x.igrac === d.gubitnik) x.igrac = d.igrac;
    } else if (d.vrsta === 'sunce') v.sunce = d.na;
    else if (d.vrsta === 'promocija') {
      f.tip = d.tip;
      tekst = `${narod(d.igrac)}: pješak na moru postaje brod`;
    }
    if (tekst) igra.zapis.push(tekst);
    crtajFigure(v);
    $('zapis').innerHTML = igra.zapis.map((x) => `<li>${x}</li>`).join('');
    await cekaj(brzinaPrikaza(dogadaji.length));
    if (prekinuto()) return;
  }
}

export const tekstKraja = () => (igra.s.kraj.remi ? 'Remi: 30 krugova bez uzimanja.' : `Pobjednik: ${narodIme(igra.s.kraj.pobjednik)}`);

// Gumbi za zumiranje. Online uvijek pokazuje moju vojsku, a lokalno onoga tko bira.
export const mojIgrac = { i: null };
$('zumiranje').onclick = (e) => {
  const z = e.target.dataset.zum;
  if (z === 'plus') pogled.zumiraj(1.4);
  if (z === 'minus') pogled.zumiraj(1 / 1.4);
  if (z === 'sve') pogled.sve();
  if (z === 'moje') pokaziVojsku(mojIgrac.i ?? naRedu ?? 0);
};
