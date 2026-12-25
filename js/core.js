'use strict';
/* Primera Salida · núcleo: datos, progreso, repaso espaciado, rutas */
const PS = window.PS = { ready: false, progVer: 0, FIREBASE: window.PS_FIREBASE || null };

const LON0 = -0.55, LAT0 = 39.25;
const KXM = Math.cos(39.47 * Math.PI / 180) * 111320 / 1e5, KYM = 110540 / 1e5;   // rejilla -> metros
const wx = lon => (lon - LON0) * 1e5 * KXM, wy = lat => (lat - LAT0) * 1e5 * KYM;

PS.PARKS = [
  { k: 'N', n: 'Norte', full: 'Parque Norte', addr: 'C/ Daniel Balaciart, 12', ll: [39.48187, -0.3543] },
  { k: 'S', n: 'Sur', full: 'Parque Central (Sur)', addr: 'C/ Bombero Ramón Duart, 2', ll: [39.45411, -0.3666] },
  { k: 'O', n: 'Oeste', full: 'Parque Oeste', addr: 'C/ Músico Ayllón, 8', ll: [39.4669, -0.40384] },
  { k: 'C', n: 'Campanar', full: 'Parque Campanar', addr: 'C/ Antoni Reig i Ventura, s/n', ll: [39.48283, -0.40556] },
  { k: 'D', n: 'Saler', full: 'Parque Saler / Devesa', addr: 'CV-500, km 8,3', ll: [39.3606, -0.32757] }
];
PS.PARKS.forEach(p => { p.x = wx(p.ll[1]); p.y = wy(p.ll[0]); });

/* Salidas habituales de cada parque (apuntes de academia que ya usabas en la Liga) */
PS.EXITS = [
  ['Daniel Balaciart – Dr. Vicente Zaragozá – Av. Cataluña – Pl. Vicent Enric i Tarancón – Av. Blasco Ibáñez',
   'Daniel Balaciart – Dr. Vicente Zaragozá – Av. Cataluña – Pl. Vicent Enric i Tarancón – Av. Aragón',
   'Daniel Balaciart – Dr. Vicente Zaragozá – Av. Cataluña – Av. Tarongers',
   'Daniel Balaciart – Dr. Vicente Zaragozá – Av. Cataluña – Av. Tarongers – Luis Peixó – Marino Blas de Lezo',
   'Daniel Balaciart – Dr. Vicente Zaragozá – Av. Cataluña – Av. Tarongers – Av. Ingeniero Fausto Elio',
   'Daniel Balaciart – Dr. Vicente Zaragozá – Av. Primado Reig',
   'Daniel Balaciart – Av. Primado Reig – Av. Cataluña'],
  ['Bombero Ramón Duart – Av. Hermanos Maristas – Av. Ausiàs March – Av. Fernando Abril Martorell',
   'Bombero Ramón Duart – Av. Antonio Ferrandis – Av. Fernando Abril Martorell',
   'Bombero Ramón Duart – Av. Hermanos Maristas – Av. Instituto Obrero Valenciano – Pte. Monteolivete',
   'Bombero Ramón Duart – Av. Hermanos Maristas – Av. Instituto Obrero Valenciano – Av. Profesor López Piñero',
   'Bombero Ramón Duart – Av. de la Plata – Pl. Pirotècnia Valenciana – Av. Profesor López Piñero',
   'Bombero Ramón Duart – Av. de la Plata – Pl. Pirotècnia Valenciana – Alcalde Reig – Av. Jacinto Benavente',
   'Bombero Ramón Duart – Av. de la Plata – Av. Dr. Waksman – Pl. Manuel Sanchis Guarner – Pte. Giorgeta – Av. Giorgeta – Av. Pérez Galdós',
   'Bombero Ramón Duart – Av. de la Plata – Av. Dr. Waksman – Pl. Manuel Sanchis Guarner – Pte. Giorgeta – San Vicente',
   'Bombero Ramón Duart – Av. de la Plata – Zapadores – Maestro Aguilar – Pl. Barón de Cortés – Consulado del Mar – Pl. Dr. Landete – Ruzafa'],
  ['Músico Ayllón – Av. Tres Cruces – Av. del Cid – San José de Calasanz – Pl. Obispo Amigó – San Francisco de Borja – Pintor Benedito – Pl. de España',
   'Miguel Paredes – José Maestre – Llombai – José Maestre – Av. Tres Forques',
   'Músico Ayllón – Av. Tres Cruces – Av. Archiduque Carlos',
   'Músico Ayllón – Av. Tres Cruces – Campos Crespo – Fontanares',
   'Músico Ayllón – Av. Tres Cruces – Av. Gaspar Aguilar',
   'Músico Ayllón – Av. Tres Cruces – Av. Dr. Tomás Sala'],
  ['Antoni Reig i Ventura – Josep Alminyana i Vallés – Av. Pío Baroja – Av. Maestro Rodrigo – CV-30',
   'Antoni Reig i Ventura – Josep Alminyana i Vallés – Av. Pío Baroja – De la Safor',
   'Antoni Reig i Ventura – Josep Alminyana i Vallés – José Sanchis – Av. Maestro Rodrigo – Av. General Avilés',
   'Antoni Reig i Ventura – Josep Alminyana i Vallés – José Sanchis – Av. Maestro Rodrigo – Pte. de Campanar – Av. Pérez Galdós',
   'Antoni Reig i Ventura – Arturo Ballester – Av. General Avilés – Av. Pío Baroja – Pte. Nou d’Octubre'],
  ['Av. de los Pinares – CV-500']
];

PS.GROUPS = [
  { k: 'C', n: 'Calles', one: 'Calle', exam: 1 },
  { k: 'M', n: 'Museos y monumentos', one: 'Museo o monumento', exam: 1 },
  { k: 'H', n: 'Hospitales y salud', one: 'Centro sanitario', exam: 1 },
  { k: 'G', n: 'Edificios de gran altura', one: 'EGA', exam: 1 },
  { k: 'P', n: 'Puentes del Turia', one: 'Puente', exam: 1 },
  { k: 'K', n: 'Lugares de interés', one: 'Lugar de interés', exam: 1 },
  { k: 'R', n: 'Equipamientos clave', one: 'Equipamiento clave', exam: 1 },
  { k: 'S', n: 'El Saler', one: 'Ubicación de El Saler', exam: 0 },
  { k: 'E', n: 'Resto de equipamientos', one: 'Equipamiento municipal', exam: 0 }
];
PS.GROUP = Object.fromEntries(PS.GROUPS.map(g => [g.k, g]));
PS.KINDS = [['calle', 'Calles'], ['avenida', 'Avenidas'], ['plaza', 'Plazas'], ['camino', 'Caminos'], ['entrador', 'Entradores'], ['senda', 'Sendas'], ['carretera', 'Carreteras'], ['paseo', 'Paseos'], ['pasaje', 'Pasajes'], ['puente', 'Puentes'], ['otros', 'Otros']];

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmt = (n, d = 0) => Number(n).toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
PS.esc = esc; PS.norm = norm; PS.shuffle = shuffle; PS.fmt = fmt;

function unflat(a, s = 0) {
  const n = (a.length - s) >> 1, o = new Float32Array(n * 2); let x = 0, y = 0;
  for (let i = 0; i < n; i++) { x = i ? x + a[s + 2 * i] : a[s]; y = i ? y + a[s + 2 * i + 1] : a[s + 1]; o[2 * i] = x * KXM; o[2 * i + 1] = y * KYM; }
  return o;
}
function bbox(p) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { if (p[i] < a) a = p[i]; if (p[i] > c) c = p[i]; if (p[i + 1] < b) b = p[i + 1]; if (p[i + 1] > d) d = p[i + 1]; } return [a, b, c, d]; }
function pip(x, y, r) { let inside = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const xi = r[i], yi = r[i + 1], xj = r[j], yj = r[j + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside; } return inside; }
PS.pip = pip; PS.bbox = bbox;

/* ------------------------------------------------------------------ carga */
PS.load = async function () {
  const get = f => fetch('data/' + f).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
  const [items, net, zonas, bar, base] = await Promise.all(['items.json', 'net.json', 'zonas.json', 'barrios.json', 'base.json'].map(get));
  const D = PS.D = {};
  D.distritos = bar.distritos;
  D.barrios = bar.barrios.map(b => ({ n: b[0], d: b[1], x: b[2][0] * KXM, y: b[2][1] * KYM, rings: b[3].map(r => unflat(r)) }));
  D.zones = zonas.map((z, i) => { const rings = z[2].map(r => unflat(r)); let big = rings[0]; for (const r of rings) if (r.length > big.length) big = r; const bb = bbox(big); return { i, p: z[0], a: z[1], rings, bbs: rings.map(bbox), x: (bb[0] + bb[2]) / 2, y: (bb[1] + bb[3]) / 2 }; });
  D.base = { land: base.land.map(r => unflat(r)), sea: unflat(base.sea), blocks: base.blocks.map(r => unflat(r)), green: base.green.map(g => ({ n: g[0] || '', x: g[1][0] * KXM, y: g[1][1] * KYM, r: unflat(g[2]) })), water: base.water.map(r => unflat(r)) };
  const kMon = /^(monumento|museo)/i, kSal = /^(hospital|centro de salud)/i;
  D.items = items.map((r, i) => {
    const it = { i, id: r[0], c: r[1], n: r[2], es: r[3], sub: r[4], p: r[5], a: r[6], x: r[7] == null ? null : r[7] * KXM, y: r[7] == null ? null : r[8] * KYM, split: r[9] || null, fl: r[10], kind: r[11], b: r[12], len: r[13], cross: r[14], edges: [] };
    it.g = it.c === 'C' ? 'C' : it.c === 'M' ? 'M' : it.c === 'H' ? 'H' : it.c === 'G' ? 'G' : it.c === 'P' ? 'P' : it.c === 'S' ? 'S' : it.c === 'J' ? 'K' : it.c === 'K' ? (kMon.test(it.kind) ? 'M' : kSal.test(it.kind) ? 'H' : 'K') : (it.fl & 1 ? 'R' : 'E');
    // combinaciones que se dan por buenas
    if (Array.isArray(it.p)) { it.combos = it.p.map(p => [p, -1]); it.pp = it.p[0]; it.aa = -1; }
    else { it.pp = it.p; it.aa = it.a; it.combos = [[it.p, it.a]]; if (it.split) for (const s of it.split) if (s[2] >= 10 && !it.combos.some(c => c[0] === s[0] && c[1] === s[1])) it.combos.push([s[0], s[1]]); }
    it.needA = it.aa >= 0;
    it.ped = it.b >= 0 && /^Poblats (del|de l)/.test(D.distritos[D.barrios[it.b].d]);
    it.q = norm(it.n + ' ' + it.es);
    return it;
  });
  D.byId = new Map(D.items.map(it => [it.id, it]));
  // red viaria
  const nodeAt = new Map(); D.nodes = []; const nk = (x, y) => Math.round(x) + ',' + Math.round(y);
  const nodeId = (x, y) => { const k = nk(x, y); let n = nodeAt.get(k); if (n == null) { n = D.nodes.length / 2; D.nodes.push(x, y); nodeAt.set(k, n); } return n; };
  D.edges = net.map((r, i) => { const pts = unflat(r, 4); let len = 0; for (let k = 2; k < pts.length; k += 2) len += Math.hypot(pts[k] - pts[k - 2], pts[k + 1] - pts[k - 1]); const e = { i, it: r[2], f: r[3], pts, len, bb: bbox(pts) }; e.u = nodeId(pts[0], pts[1]); e.v = nodeId(pts[pts.length - 2], pts[pts.length - 1]); if (e.it >= 0) D.items[e.it].edges.push(i); return e; });
  D.adj = Array.from({ length: D.nodes.length / 2 }, () => []);
  for (const e of D.edges) { D.adj[e.u].push(e.i * 2); D.adj[e.v].push(e.i * 2 + 1); }
  // índice espacial de tramos
  const CELL = 250; D.grid = new Map();
  for (const e of D.edges) { const [a, b, c, d] = e.bb; for (let gx = Math.floor(a / CELL); gx <= Math.floor(c / CELL); gx++) for (let gy = Math.floor(b / CELL); gy <= Math.floor(d / CELL); gy++) { const k = gx * 4096 + gy; let l = D.grid.get(k); if (!l) D.grid.set(k, l = []); l.push(e.i); } }
  D.CELL = CELL;
  for (const it of D.items) if (it.edges.length) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const ei of it.edges) { const bb = D.edges[ei].bb; a = Math.min(a, bb[0]); b = Math.min(b, bb[1]); c = Math.max(c, bb[2]); d = Math.max(d, bb[3]); } it.bb = [a, b, c, d]; }
  for (const p of PS.PARKS) p.node = PS.nearestNode(p.x, p.y);
  PS.ready = true;
};

PS.name = it => (PS.S.set.lang === 'es' && it.es) ? it.es : it.n;
PS.alt = it => { if (!it.es) return ''; return PS.S.set.lang === 'es' ? it.n : it.es; };
const ABBR = [[/^(Carrer|Calle) /, ''], [/^(Avinguda|Avenida) /, 'Av. '], [/^(Plaça|Plaza) /, 'Pl. '], [/^(Passeig|Paseo) /, 'Pg. '], [/^(Entrador|Entrada) /, 'Entr. '], [/^(Carretera) /, 'Ctra. '], [/^(Passatge|Pasaje) /, 'Ptge. ']];
PS.short = it => { let s = PS.name(it); if (it.c === 'C') for (const [re, r] of ABBR) if (re.test(s)) { s = s.replace(re, r); break; } return s; };
PS.where = it => it.b >= 0 ? PS.D.barrios[it.b].n + ' · ' + PS.D.distritos[PS.D.barrios[it.b].d] : '';

PS.zoneAt = (x, y) => { for (const z of PS.D.zones) for (let k = 0; k < z.rings.length; k++) { const b = z.bbs[k]; if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && pip(x, y, z.rings[k])) return z; } return null; };
PS.barrioAt = (x, y) => { for (const b of PS.D.barrios) for (const r of b.rings) if (pip(x, y, r)) return b; return null; };
PS.nearestNode = (x, y) => { const N = PS.D.nodes; let best = -1, bd = 1e18; for (let i = 0; i < N.length; i += 2) { const d = (N[i] - x) ** 2 + (N[i + 1] - y) ** 2; if (d < bd) { bd = d; best = i / 2; } } return best; };
function segDist(px, py, pts) { let best = 1e18; for (let k = 2; k < pts.length; k += 2) { const ax = pts[k - 2], ay = pts[k - 1], bx = pts[k], by = pts[k + 1], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy; let t = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); const d = (ax + t * dx - px) ** 2 + (ay + t * dy - py) ** 2; if (d < best) best = d; } return Math.sqrt(best); }
PS.nearestEdge = (x, y, maxD, named) => {
  const D = PS.D, C = D.CELL, r = Math.ceil(maxD / C); let best = null, bd = maxD; const gx0 = Math.floor(x / C), gy0 = Math.floor(y / C);
  for (let gx = gx0 - r; gx <= gx0 + r; gx++) for (let gy = gy0 - r; gy <= gy0 + r; gy++) { const l = D.grid.get(gx * 4096 + gy); if (!l) continue; for (const ei of l) { const e = D.edges[ei]; if (named && e.it < 0) continue; const d = segDist(x, y, e.pts); if (d < bd) { bd = d; best = e; } } }
  return best ? { e: best, d: bd } : null;
};
PS.distToItem = (it, x, y) => { if (it.edges.length) { let b = 1e18; for (const ei of it.edges) b = Math.min(b, segDist(x, y, PS.D.edges[ei].pts)); return b; } return it.x == null ? Infinity : Math.hypot(it.x - x, it.y - y); };

/* ------------------------------------------------------------------ progreso */
const LS = 'primera-salida.v1';
PS.S = { prog: {}, days: {}, sims: [], set: { lang: 'es', exam: '', hints: false, size: 30 }, ts: 0 };
PS.today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); };
PS.loadLocal = () => { try { const s = JSON.parse(localStorage.getItem(LS) || 'null'); if (s && s.prog) { PS.S = Object.assign(PS.S, s); PS.S.set = Object.assign({ lang: 'es', exam: '', hints: false, size: 30 }, s.set || {}); } } catch (e) { } };
let saveT = 0;
PS.save = (cloudKeys) => { PS.progVer++; clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(LS, JSON.stringify(PS.S)); } catch (e) { } }, 300); if (PS.cloud) PS.cloud.touch(cloudKeys); };

/* Repaso espaciado. Ficha: [caja, vence(día), vistas, aciertos, fallos, sello(s), situar vistas, situar aciertos] */
const IV = [0, 1, 2, 4, 8, 15, 30];
PS.rec = it => PS.S.prog[it.id];
PS.status = it => { const r = PS.S.prog[it.id]; if (!r || !r[2]) return 0; return r[0] === 0 ? 1 : r[0] >= 4 ? 3 : 2; };   // 0 nueva, 1 fallando, 2 aprendiendo, 3 dominada
PS.isDue = (it, day) => { const r = PS.S.prog[it.id]; return !!r && r[2] > 0 && r[1] <= (day || PS.today()); };
const PREC = [0.35, 0.6, 0.72, 0.82, 0.9, 0.95, 0.98];
PS.pRecall = (it, base) => { const r = PS.S.prog[it.id]; if (!r || !r[2]) return base; const late = Math.max(0, PS.today() - r[1]); return Math.max(0.3, PREC[r[0]] - Math.min(0.2, late * 0.01)); };
/* res: 2 acierto completo, 1 solo el parque principal, 0 fallo */
PS.grade = (it, res, ms) => {
  const S = PS.S, t = PS.today(); let r = S.prog[it.id]; const first = !r || !r[2]; if (!r) r = S.prog[it.id] = [0, t, 0, 0, 0, 0, 0, 0];
  r[2]++;
  if (res === 2) { r[3]++; r[0] = first ? 3 : Math.min(6, r[0] + 1); if (!first && ms && ms < 2500 && r[0] < 6 && r[0] >= 3) r[0]++; }
  else if (res === 1) { r[0] = Math.max(1, r[0] - 1); r[4]++; }
  else { r[0] = 0; r[4]++; }
  r[1] = t + IV[r[0]]; r[5] = Math.floor(Date.now() / 1000);
  const d = S.days[t] || (S.days[t] = [0, 0, 0]); d[0]++; if (res === 2) d[1]++; d[2] += Math.min(60000, ms || 0);
  PS.save([it.id]);
};
PS.gradeLoc = (it, ok) => { const S = PS.S, t = PS.today(); let r = S.prog[it.id]; if (!r) r = S.prog[it.id] = [0, t, 0, 0, 0, 0, 0, 0]; r[6] = (r[6] || 0) + 1; if (ok) r[7] = (r[7] || 0) + 1; r[5] = Math.floor(Date.now() / 1000); const d = S.days[t] || (S.days[t] = [0, 0, 0]); d[0]++; if (ok) d[1]++; PS.save([it.id]); };

PS.isRight = (it, p, a) => it.combos.some(c => c[0] === p && (!it.needA || c[1] === a)) ? 2 : (it.combos.some(c => c[0] === p) ? 1 : 0);

/* Resumen para el panel */
PS.stats = () => {
  const D = PS.D, S = PS.S, t = PS.today(); const g = {}; for (const G of PS.GROUPS) g[G.k] = [0, 0, 0, 0, 0];
  let due = 0, seenAll = 0, okAll = 0, firstSeen = 0, firstOk = 0;
  for (const it of D.items) { const st = PS.status(it); g[it.g][st]++; g[it.g][4]++; const r = S.prog[it.id]; if (r && r[2]) { seenAll += r[2]; okAll += r[3]; if (r[1] <= t && PS.GROUP[it.g].exam) due++; } }
  const base = seenAll > 40 ? Math.max(0.2, Math.min(0.9, okAll / seenAll - 0.1)) : 0.4;
  // nota estimada: 14 calles + 6 del resto de bloques de examen
  let sc = 0, nc = 0, so = 0, no = 0;
  for (const it of D.items) { if (!PS.GROUP[it.g].exam) continue; const p = PS.pRecall(it, base); if (it.g === 'C') { sc += p; nc++; } else { so += p; no++; } }
  const est = 14 * (sc / nc) + 6 * (so / no);
  let streak = 0; for (let d = t; S.days[d] && S.days[d][0] > 0; d--) streak++; if (!streak) for (let d = t - 1; S.days[d] && S.days[d][0] > 0; d--) streak++;
  let a7 = 0, c7 = 0; for (let d = t - 6; d <= t; d++) if (S.days[d]) { a7 += S.days[d][0]; c7 += S.days[d][1]; }
  return { g, due, est, base, streak, today: S.days[t] || [0, 0, 0], acc7: a7 ? c7 / a7 : null, a7 };
};
PS.weak = () => {
  const D = PS.D, S = PS.S, agg = new Map(); const add = (k, label, filt, r) => { let a = agg.get(k); if (!a) agg.set(k, a = { label, filt, n: 0, ok: 0, items: 0 }); a.n += r[2]; a.ok += r[3]; a.items++; };
  for (const it of D.items) { const r = S.prog[it.id]; if (!r || !r[2]) continue; if (it.b >= 0) add('b' + it.b, D.barrios[it.b].n, { barrio: it.b }, r); if (it.c === 'C' && it.kind !== 'calle') add('k' + it.kind, (PS.KINDS.find(k => k[0] === it.kind) || [0, it.kind])[1], { kinds: [it.kind], groups: ['C'] }, r); if (it.g !== 'C') add('g' + it.g, PS.GROUP[it.g].n, { groups: [it.g] }, r); }
  return [...agg.values()].filter(a => a.n >= 12).map(a => (a.acc = a.ok / a.n, a)).sort((a, b) => a.acc - b.acc).slice(0, 6);
};

/* Selección de preguntas */
PS.filter = f => PS.D.items.filter(it => {
  if (f.groups && !f.groups.includes(it.g)) return false;
  if (f.parks && f.parks.length && !it.combos.some(c => f.parks.includes(c[0]))) return false;
  if (f.kinds && f.kinds.length && !(it.c === 'C' && f.kinds.includes(it.kind))) return false;
  if (f.distrito != null && f.distrito >= 0 && !(it.b >= 0 && PS.D.barrios[it.b].d === f.distrito)) return false;
  if (f.barrio != null && it.b !== f.barrio) return false;
  if (f.limite && !(it.combos.length > 1 && it.c !== 'P')) return false;
  if (f.ped && !it.ped) return false;
  if (f.text && !it.q.includes(norm(f.text))) return false;
  if (f.geo && it.x == null) return false;
  if (f.state === 'new' && PS.status(it) !== 0) return false;
  if (f.state === 'fail' && PS.status(it) !== 1) return false;
  if (f.state === 'due' && !PS.isDue(it)) return false;
  if (f.state === 'seen' && PS.status(it) === 0) return false;
  return true;
});
/* Orden inteligente: primero lo que falla, luego lo vencido, luego lo nuevo barrio a barrio */
PS.smartPick = (pool, n) => {
  const t = PS.today(), fail = [], due = [], fresh = [], rest = [];
  for (const it of pool) { const r = PS.S.prog[it.id]; if (!r || !r[2]) fresh.push(it); else if (r[0] === 0) fail.push(it); else if (r[1] <= t) due.push(it); else rest.push(it); }
  shuffle(fail); due.sort((a, b) => PS.S.prog[a.id][1] - PS.S.prog[b.id][1] || Math.random() - 0.5);
  // nuevas: se agrupan por barrio para aprender la ciudad por zonas, empezando por el barrio más avanzado
  const by = new Map(); for (const it of fresh) { let l = by.get(it.b); if (!l) by.set(it.b, l = []); l.push(it); }
  const order = [...by.entries()].sort((a, b) => a[1].length - b[1].length); const nf = []; for (const [, l] of order) nf.push(...shuffle(l));
  const out = fail.concat(due); const room = Math.max(n - out.length, Math.min(nf.length, Math.ceil(n * 0.25)));
  out.push(...nf.slice(0, room)); if (out.length < n) { rest.sort((a, b) => PS.S.prog[a.id][1] - PS.S.prog[b.id][1]); out.push(...rest.slice(0, n - out.length)); }
  const pick = out.slice(0, n); return shuffle(pick);
};
PS.examPick = (nStreets, nOther, withE) => {
  const st = shuffle(PS.D.items.filter(it => it.g === 'C')).slice(0, nStreets);
  const ot = shuffle(PS.D.items.filter(it => it.g !== 'C' && (PS.GROUP[it.g].exam || withE))).slice(0, nOther);
  return shuffle(st.concat(ot));
};

/* ------------------------------------------------------------------ rutas */
class Heap { constructor() { this.k = []; this.v = []; } push(k, v) { const K = this.k, V = this.v; let i = K.length; K.push(k); V.push(v); while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= K[i]) break;[K[p], K[i]] = [K[i], K[p]];[V[p], V[i]] = [V[i], V[p]]; i = p; } } pop() { const K = this.k, V = this.v, k = K[0], v = V[0], lk = K.pop(), lv = V.pop(); if (K.length) { K[0] = lk; V[0] = lv; let i = 0; for (; ;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < K.length && K[l] < K[m]) m = l; if (r < K.length && K[r] < K[m]) m = r; if (m === i) break;[K[m], K[i]] = [K[i], K[m]];[V[m], V[i]] = [V[i], V[m]]; i = m; } } return [k, v]; } get size() { return this.k.length; } }
const speed = e => { if (e.f === 2) return 1.6; const it = e.it >= 0 ? PS.D.items[e.it] : null; if (!it) return 6; if (it.kind === 'avenida' || it.kind === 'carretera') return 12.5; if (it.len > 1200) return 10.5; return 7; };
/* Camino más rápido respetando sentidos; cada cambio de calle penaliza para que salga un itinerario fácil de describir */
PS.route = (fromNode, targetNodes) => {
  const D = PS.D, E = D.edges, TURN = 14, dist = new Map(), prev = new Map(), h = new Heap();
  const endOf = s => (s & 1) ? E[s >> 1].u : E[s >> 1].v;
  for (const s of D.adj[fromNode]) { const e = E[s >> 1]; if (e.f === 1 && (s & 1)) continue; const c = e.len / speed(e); dist.set(s, c); h.push(c, s); }
  let goal = -1;
  while (h.size) {
    const [c, s] = h.pop(); if (c > dist.get(s)) continue; const w = endOf(s);
    if (targetNodes.has(w)) { goal = s; break; }
    const cur = E[s >> 1];
    for (const s2 of D.adj[w]) { const e = E[s2 >> 1]; if (e.i === cur.i) continue; if (e.f === 1 && (s2 & 1)) continue; const nc = c + e.len / speed(e) + (e.it !== cur.it ? TURN : 0); if (nc < (dist.has(s2) ? dist.get(s2) : Infinity)) { dist.set(s2, nc); prev.set(s2, s); h.push(nc, s2); } }
  }
  if (goal < 0) return null;
  const seq = []; for (let s = goal; s != null; s = prev.get(s)) seq.push(s); seq.reverse();
  const pts = [], steps = []; let total = 0;
  for (const s of seq) { const e = E[s >> 1], p = e.pts; total += e.len; if (s & 1) { for (let k = p.length - 2; k >= 0; k -= 2) pts.push(p[k], p[k + 1]); } else for (let k = 0; k < p.length; k += 2) pts.push(p[k], p[k + 1]); const last = steps[steps.length - 1]; if (last && last.it === e.it) last.len += e.len; else steps.push({ it: e.it, len: e.len, node: (s & 1) ? e.v : e.u }); }
  // se funden los tramos sin nombre cortos (enlaces, rotondas) con la calle anterior
  const clean = []; for (const st of steps) { if (st.it < 0 && st.len < 120 && clean.length) { clean[clean.length - 1].len += st.len; continue; } const l = clean[clean.length - 1]; if (l && l.it === st.it) l.len += st.len; else clean.push(st); }
  return { pts: new Float32Array(pts), steps: clean, dist: total, time: dist.get(goal) };
};
PS.routeTo = (park, it) => {
  const D = PS.D; let targets = new Set();
  if (it.edges.length) for (const ei of it.edges) { targets.add(D.edges[ei].u); targets.add(D.edges[ei].v); }
  else if (it.x != null) { const ne = PS.nearestEdge(it.x, it.y, 250); if (!ne) return null; targets.add(ne.e.u); targets.add(ne.e.v); }
  else return null;
  return PS.route(PS.PARKS[park].node, targets);
};

/* ------------------------------------------------------------------ nube: el progreso te sigue entre dispositivos
   Dos almacenes posibles con la misma lógica de mezcla: Firebase (si js/config.js tiene tu proyecto) o la cuenta de Claude. */
const NCH = 16, chunkOf = id => { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h % NCH; };
function startSync(be, C, onMerged) {
  const dirty = new Set(); let ok = false, busy = false, timer = 0, dead = false;
  const tell = () => { if (PS.onCloud) PS.onCloud(); };
  C.touch = ids => { if (ids) for (const id of ids) dirty.add('p' + chunkOf(id)); dirty.add('meta'); clearTimeout(timer); timer = setTimeout(flush, 4000); };
  async function flush() {
    if (dead || !ok || busy || !dirty.size) return; busy = true; const keys = [...dirty]; dirty.clear();
    try {
      for (const k of keys) {
        if (k === 'meta') await be.put('meta', { k: 'meta', days: PS.S.days, sims: PS.S.sims.slice(-80), set: PS.S.set, ts: PS.S.ts || 0 });
        else { const n = +k.slice(1), r = {}; for (const id in PS.S.prog) if (chunkOf(id) === n) r[id] = PS.S.prog[id]; await be.put(k, { k, r }); }
      }
      C.state = 'sincronizado';
    } catch (e) { keys.forEach(k => dirty.add(k)); C.state = 'sin conexión'; }
    busy = false; tell();
  }
  async function pull() {
    if (dead) return;
    try {
      const docs = await be.pullAll(); let changed = false; const remote = {};
      for (const v of docs) {
        if (!v) continue;
        if (v.k === 'meta') {
          for (const day in (v.days || {})) { const a = PS.S.days[day], b = v.days[day]; if (!a || b[0] > a[0]) { PS.S.days[day] = b.slice(); changed = true; } else if (a[0] > b[0]) dirty.add('meta'); }
          const have = new Set(PS.S.sims.map(s => s.t)); for (const s of (v.sims || [])) if (!have.has(s.t)) { PS.S.sims.push(s); changed = true; } PS.S.sims.sort((a, b) => a.t - b.t);
          if (v.set && (v.ts || 0) > (PS.S.ts || 0)) { PS.S.set = Object.assign(PS.S.set, v.set); PS.S.ts = v.ts; changed = true; }
        } else if (v.r) { Object.assign(remote, v.r); for (const id in v.r) { const a = PS.S.prog[id], b = v.r[id]; if (!a || (b[5] || 0) > (a[5] || 0)) { PS.S.prog[id] = b.slice(); changed = true; } } }
      }
      // lo que este dispositivo tiene más reciente sube
      for (const id in PS.S.prog) { const b = remote[id]; if (!b || (PS.S.prog[id][5] || 0) > (b[5] || 0)) dirty.add('p' + chunkOf(id)); }
      if (Object.keys(PS.S.days).length || PS.S.sims.length) dirty.add('meta');
      ok = true; C.state = 'sincronizado';
      if (changed) { PS.progVer++; try { localStorage.setItem(LS, JSON.stringify(PS.S)); } catch (e) { } if (onMerged) onMerged(); }
      if (dirty.size) flush();
    } catch (e) { C.state = 'sin conexión'; setTimeout(pull, 60000); }
    tell();
  }
  const vis = () => { if (document.visibilityState === 'hidden') flush(); else if (ok) pull(); };
  document.addEventListener('visibilitychange', vis);
  pull();
  return () => { dead = true; clearTimeout(timer); document.removeEventListener('visibilitychange', vis); };
}
const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error(src)); document.head.appendChild(s); });
PS.initCloud = async function (onMerged) {
  const tell = () => { if (PS.onCloud) PS.onCloud(); };
  const fc = PS.FIREBASE;
  if (fc && fc.projectId && !/PEGA/.test(fc.projectId)) {
    const C = PS.cloud = { kind: 'firebase', state: 'conectando', user: null, touch() { }, signIn() { }, signOut() { } }; tell();
    try {
      const V = 'https://www.gstatic.com/firebasejs/10.12.2/';
      await loadScript(V + 'firebase-app-compat.js'); await loadScript(V + 'firebase-auth-compat.js'); await loadScript(V + 'firebase-firestore-compat.js');
      const fb = window.firebase; fb.initializeApp(fc); const auth = fb.auth(), fs = fb.firestore(); let stop = null;
      C.signIn = async () => { const prov = new fb.auth.GoogleAuthProvider(); try { await auth.signInWithPopup(prov); } catch (e) { if (e && /popup/.test(e.code || '')) await auth.signInWithRedirect(prov); else { C.state = 'no se pudo iniciar sesión'; tell(); } } };
      C.signOut = () => auth.signOut();
      auth.onAuthStateChanged(u => {
        if (stop) { stop(); stop = null; } C.touch = () => { };
        if (!u) { C.user = null; C.state = 'sin sesión'; return tell(); }
        C.user = u.email || u.displayName || 'tu cuenta'; C.state = 'conectando'; tell();
        const col = fs.collection('users').doc(u.uid).collection('primera-salida');
        stop = startSync({ pullAll: async () => (await col.get({ source: 'server' })).docs.map(d => d.data()), put: (k, v) => col.doc(k).set(v) }, C, onMerged);
      });
    } catch (e) { C.state = 'sin conexión'; tell(); }
    return;
  }
  if (!window.claude || !window.claude.use) return;
  const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return;
  let uid; try { uid = await user.id(); } catch (e) { return; } if (!uid) return;
  const col = 'data/users/' + uid, C = PS.cloud = { kind: 'claude', state: 'conectando', touch() { } };
  startSync({ pullAll: async () => { const snap = await db.collection(col).get(); if (snap.metadata && snap.metadata.fromCache) throw new Error('cache'); return snap.docs.map(d => d.data()); }, put: (k, v) => db.doc(col + '/' + k).set(v) }, C, onMerged);
};
