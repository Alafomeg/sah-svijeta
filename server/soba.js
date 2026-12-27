// Jedna online soba: čekaonica, krugovi, sat i računalni igrači.
// Ne zna ništa o internetu, pa se može provjeravati bez njega.
import { randomBytes, randomInt } from 'node:crypto';
import { VRSTE_KARTE, kartaZa, ponudjeniNarodi, mozeOdabrati, postavaZa, NAJMANJE_IGRACA, NAJVISE_IGRACA } from '../igra/podaci/karte.js';
import { novaIgra, greskaPoteza, odigrajKrug, odaberiPromociju, SEKUNDI_PO_KRUGU } from '../igra/pravila.js';
import { PROMOCIJE } from '../igra/podaci/figure.js';
import { potezRacunala, trajanjePrikaza, valjaneSekunde, PORUKA_SEKUNDE } from '../igra/zajednicko.js';

// Greška koju smijemo pokazati igraču.
export class Greska extends Error {}

export class Soba {
  // vrijeme se u testovima ubrzava
  constructor(kod, { sekundi = SEKUNDI_PO_KRUGU, vrijeme = {} } = {}) {
    this.kod = kod;
    this.vrijeme = { prikaz: trajanjePrikaza, promocija: 20000, sekunda: 1000, ...vrijeme };
    this.status = 'cekanje'; // cekanje, igra, kraj
    this.igraci = []; // { ime, kljuc, narod, racunalo, slusatelji, propustio, napustio }
    this.domacin = null;
    this.racunala = 0;
    this.sekundi = sekundi;
    this.vrsta = 'auto'; // vrsta karte
    this.s = null;
    this.postava = null;
    this.potezi = {};
    this.zadnji = null;
    this.rok = null;
    this.prikazDo = 0;
    this.sat = null;
    this.zadnjaAktivnost = Date.now();
    this.promijeniPostavke(null, { sekundi });
  }

  // ---------- čekaonica ----------

  udji(ime) {
    if (this.status !== 'cekanje') throw new Greska('Igra je već počela.');
    ime = String(ime ?? '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 20);
    if (!ime) throw new Greska('Upiši svoje ime.');
    if (this.igraci.some((x) => x.ime.toLowerCase() === ime.toLowerCase())) throw new Greska('To ime je već u sobi, odaberi drugo.');
    if (this.igraci.length >= NAJVISE_IGRACA) throw new Greska('Soba je puna.');
    const x = { ime, kljuc: randomBytes(24).toString('base64url'), narod: null, racunalo: false, slusatelji: new Set(), propustio: 0, napustio: false };
    this.igraci.push(x);
    this.domacin ??= x;
    this.racunala = Math.min(this.racunala, NAJVISE_IGRACA - this.igraci.length);
    this.javi();
    return x.kljuc;
  }

  igrac(kljuc) {
    const x = typeof kljuc === 'string' && this.igraci.find((y) => !y.racunalo && !y.napustio && y.kljuc === kljuc);
    if (!x) throw new Greska('Nisi u ovoj sobi.');
    this.zadnjaAktivnost = Date.now();
    return x;
  }

  #samoDomacin(kljuc) {
    if (this.igrac(kljuc) !== this.domacin) throw new Greska('To može samo domaćin sobe.');
    if (this.status !== 'cekanje') throw new Greska('Igra je već počela.');
  }

  promijeniPostavke(kljuc, { racunala, sekundi, vrsta }) {
    if (kljuc !== null) this.#samoDomacin(kljuc);
    if (sekundi !== undefined) {
      if (!valjaneSekunde(sekundi)) throw new Greska(PORUKA_SEKUNDE);
      this.sekundi = sekundi;
    }
    if (vrsta !== undefined) {
      if (typeof vrsta !== 'string' || !Object.hasOwn(VRSTE_KARTE, vrsta)) throw new Greska('Takva karta ne postoji.');
      this.vrsta = vrsta;
    }
    if (racunala !== undefined) {
      if (!Number.isInteger(racunala) || racunala < 0 || racunala + this.igraci.length > NAJVISE_IGRACA) throw new Greska('Previše igrača.');
      this.racunala = racunala;
    }
    this.javi();
  }

  // narod je ime naroda ili null (ždrijeb). Izbor ostaje zapamćen i ako se karta
  // promijeni, ali vrijedi samo dok je taj narod na karti.
  odaberiNarod(kljuc, narod) {
    const x = this.igrac(kljuc);
    if (this.status !== 'cekanje') throw new Greska('Igra je već počela.');
    if (narod !== null) {
      const broj = this.igraci.length + this.racunala;
      const tudji = this.igraci.filter((y) => y !== x && y.narod).map((y) => y.narod);
      if (broj < NAJMANJE_IGRACA || !ponudjeniNarodi(broj, this.vrsta).some((n) => n.ime === narod)) throw new Greska('Tog naroda nema na ovoj karti.');
      if (tudji.includes(narod)) throw new Greska('Taj narod je već odabran.');
      if (!mozeOdabrati(broj, this.vrsta, tudji, narod)) throw new Greska('Taj narod nije na istoj karti kao narod koji je netko već odabrao.');
    }
    x.narod = narod;
    this.javi();
  }

  kreni(kljuc) {
    this.#samoDomacin(kljuc);
    const broj = this.igraci.length + this.racunala;
    if (broj < NAJMANJE_IGRACA) throw new Greska('Potrebna su barem 2 igrača.');
    const naKarti = kartaZa(broj, this.vrsta, this.igraci.map((x) => x.narod)).redoslijed;
    for (let i = 0; i < this.racunala; i++) {
      this.igraci.push({ ime: 'Računalo ' + (i + 1), kljuc: null, narod: null, racunalo: true, slusatelji: new Set(), propustio: 0, napustio: false });
    }
    // Tko nije odabrao narod, dobiva ga ždrijebom.
    const birali = this.igraci.filter((x) => naKarti.includes(x.narod));
    const zdrijeb = this.igraci.filter((x) => !birali.includes(x));
    for (let i = zdrijeb.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [zdrijeb[i], zdrijeb[j]] = [zdrijeb[j], zdrijeb[i]];
    }
    this.postava = postavaZa(broj, birali.map((x) => x.narod), this.vrsta);
    this.igraci = this.postava.narodi.map((n) => birali.find((x) => x.narod === n.ime) ?? zdrijeb.pop());
    this.s = novaIgra({ karta: this.postava.karta, igraci: this.postava.narodi, figure: this.postava.razmjestaj });
    this.status = 'igra';
    this.#novaFaza(0);
  }

  // ---------- veza ----------

  // javiMu se poziva sa svakim novim prikazom igre. Vraća funkciju za odspajanje.
  spoji(kljuc, javiMu) {
    const x = this.igrac(kljuc);
    if (x.slusatelji.size >= 5) throw new Greska('Igra je otvorena na previše mjesta.');
    x.slusatelji.add(javiMu);
    if (this.status === 'igra' && this.sat === null) this.#novaFaza(0, true); // nitko nije bio spojen, igra je stajala
    else this.javi();
    return () => {
      if (!x.slusatelji.delete(javiMu)) return;
      this.zadnjaAktivnost = Date.now();
      this.javi();
      this.#provjeri();
    };
  }

  napusti(kljuc) {
    const x = this.igrac(kljuc);
    if (this.status === 'cekanje') this.igraci = this.igraci.filter((y) => y !== x);
    else x.napustio = true;
    x.slusatelji.clear();
    if (this.domacin === x) this.domacin = this.igraci.find((y) => !y.racunalo && !y.napustio) ?? null;
    this.javi();
    this.#provjeri();
  }

  get netkoSpojen() {
    return this.igraci.some((x) => x.slusatelji.size > 0);
  }

  // ---------- krug ----------

  #novaFaza(prikaz, nastavak = false) {
    clearTimeout(this.sat);
    if (!nastavak) this.potezi = {};
    this.prikazDo = Date.now() + prikaz;
    const trajanje = this.s.promocija !== null ? this.vrijeme.promocija : this.sekundi * this.vrijeme.sekunda;
    this.rok = this.prikazDo + trajanje;
    this.#namjestiSat(this.rok);
    this.javi();
    this.#provjeri();
  }

  #namjestiSat(kada) {
    clearTimeout(this.sat);
    this.sat = setTimeout(() => this.#istek(), Math.max(0, kada - Date.now()));
  }

  // Čekamo li još ovog igrača? Tko je odspojen i već je propustio krug, više ne zadržava ostale.
  #cekamo(i) {
    const x = this.igraci[i];
    return !x.racunalo && !x.napustio && this.s.igraci[i].ziv && !(i in this.potezi) && (x.slusatelji.size > 0 || x.propustio === 0);
  }

  #provjeri() {
    if (this.status !== 'igra' || this.sat === null) return;
    if (!this.netkoSpojen) { // svi su otišli: igra stoji dok se netko ne vrati
      clearTimeout(this.sat);
      this.sat = null;
      return;
    }
    const gotovo = this.s.promocija !== null
      ? !this.#cekamo(this.#vlasnikPromocije())
      : !this.igraci.some((_, i) => this.#cekamo(i));
    // Ne žurimo ispred animacije prošlog kruga.
    if (gotovo) this.#namjestiSat(this.prikazDo);
  }

  #istek() {
    if (this.status !== 'igra') return;
    try {
      if (this.s.promocija !== null) this.#promoviraj('D');
      else this.#odigraj();
    } catch (e) {
      // Jedna pokvarena soba ne smije srušiti ostale.
      console.error('Greška u sobi:', e);
      this.zatvori();
      this.status = 'kraj';
      this.javi();
    }
  }

  predaj(kljuc, { krug, potez }) {
    const x = this.igrac(kljuc);
    const i = this.igraci.indexOf(x);
    if (this.status !== 'igra' || this.s.promocija !== null || krug !== this.s.krug) throw new Greska('Ovaj krug je već završio.');
    if (i in this.potezi) throw new Greska('Potez je već predan.');
    const cisti = potez === null ? null : { figura: potez?.figura, na: { r: potez?.na?.r, c: potez?.na?.c } };
    const greska = this.s.igraci[i].ziv ? greskaPoteza(this.s, i, cisti) : 'Tvoj kralj je uzet.';
    if (greska) throw new Greska(greska);
    this.potezi[i] = cisti;
    this.javi();
    this.#provjeri();
  }

  #odigraj() {
    this.igraci.forEach((x, i) => {
      if (!this.s.igraci[i].ziv) return;
      if (x.racunalo) this.potezi[i] = potezRacunala(this.s, i);
      else x.propustio = i in this.potezi ? 0 : x.propustio + 1;
    });
    const krug = this.s.krug;
    const { stanje, dogadaji } = odigrajKrug(this.s, this.potezi);
    this.s = stanje;
    this.zadnji = { krug, dogadaji };
    if (stanje.kraj) {
      this.status = 'kraj';
      this.zatvori();
      this.javi();
    } else this.#novaFaza(this.vrijeme.prikaz(dogadaji));
  }

  #vlasnikPromocije() {
    return this.s.figure.find((f) => f.id === this.s.promocija).igrac;
  }

  promocija(kljuc, { krug, tip }) {
    const i = this.igraci.indexOf(this.igrac(kljuc));
    if (this.status !== 'igra' || krug !== this.s.krug || this.s.promocija === null || this.#vlasnikPromocije() !== i) throw new Greska('Nemaš promociju.');
    if (!PROMOCIJE.includes(tip)) throw new Greska('U tu figuru pješak se ne može promovirati.');
    this.#promoviraj(tip);
  }

  #promoviraj(tip) {
    this.s = odaberiPromociju(this.s, this.#vlasnikPromocije(), tip);
    this.#novaFaza(Math.max(0, this.prikazDo - Date.now()));
  }

  zatvori() {
    clearTimeout(this.sat);
    this.sat = null;
  }

  // ---------- što igrač smije vidjeti ----------

  // Tuđi potezi se ovdje nikad ne šalju, samo podatak je li igrač gotov.
  prikazZa(x) {
    const i = this.igraci.indexOf(x);
    return {
      kod: this.kod,
      status: this.status,
      ja: i,
      domacin: this.igraci.indexOf(this.domacin),
      sekundi: this.sekundi,
      vrsta: this.vrsta,
      racunala: this.racunala,
      igraci: this.igraci.map((y, j) => ({
        ime: y.ime, narod: y.narod, racunalo: y.racunalo, napustio: y.napustio,
        spojen: y.racunalo || y.slusatelji.size > 0,
        predao: this.status === 'igra' && !y.racunalo && j in this.potezi,
      })),
      karta: this.postava?.id ?? null,
      narodi: this.postava?.indeksi ?? null,
      s: this.s,
      zadnji: this.zadnji,
      ostaloMs: this.status === 'igra' ? Math.max(0, this.rok - Date.now()) : null,
    };
  }

  javi() {
    for (const x of this.igraci) {
      if (!x.slusatelji.size) continue;
      const prikaz = this.prikazZa(x);
      for (const javiMu of x.slusatelji) javiMu(prikaz);
    }
  }
}
