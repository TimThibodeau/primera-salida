'use strict';
/* Primera Salida · plano vectorial propio (sin teselas): manzanas, viario, zonas de parque, dominio */
(function () {
  const PS = window.PS;
  const G = PS.G = { built: false };
  const poly = (path, r) => { path.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) path.lineTo(r[i], r[i + 1]); path.closePath(); };
  const line = (path, r) => { path.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) path.lineTo(r[i], r[i + 1]); };

  PS.buildGeometry = function () {
    const D = PS.D, B = D.base;
    G.land = new Path2D(); B.land.forEach(r => poly(G.land, r));
    G.sea = new Path2D(); poly(G.sea, B.sea);
    G.blocks = new Path2D(); B.blocks.forEach(r => poly(G.blocks, r));
    G.green = new Path2D(); B.green.forEach(g => poly(G.green, g.r));
    G.water = new Path2D(); B.water.forEach(r => line(G.water, r));
    G.minor = new Path2D(); G.major = new Path2D(); G.ped = new Path2D();
    for (const e of D.edges) { const it = e.it >= 0 ? D.items[e.it] : null; const big = it && (it.kind === 'avenida' || it.kind === 'carretera' || it.len > 1500); line(big ? G.major : G.minor, e.pts); if (e.f === 2) line(G.ped, e.pts); }
    G.zones = D.zones.map(z => { const p = new Path2D(); z.rings.forEach(r => poly(p, r)); return p; });
    G.barrios = new Path2D(); D.barrios.forEach(b => b.rings.forEach(r => poly(G.barrios, r)));
    G.itemPath = new Map(); G.masteryVer = -1; G.built = true;
  };
  const itemPath = it => { let p = G.itemPath.get(it.i); if (!p) { p = new Path2D(); for (const ei of it.edges) line(p, PS.D.edges[ei].pts); G.itemPath.set(it.i, p); } return p; };
  function masteryPaths() {
    if (G.masteryVer === PS.progVer) return G.mastery;
    const m = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    for (const it of PS.D.items) if (it.edges.length) { const st = PS.status(it); for (const ei of it.edges) line(m[st], PS.D.edges[ei].pts); }
    G.masteryVer = PS.progVer; return G.mastery = m;
  }

  let TH = null;
  function theme() {
    if (TH) return TH; const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
    TH = { out: v('--m-out'), land: v('--m-land'), block: v('--m-block'), green: v('--m-green'), sea: v('--m-sea'), road: v('--m-road'), road2: v('--m-road2'), ink: v('--ink'), muted: v('--muted'), hi: v('--hi'), ok: v('--ok'), bad: v('--bad'), warn: v('--warn'), panel: v('--panel'), parks: [0, 1, 2, 3, 4].map(i => v('--p' + i)), font: v('--f-body'), fontD: v('--f-display') };
    return TH;
  }
  PS.resetTheme = () => { TH = null; hatch.clear(); document.querySelectorAll('.vmap').forEach(el => el._vmap && el._vmap.draw()); };
  const hatch = new Map();
  function hatchPattern(ctx, color) { let c = hatch.get(color); if (!c) { c = document.createElement('canvas'); c.width = c.height = 20; const x = c.getContext('2d'); x.strokeStyle = color; x.lineWidth = 2.4; x.lineCap = 'square'; x.beginPath(); x.moveTo(-5, 15); x.lineTo(15, -5); x.moveTo(5, 25); x.lineTo(25, 5); x.stroke(); hatch.set(color, c); } return ctx.createPattern(c, 'repeat'); }

  class VMap {
    constructor(el, opt = {}) {
      this.el = el; el.classList.add('vmap'); el._vmap = this;
      this.cv = document.createElement('canvas'); el.appendChild(this.cv); this.ctx = this.cv.getContext('2d');
      this.cx = 18300; this.cy = 24300; this.s = 0.04; this.w = 0; this.h = 0;
      this.L = Object.assign({ zones: false, barrios: false, names: false, mastery: false, sentidos: false, pois: null, stations: true, dim: false }, opt.layers || {});
      this.hl = []; this.marks = []; this.routes = []; this.onTap = opt.onTap || null; this.interactive = opt.interactive !== false; this.anim = 0; this.raf = 0;
      this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(el); this.resize();
      if (this.interactive) this.bind();
    }
    destroy() { this.ro.disconnect(); cancelAnimationFrame(this.raf); cancelAnimationFrame(this.anim); this.el._vmap = null; this.cv.remove(); }
    resize() { const r = this.el.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); if (!r.width || !r.height) return; const first = !this.w; this.w = r.width; this.h = r.height; this.dpr = d; this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d); if (first && this.pendingFit) { const f = this.pendingFit; this.pendingFit = null; this.fit(...f); } this.draw(); }
    toScreen(x, y) { return [this.w / 2 + (x - this.cx) * this.s, this.h / 2 - (y - this.cy) * this.s]; }
    toWorld(sx, sy) { return [this.cx + (sx - this.w / 2) / this.s, this.cy - (sy - this.h / 2) / this.s]; }
    view(cx, cy, s) { this.cx = cx; this.cy = cy; this.s = Math.max(0.011, Math.min(7, s)); this.draw(); }
    fitScale(bb, pad) { return Math.min((this.w - 2 * pad) / Math.max(40, bb[2] - bb[0]), (this.h - 2 * pad) / Math.max(40, bb[3] - bb[1])); }
    fit(bb, pad = 40, maxS = 2.2, animate = false) {
      if (!this.w) { this.pendingFit = [bb, pad, maxS, false]; return; }
      const s = Math.min(maxS, this.fitScale(bb, pad)), cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
      animate ? this.fly(cx, cy, s) : this.view(cx, cy, s);
    }
    fly(cx, cy, s, ms = 650) {
      cancelAnimationFrame(this.anim); const a = { cx: this.cx, cy: this.cy, s: this.s }, t0 = performance.now();
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return this.view(cx, cy, s);
      const step = now => { let t = Math.min(1, (now - t0) / ms); t = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; this.cx = a.cx + (cx - a.cx) * t; this.cy = a.cy + (cy - a.cy) * t; this.s = Math.exp(Math.log(a.s) + (Math.log(s) - Math.log(a.s)) * t); this.render(); if (t < 1) this.anim = requestAnimationFrame(step); };
      this.anim = requestAnimationFrame(step);
    }
    home(animate) { this.fit([9500, 18200, 25500, 28800], 10, 1, animate); }
    draw() { if (this.raf) return; this.raf = requestAnimationFrame(() => { this.raf = 0; this.render(); }); }

    render() {
      if (!G.built || !this.w) return; const c = this.ctx, T = theme(), s = this.s, d = this.dpr, L = this.L;
      c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = T.out; c.fillRect(0, 0, this.cv.width, this.cv.height);
      const world = () => c.setTransform(d * s, 0, 0, -d * s, d * (this.w / 2 - this.cx * s), d * (this.h / 2 + this.cy * s));
      const px = n => n / s;   // píxeles -> unidades de mundo
      world(); c.lineJoin = 'round'; c.lineCap = 'round';
      c.fillStyle = T.land; c.fill(G.land); c.fillStyle = T.sea; c.fill(G.sea);
      c.fillStyle = T.green; c.fill(G.green);
      c.strokeStyle = T.sea; c.lineWidth = Math.max(px(1.2), 6); c.stroke(G.water);
      if (L.zones) {
        const Z = PS.D.zones;
        for (let i = 0; i < Z.length; i++) { c.globalAlpha = 0.34; c.fillStyle = T.parks[Z[i].p]; c.fill(G.zones[i]); }
        for (let i = 0; i < Z.length; i++) { if (Z[i].a < 0) continue; const p = hatchPattern(c, T.parks[Z[i].a]); p.setTransform(new DOMMatrix([1 / (d * s), 0, 0, -1 / (d * s), 0, 0])); c.globalAlpha = s > 0.6 ? 0.65 : 0.85; c.fillStyle = p; c.fill(G.zones[i]); }
        c.globalAlpha = 1;
      }
      c.globalAlpha = L.zones ? 0.38 : 1; c.fillStyle = T.block; if (s > 0.03) c.fill(G.blocks); c.globalAlpha = 1;
      // viario
      if (L.mastery) {
        const M = masteryPaths(), col = [T.road2, T.bad, T.warn, T.ok], wd = [1, 2.2, 2, 2];
        for (const k of [0, 2, 3, 1]) { c.strokeStyle = col[k]; c.lineWidth = px(wd[k] * (s > 0.2 ? 1.6 : 1)); c.globalAlpha = k ? 1 : 0.55; c.stroke(M[k]); } c.globalAlpha = 1;
      } else {
        c.strokeStyle = T.road; if (s > 0.045) { c.lineWidth = px(s > 0.4 ? 1.4 : 0.8); c.stroke(G.minor); }
        c.strokeStyle = T.road2; c.lineWidth = px(s > 0.4 ? 3 : s > 0.08 ? 1.8 : 1.1); c.stroke(G.major);
      }
      if (L.barrios) { c.strokeStyle = T.muted; c.globalAlpha = 0.7; c.lineWidth = px(1); c.setLineDash([px(4), px(4)]); c.stroke(G.barrios); c.setLineDash([]); c.globalAlpha = 1; }
      if (L.zones) { c.strokeStyle = T.ink; c.globalAlpha = 0.85; c.lineWidth = px(1.6); for (const z of G.zones) c.stroke(z); c.globalAlpha = 1; }
      for (const r of this.routes) { c.strokeStyle = T.panel; c.lineWidth = px(9); c.beginPath(); line(c, r.pts); c.stroke(); c.strokeStyle = r.color; c.lineWidth = px(5); if (r.dash) c.setLineDash([px(9), px(8)]); c.beginPath(); line(c, r.pts); c.stroke(); c.setLineDash([]); }
      for (const h of this.hl) { if (!h.it.edges.length) continue; const p = itemPath(h.it); c.strokeStyle = T.panel; c.lineWidth = px((h.w || 5) + 4); c.stroke(p); c.strokeStyle = h.color || T.hi; c.lineWidth = px(h.w || 5); c.stroke(p); }
      if (L.sentidos && s > 0.3) this.drawSentidos(c, T, px);
      // --- capa en píxeles
      c.setTransform(d, 0, 0, d, 0, 0); c.textAlign = 'center'; c.textBaseline = 'middle';
      const boxes = []; const free = (x, y, w, h) => { for (const b of boxes) if (x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1]) return false; boxes.push([x, y, w, h]); return true; };
      const halo = (txt, x, y) => { c.lineWidth = 3.5; c.strokeStyle = T.land; c.strokeText(txt, x, y); c.fillText(txt, x, y); };
      if (L.stations) for (let i = 0; i < 5; i++) { const P = PS.PARKS[i], [x, y] = this.toScreen(P.x, P.y); if (x < -20 || y < -20 || x > this.w + 20 || y > this.h + 20) continue; c.fillStyle = T.parks[i]; c.strokeStyle = T.panel; c.lineWidth = 2.5; c.beginPath(); c.roundRect(x - 10, y - 10, 20, 20, 5); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = `700 12px ${T.fontD}`; c.fillText(P.n[0], x, y + 1); boxes.push([x - 12, y - 12, 24, 24]); }
      for (const mk of this.marks) { const [x, y] = this.toScreen(mk.x, mk.y); c.fillStyle = mk.color || T.hi; c.strokeStyle = T.panel; c.lineWidth = 3; c.beginPath(); if (mk.type === 'guess') { c.arc(x, y, 7, 0, 7); c.fill(); c.stroke(); c.fillStyle = T.panel; c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); } else { c.arc(x, y, mk.r || 8, 0, 7); c.fill(); c.stroke(); } boxes.push([x - 9, y - 9, 18, 18]); if (mk.label) { c.font = `600 12.5px ${T.font}`; c.fillStyle = T.ink; halo(mk.label, x, y - 18); boxes.push([x - 60, y - 26, 120, 16]); } }
      if (mk2(this)) { const g = this.guessLine; const a = this.toScreen(g[0], g[1]), b = this.toScreen(g[2], g[3]); c.strokeStyle = T.ink; c.setLineDash([5, 5]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.setLineDash([]); }
      if (L.pois) this.drawPois(c, T, free, halo);
      if (L.zones && s < 0.5) { for (const z of PS.D.zones) { const [x, y] = this.toScreen(z.x, z.y); if (x < 0 || y < 0 || x > this.w || y > this.h) continue; const t1 = PS.PARKS[z.p].n.toUpperCase(), t2 = z.a >= 0 ? 'apoya ' + PS.PARKS[z.a].n : ''; c.font = `700 ${s > 0.1 ? 15 : 12}px ${T.fontD}`; const w = Math.max(c.measureText(t1).width, 60); if (!free(x - w / 2, y - 10, w, 26)) continue; c.fillStyle = T.ink; halo(t1, x, y - 4); if (t2 && s > 0.045) { c.font = `500 10.5px ${T.font}`; halo(t2, x, y + 9); } } }
      if (L.barrios && s > 0.07 && s < 1.2) { c.font = `600 10.5px ${T.font}`; c.fillStyle = T.muted; for (const b of PS.D.barrios) { const [x, y] = this.toScreen(b.x, b.y); if (x < 0 || y < 0 || x > this.w || y > this.h) continue; const t = b.n.toUpperCase(), w = c.measureText(t).width; if (free(x - w / 2, y - 7, w, 14)) { c.save(); c.letterSpacing = '0.6px'; halo(t, x, y); c.restore(); } } }
      if (L.names && s > 0.4) this.drawNames(c, T, free);
      if (L.dim) { c.fillStyle = T.out; c.globalAlpha = 0.45; c.fillRect(0, 0, this.w, this.h); c.globalAlpha = 1; }
    }
    visibleEdges() { const D = PS.D, [x0, y1] = this.toWorld(0, 0), [x1, y0] = this.toWorld(this.w, this.h), C = D.CELL, seen = new Set(), out = []; for (let gx = Math.floor(x0 / C); gx <= Math.floor(x1 / C); gx++) for (let gy = Math.floor(y0 / C); gy <= Math.floor(y1 / C); gy++) { const l = D.grid.get(gx * 4096 + gy); if (l) for (const ei of l) if (!seen.has(ei)) { seen.add(ei); out.push(D.edges[ei]); } } return out; }
    drawSentidos(c, T, px) {
      c.strokeStyle = T.ok; c.lineWidth = px(2.5); c.setLineDash([px(2), px(5)]); c.stroke(G.ped); c.setLineDash([]);
      c.fillStyle = T.ink; const a = px(5.5);
      for (const e of this.visibleEdges()) { if (e.f !== 1 || e.len * this.s < 26) continue; const p = e.pts; let acc = 0, half = e.len / 2; for (let k = 2; k < p.length; k += 2) { const dx = p[k] - p[k - 2], dy = p[k + 1] - p[k - 1], l = Math.hypot(dx, dy); if (acc + l >= half && l > 0) { const t = (half - acc) / l, x = p[k - 2] + dx * t, y = p[k - 1] + dy * t, ux = dx / l, uy = dy / l; c.beginPath(); c.moveTo(x + ux * a, y + uy * a); c.lineTo(x - ux * a - uy * a * 0.7, y - uy * a + ux * a * 0.7); c.lineTo(x - ux * a + uy * a * 0.7, y - uy * a - ux * a * 0.7); c.closePath(); c.fill(); break; } acc += l; } }
    }
    drawNames(c, T, free) {
      const D = PS.D, best = new Map();
      for (const e of this.visibleEdges()) { if (e.it < 0) continue; const b = best.get(e.it); if (!b || e.len > b.len) best.set(e.it, e); }
      const list = [...best.values()].sort((a, b) => D.items[b.it].len - D.items[a.it].len); let n = 0;
      c.fillStyle = T.ink; c.strokeStyle = T.land; c.lineWidth = 3.2;
      for (const e of list) {
        if (n > 140) break; const it = D.items[e.it], big = it.len > 1200 || it.kind === 'avenida'; const txt = PS.short(it); c.font = `${big ? 600 : 500} ${big ? 12 : 11}px ${T.font}`; const tw = c.measureText(txt).width;
        if (e.len * this.s < tw * 0.75) continue;
        const p = e.pts, m = (p.length >> 2) << 1, i0 = Math.max(0, m - 2), i1 = Math.min(p.length - 2, i0 + 2); const [x, y] = this.toScreen((p[i0] + p[i1]) / 2, (p[i0 + 1] + p[i1 + 1]) / 2); if (x < 0 || y < 0 || x > this.w || y > this.h) continue;
        let ang = -Math.atan2(p[p.length - 1] - p[1], p[p.length - 2] - p[0]); if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
        const bw = Math.abs(Math.cos(ang)) * tw + Math.abs(Math.sin(ang)) * 12, bh = Math.abs(Math.sin(ang)) * tw + Math.abs(Math.cos(ang)) * 12; if (!free(x - bw / 2, y - bh / 2, bw, bh)) continue;
        c.save(); c.translate(x, y); c.rotate(ang); c.strokeText(txt, 0, 0); c.fillText(txt, 0, 0); c.restore(); n++;
      }
    }
    drawPois(c, T, free, halo) {
      const set = this.L.pois, [x0, y1] = this.toWorld(0, 0), [x1, y0] = this.toWorld(this.w, this.h), s = this.s; this.poiShown = [];
      const col = { M: '#B4572E', H: T.bad, G: '#6C4BC9', K: '#0E8FA3', R: T.warn, E: T.muted, P: T.ink, S: T.ok };
      for (const it of PS.D.items) { if (it.c === 'C' || it.x == null || !set.has(it.g) || it.x < x0 || it.x > x1 || it.y < y0 || it.y > y1) continue; const [x, y] = this.toScreen(it.x, it.y); c.fillStyle = col[it.g] || T.ink; c.strokeStyle = T.panel; c.lineWidth = 1.5; const r = s > 0.5 ? 5.5 : s > 0.15 ? 4 : 2.6; c.beginPath(); c.rect(x - r, y - r, 2 * r, 2 * r); c.fill(); if (s > 0.15) c.stroke(); this.poiShown.push([x, y, it]); }
      if (s > 0.8) { c.font = `600 11px ${T.font}`; c.fillStyle = T.ink; let n = 0; for (const [x, y, it] of this.poiShown) { if (n > 40) break; const t = it.n.length > 34 ? it.n.slice(0, 32) + '…' : it.n, w = c.measureText(t).width; if (free(x - w / 2, y - 22, w, 13)) { halo(t, x, y - 15); n++; } } }
    }
    hit(sx, sy) {
      if (this.L.pois && this.poiShown) { let b = null, bd = 16; for (const [x, y, it] of this.poiShown) { const d = Math.hypot(x - sx, y - sy); if (d < bd) { bd = d; b = it; } } if (b) return b; }
      const [x, y] = this.toWorld(sx, sy), ne = PS.nearestEdge(x, y, 14 / this.s, true); return ne ? PS.D.items[ne.e.it] : null;
    }
    bind() {
      const cv = this.cv, P = new Map(); let moved = 0, t0 = 0, pinch = 0;
      cv.style.touchAction = 'none';
      const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      cv.addEventListener('pointerdown', e => { cancelAnimationFrame(this.anim); cv.setPointerCapture(e.pointerId); P.set(e.pointerId, pos(e)); if (P.size === 1) { moved = 0; t0 = performance.now(); } if (P.size === 2) { const [a, b] = [...P.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); moved = 99; } });
      cv.addEventListener('pointermove', e => {
        if (!P.has(e.pointerId)) return; const p = pos(e), o = P.get(e.pointerId); P.set(e.pointerId, p);
        if (P.size === 1) { const dx = p[0] - o[0], dy = p[1] - o[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 5) { this.cx -= dx / this.s; this.cy += dy / this.s; this.draw(); } }
        else if (P.size === 2) { const [a, b] = [...P.values()], dist = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (pinch > 0) this.zoomAt(mx, my, dist / pinch); pinch = dist; }
      });
      const up = e => { if (!P.has(e.pointerId)) return; const p = P.get(e.pointerId); P.delete(e.pointerId); if (P.size === 0 && moved <= 5 && performance.now() - t0 < 600 && e.type === 'pointerup' && this.onTap) { const [x, y] = this.toWorld(p[0], p[1]); this.onTap({ x, y, sx: p[0], sy: p[1], item: this.hit(p[0], p[1]) }); } };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      cv.addEventListener('wheel', e => { e.preventDefault(); const p = pos(e); this.zoomAt(p[0], p[1], Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022))); }, { passive: false });
      cv.addEventListener('dblclick', e => { const p = pos(e), [x, y] = this.toWorld(p[0], p[1]); this.fly(x, y, this.s * 2, 300); });
    }
    zoomAt(sx, sy, k) { const [x, y] = this.toWorld(sx, sy); this.s = Math.max(0.011, Math.min(7, this.s * k)); this.cx = x - (sx - this.w / 2) / this.s; this.cy = y + (sy - this.h / 2) / this.s; this.draw(); }
    zoom(k) { this.fly(this.cx, this.cy, this.s * k, 250); }
    focusItem(it, animate = true, pad = 70, maxS = 1.6, m = 180) {
      if (it.bb) { const bb = it.bb; this.fit([bb[0] - m, bb[1] - m, bb[2] + m, bb[3] + m], pad, maxS, animate); }
      else if (it.x != null) { const s = Math.min(maxS, 0.6); animate ? this.fly(it.x, it.y, s) : this.view(it.x, it.y, s); }
    }
  }
  const mk2 = m => !!m.guessLine;
  PS.VMap = VMap;
})();
