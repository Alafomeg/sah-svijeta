// Pomicanje i zumiranje ploče: prstima, mišem i gumbima.
export function napraviPogled(svg, kadDodir) {
  let granice = { x: 0, y: 0, w: 100, h: 100 };
  let v = { ...granice };
  const prsti = new Map();
  let pomaknuto = false;

  const omjer = () => svg.clientHeight / svg.clientWidth || 1;
  function primijeni() {
    const najsire = Math.max(granice.w, granice.h / omjer());
    v.w = Math.min(Math.max(v.w, 56 * 4), najsire);
    v.h = v.w * omjer();
    for (const [os, dim] of [['x', 'w'], ['y', 'h']]) {
      v[os] = v[dim] >= granice[dim]
        ? granice[os] - (v[dim] - granice[dim]) / 2
        : Math.min(Math.max(v[os], granice[os]), granice[os] + granice[dim] - v[dim]);
    }
    svg.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`);
  }
  const uPlocu = (px, py) => {
    const o = svg.getBoundingClientRect();
    return { x: v.x + ((px - o.left) / o.width) * v.w, y: v.y + ((py - o.top) / o.height) * v.h };
  };
  function zumiraj(faktor, px, py) {
    const o = svg.getBoundingClientRect();
    px ??= o.left + o.width / 2;
    py ??= o.top + o.height / 2;
    const t = uPlocu(px, py);
    v.w /= faktor;
    primijeni();
    const n = uPlocu(px, py);
    v.x += t.x - n.x;
    v.y += t.y - n.y;
    primijeni();
  }
  function prikazi({ x, y, w, h }) {
    v.w = Math.max(w, h / omjer());
    v.h = v.w * omjer();
    v.x = x + w / 2 - v.w / 2;
    v.y = y + h / 2 - v.h / 2;
    primijeni();
  }

  const sredinaPrstiju = () => {
    const p = [...prsti.values()];
    return { x: p.reduce((z, a) => z + a.x, 0) / p.length, y: p.reduce((z, a) => z + a.y, 0) / p.length, d: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 };
  };
  svg.addEventListener('pointerdown', (e) => {
    if (prsti.size === 0) pomaknuto = false;
    prsti.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
    if (prsti.size > 1) pomaknuto = true;
  });
  addEventListener('pointermove', (e) => {
    const p = prsti.get(e.pointerId);
    if (!p) return;
    if (!pomaknuto && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 8) return;
    pomaknuto = true;
    const a = sredinaPrstiju();
    p.x = e.clientX;
    p.y = e.clientY;
    const b = sredinaPrstiju();
    v.x -= ((b.x - a.x) / svg.clientWidth) * v.w;
    v.y -= ((b.y - a.y) / svg.clientHeight) * v.h;
    primijeni();
    if (a.d && b.d) zumiraj(b.d / a.d, b.x, b.y);
  });
  const kraj = (e) => {
    if (!prsti.delete(e.pointerId)) return;
    if (e.type === 'pointerup' && !pomaknuto) kadDodir(uPlocu(e.clientX, e.clientY));
  };
  addEventListener('pointerup', kraj);
  addEventListener('pointercancel', kraj);
  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    zumiraj(e.deltaY < 0 ? 1.18 : 1 / 1.18, e.clientX, e.clientY);
  }, { passive: false });
  new ResizeObserver(primijeni).observe(svg);

  return { zumiraj, prikazi, sve: () => prikazi(granice), postaviGranice(g) { granice = g; prikazi(g); } };
}
