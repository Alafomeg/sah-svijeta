import test from 'node:test';
import assert from 'node:assert/strict';
import { FIGURE } from '../igra/podaci/figure.js';
import { primjerKretanja, uputeFigure, uputePravila } from '../izgled/upute.js';

const broj = (tip) => primjerKretanja(tip).polja.length;

test('upute prikazuju svaku figuru i njezina dopuštena polja', () => {
  for (const [tip, f] of Object.entries(FIGURE)) {
    assert.ok(broj(tip) > 0, f.ime);
    assert.match(uputeFigure(), new RegExp(`</svg>${f.ime}</h3>`, 'i'));
  }
  assert.match(uputeFigure(), /<\/svg>Mongolski kralj<\/h3>/);
  assert.deepEqual(['kraljNaKonju', 'K', 'D', 'T', 'L', 'S', 'N', 'E', 'G'].map(broj), [8, 8, 24, 12, 12, 8, 8, 4, 4]);
  assert.ok(!/undefined|NaN/.test(uputeFigure() + uputePravila()));
});
