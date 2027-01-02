// Sve boje ploče i figura. Boje ostalih dijelova igre su u datoteci tema.css,
// a boja svakog naroda je uz narod, u mapi igra/podaci.
export const BOJE = {
  // kontinenti
  led: '#e6eef2', sjAmerika: '#d9a066', juAmerika: '#7fb069', europa: '#a9b665', afrika: '#e2bd62', azija: '#cf9180', oceanija: '#b592bd',
  // Nation War: države i neutralna polja [tamna, svijetla]
  lijevaDrzava: '#d8c48a', desnaDrzava: '#a9b98a', neutralno: ['#23272b', '#565c62'],
  // more i obala
  moreGore: '#2b6590', moreSredina: '#3a86b4', moreDolje: '#28618c', obalaDaleko: '#8fd0e6', obalaBlizu: '#c9ecf3', obalaCrta: '#6b5232',
  svijetlaPolja: '#fff', putSunca: '#ffe066', okvir: '#d8b974', oznakePolja: '#c9d6df',
  // figure
  figura: '#fffdf5', crta: '#1b1b22', rubFigure: '#fff8e6', sjena: '#000', kralj: '#ffe07a', zlato: '#ffd54a', drvo: '#e9bd7c',
  // sunce
  sunceZrake: '#ffb300', sunceRub: '#a85b00', sunce: '#ffd23e',
  // slike u uputama: moja i protivnička vojska, kopno i more
  moja: '#1d6b45', protivnicka: '#a3243b', kopno: ['#e6c48f', '#d8b078'], more: ['#3a7fb0', '#32739f'],
  // slika karte koja se sprema u datoteku
  pozadinaSlike: '#16222d', tekstSlike: '#f4ecd8',
};
export const FONT_OZNAKA = 'Georgia,serif';

// Ploče za Classic Chess koje igrač može odabrati: [svijetla polja, tamna polja]. Prva je zadana.
export const BOJE_SAHA = [
  { ime: 'Crveno-bijela', boje: ['#ffffff', '#c8323a'] },
  { ime: 'Smeđa', boje: ['#f0d9b5', '#b58863'] },
  { ime: 'Zelena', boje: ['#eeeed2', '#769656'] },
  { ime: 'Plava', boje: ['#dfe8f0', '#5b86ad'] },
  { ime: 'Ljubičasta', boje: ['#eae2f3', '#8a68b0'] },
  { ime: 'Siva', boje: ['#dcdcdc', '#8b8f94'] },
];
