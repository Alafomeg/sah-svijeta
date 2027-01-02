import test from 'node:test';
import assert from 'node:assert/strict';
import { FIGURE } from '../igra/podaci/figure.js';
import { primjerKretanja, uputeFigure, uputePravila, uputeNation, uputeSah } from '../izgled/upute.js';
import { postaviJezik, prevedi } from '../izgled/jezik.js';

const broj = (tip) => primjerKretanja(tip).polja.length;

test('upute prikazuju svaku figuru i njezina dopuštena polja, na oba jezika', () => {
  assert.deepEqual(['kraljNaKonju', 'K', 'D', 'T', 'L', 'S', 'N', 'E', 'G'].map(broj), [8, 8, 24, 12, 12, 8, 8, 4, 4]);
  for (const jezik of ['hr', 'en']) {
    postaviJezik(jezik);
    for (const [tip, f] of Object.entries(FIGURE)) {
      assert.ok(broj(tip) > 0, f.ime);
      assert.match(uputeFigure(), new RegExp(`</svg>${prevedi(f.ime)}</h3>`, 'i'));
    }
    assert.ok(!/undefined|NaN|\{\d\}/.test(uputeFigure() + uputePravila() + uputeNation() + uputeSah()));
  }
  assert.match(uputeFigure(), /<\/svg>Mongol king<\/h3>/);
  assert.ok(!/[čćžšđ]/i.test(uputeFigure() + uputePravila() + uputeNation() + uputeSah()));
});
