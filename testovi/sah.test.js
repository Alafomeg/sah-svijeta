import test from 'node:test';
import assert from 'node:assert/strict';
import { novaPartija, dopusteni, odigraj, izFen, nazivPolja, poljaPremovea, ostvariPremove, istekloVrijeme, predaja, potezRacunala, uSahu, D, S, T } from '../igra/sah.js';
import { VREMENA } from '../igra/vremena.js';
import { slucajnost } from '../alati/turnir.js';

const polje = (x) => 'abcdefgh'.indexOf(x[0]) + 8 * (8 - Number(x[1]));
const igraj = (s, ...potezi) => potezi.reduce((x, p) => odigraj(x, { od: polje(p.slice(0, 2)), na: polje(p.slice(2, 4)), prom: { d: D, s: S, t: T }[p[4]] }), s);
const moze = (s, p) => dopusteni(s).some((x) => nazivPolja(x.od) + nazivPolja(x.na) === p);

// Broj svih nizova poteza do zadane dubine. Točni brojevi su javno poznati (perft)
// i otkrivaju svaku grešku u rokadi, en passantu, promociji i šahu.
function prebroji(s, dubina) {
  const svi = dopusteni(s);
  if (dubina === 1) return svi.length;
  return svi.reduce((a, p) => a + prebroji(odigrajBrzo(s, p), dubina - 1), 0);
}
const odigrajBrzo = (s, p) => { const { ploca, red, rokade, ep, pola } = odigraj({ ...s, zapis: [], povijest: [], kraj: null }, p); return { ploca, red, rokade, ep, pola }; };
for (const [ime, fen, brojevi] of [
  ['početni položaj', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', [20, 400, 8902]],
  ['rokade i vezane figure', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039]],
  ['en passant i šah po redu', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812]],
  ['promocije', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
  ['promocija s uzimanjem', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486]],
]) test('broj dopuštenih poteza: ' + ime, () => brojevi.forEach((n, i) => assert.equal(prebroji(izFen(fen), i + 1), n)));

test('mat, pat i zapis poteza', () => {
  const s = igraj(novaPartija(), 'e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6', 'h5f7');
  assert.deepEqual(s.kraj, { pobjednik: 1, razlog: 'mat' });
  assert.deepEqual(s.zapis, ['e4', 'e5', 'Dh5', 'Sc6', 'Lc4', 'Sf6', 'Dxf7#']);
  assert.throws(() => igraj(s, 'e8f7'), /završena/);
  assert.deepEqual(igraj(novaPartija('7k/5K2/8/6Q1/8/8/8/8 w - - 0 1'), 'g5g6').kraj, { pobjednik: 0, razlog: 'pat' });
});

test('rokada: pomiče topa, a nije dopuštena kroz šah ni nakon pomaka kralja', () => {
  const s = novaPartija('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  const k = igraj(s, 'e1g1');
  assert.deepEqual([k.ploca[polje('g1')], k.ploca[polje('f1')], k.ploca[polje('h1')], k.zapis[0]], [6, 4, 0, 'O-O']);
  assert.equal(igraj(s, 'e1c1').ploca[polje('d1')], 4);
  assert.ok(!moze(igraj(s, 'e1e2', 'a8b8', 'e2e1', 'b8a8'), 'e1g1'));
  assert.ok(!moze(novaPartija('4kr2/8/8/8/8/8/8/4K2R w K - 0 1'), 'e1g1'));
});

test('en passant vrijedi samo odmah', () => {
  const s = igraj(novaPartija(), 'e2e4', 'a7a6', 'e4e5', 'd7d5');
  const x = igraj(s, 'e5d6');
  assert.deepEqual([x.ploca[polje('d5')], x.zapis.at(-1)], [0, 'exd6']);
  assert.ok(!moze(igraj(s, 'h2h3', 'h7h6'), 'e5d6'));
});

test('promocija traži izbor figure', () => {
  const s = novaPartija('8/P6k/8/8/8/8/8/K7 w - - 0 1');
  assert.throws(() => igraj(s, 'a7a8'), /nije dopušten/);
  assert.equal(igraj(s, 'a7a8s').ploca[0], S);
  assert.equal(igraj(s, 'a7a8d').zapis[0], 'a8=D');
});

test('neriješeno: ponavljanje, 50 poteza i premalo figura', () => {
  const krug = ['g1f3', 'g8f6', 'f3g1', 'f6g8'];
  assert.equal(igraj(novaPartija(), ...krug).kraj, null);
  assert.deepEqual(igraj(novaPartija(), ...krug, ...krug).kraj, { pobjednik: 0, razlog: 'ponavljanje' });
  assert.equal(igraj(novaPartija('7k/8/8/8/8/8/8/K6R w - - 99 80'), 'h1g1').kraj.razlog, 'pedeset');
  assert.equal(igraj(novaPartija('7k/8/8/8/8/8/1p6/K1N5 w - - 0 1'), 'a1b2').kraj.razlog, 'figure');
  assert.equal(igraj(novaPartija('7k/8/8/8/8/8/1p5P/K7 w - - 0 1'), 'a1b2').kraj, null);
});

test('isteklo vrijeme i predaja', () => {
  assert.deepEqual(istekloVrijeme(novaPartija(), 1).kraj, { pobjednik: -1, razlog: 'vrijeme' });
  assert.deepEqual(istekloVrijeme(novaPartija('7k/8/8/8/8/8/7P/K7 w - - 0 1'), 1).kraj, { pobjednik: 0, razlog: 'vrijeme' });
  assert.deepEqual(istekloVrijeme(novaPartija('7k/8/8/8/8/8/7P/K7 b - - 0 1'), -1).kraj, { pobjednik: 1, razlog: 'vrijeme' });
  assert.deepEqual(predaja(novaPartija(), -1).kraj, { pobjednik: 1, razlog: 'predaja' });
});

test('vremena su kao na slici', () => {
  assert.deepEqual(Object.values(VREMENA).map((x) => x.length), [5, 4, 6]);
  assert.deepEqual(VREMENA.Bullet, [[60, 0], [60, 1], [120, 1], [30, 0], [20, 1]]);
});

test('računalo: nalazi mat, uzima damu i igra samo dopuštene poteze', () => {
  const r = slucajnost(1);
  const mat = novaPartija('6k1/5ppp/8/8/8/8/8/K3R3 w - - 0 1');
  assert.equal(odigraj(mat, potezRacunala(mat, 2000, r, 3)).kraj.razlog, 'mat');
  const dama = potezRacunala(novaPartija('4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1'), 2000, r, 3);
  assert.equal(nazivPolja(dama.na), 'd5');
  let s = novaPartija();
  for (let i = 0; i < 60 && !s.kraj; i++) {
    s = odigraj(s, potezRacunala(s, 2000, r, 2));
    assert.ok(!uSahu(s, -s.red));
  }
  assert.ok(s.zapis.length > 20);
});

test('premove: može preko zapreka, a odigra se samo ako je dopušten', () => {
  const mete = (s, x) => poljaPremovea(s, polje(x)).map(nazivPolja).sort();
  const s = igraj(novaPartija(), 'e2e4'); // na potezu je crni, bijeli najavljuje
  assert.deepEqual(mete(s, 'd2'), ['c3', 'd3', 'd4', 'e3']);
  assert.ok(mete(s, 'f1').includes('a6') && mete(s, 'd1').includes('d2'));
  assert.deepEqual(mete(s, 'e7'), []); // tuđa figura
  assert.deepEqual(mete(s, 'e1'), ['c1', 'd1', 'd2', 'e2', 'f1', 'f2', 'g1']);
  const uzmi = { od: polje('e4'), na: polje('d5') };
  assert.ok(ostvariPremove(igraj(s, 'd7d5'), uzmi));
  assert.equal(ostvariPremove(igraj(s, 'e7e5'), uzmi), null);
  // Crni najavljuje dok je bijeli na potezu.
  assert.deepEqual(mete(novaPartija(), 'a7'), ['a5', 'a6', 'b6']);
  assert.equal(ostvariPremove(novaPartija('8/P6k/8/8/8/8/8/K7 w - - 0 1'), { od: polje('a7'), na: polje('a8') }).prom, D);
});

test('premove: svaki dopušten potez može se i najaviti', () => {
  const r = slucajnost(7);
  for (let k = 0; k < 30; k++) {
    let s = novaPartija();
    for (let i = 0; i < 120 && !s.kraj; i++) {
      const svi = dopusteni(s);
      const cekanje = { ...s, red: -s.red };
      for (const p of svi) assert.ok(poljaPremovea(cekanje, p.od).includes(p.na), nazivPolja(p.od) + nazivPolja(p.na));
      s = odigraj(s, svi[Math.floor(r() * svi.length)]);
    }
  }
});
