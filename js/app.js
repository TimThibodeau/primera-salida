'use strict';
/* Primera Salida · pantallas */
(function () {
  const PS = window.PS, { esc, fmt, shuffle } = PS, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const view = $('#view'); let map = null, keyH = null, timerH = 0;
  const pcol = i => `var(--p${i})`;
  const comboHTML = (p, a, pct) => `<span class="combo"><i style="background:${pcol(p)}"></i>${PS.PARKS[p].n}${a >= 0 ? ` <em>apoya</em> <i style="background:${pcol(a)}"></i>${PS.PARKS[a].n}` : ''}${pct ? ` <em>${pct} %</em>` : ''}</span>`;
  const answerHTML = it => it.split && it.c !== 'P' ? it.split.filter(s => s[2] >= 10).map(s => comboHTML(s[0], s[1], s[2])).join('') : it.combos.map(c => comboHTML(c[0], c[1])).join(it.c === 'P' ? '' : '');
  const zoomer = () => `<div class="zoomer"><button data-z="2" aria-label="Acercar">+</button><button data-z="0.5" aria-label="Alejar">−</button><button data-z="home" aria-label="Ver toda la ciudad" style="font-size:15px">⌂</button></div>`;
  function mountMap(el, opt) { if (map) map.destroy(); map = new PS.VMap(el, opt); el.insertAdjacentHTML('beforeend', zoomer()); el.querySelector('.zoomer').onclick = e => { const z = e.target.dataset.z; if (!z) return; z === 'home' ? map.home(true) : map.zoom(+z); }; return map; }
  function clean() { if (map) { map.destroy(); map = null; } if (keyH) { document.removeEventListener('keydown', keyH); keyH = null; } clearInterval(timerH); }
  function keys(fn) { if (keyH) document.removeEventListener('keydown', keyH); keyH = e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; fn(e); }; document.addEventListener('keydown', keyH); }
  const itemMeta = it => { const parts = []; if (it.c !== 'C' && it.sub) parts.push(esc(it.sub)); const w = PS.where(it); if (w) parts.push(esc(w)); if (it.c === 'C' && it.len) parts.push(it.len >= 1000 ? fmt(it.len / 1000, 1) + ' km' : fmt(it.len) + ' m'); return parts.join(' · '); };
  const crossHTML = it => it.cross && it.cross.length ? `<p><span class="muted">Cruza con </span>${it.cross.slice(0, 5).map(i => esc(PS.short(PS.D.items[i]))).join(', ')}</p>` : '';
  const groupLabel = it => it.c === 'C' ? (PS.KINDS.find(k => k[0] === it.kind) || [0, 'Vía'])[1].replace(/s$/, '').replace('Calle', 'Calle') : PS.GROUP[it.g].one;

  /* ============================================================ INICIO */
  function inicio() {
    const st = PS.stats(), S = PS.S, G = st.g; let tot = [0, 0, 0, 0, 0];
    for (const g of PS.GROUPS) if (g.exam) for (let k = 0; k < 5; k++) tot[k] += G[g.k][k];
    const dom = tot[3] / tot[4], seen = (tot[1] + tot[2] + tot[3]) / tot[4];
    let days = ''; if (S.set.exam) { const d = Math.ceil((new Date(S.set.exam + 'T09:00') - Date.now()) / 864e5); days = d >= 0 ? `Faltan <b class="num">${d}</b> días para el examen` : 'Examen pasado'; }
    const newToday = Math.max(0, S.set.size - st.due);
    const weak = PS.weak();
    const t = PS.today(); let act = ''; const start = t - 7 * 12 + 1 - ((new Date().getDay() + 6) % 7 - 6) % 7;
    for (let d = t - 83; d <= t; d++) { const n = S.days[d] ? S.days[d][0] : 0; act += `<i class="${n > 150 ? 'l3' : n > 50 ? 'l2' : n > 0 ? 'l1' : ''}" title="${n} respuestas"></i>`; }
    const cov = PS.GROUPS.map(g => { const a = G[g.k]; if (!a[4]) return ''; const w = k => (100 * a[k] / a[4]).toFixed(1); return `<div>${g.n}${g.exam ? '' : ' <small class="muted">· opcional</small>'}</div><div class="bar" title="${a[3]} dominadas, ${a[2]} aprendiendo, ${a[1]} fallando, ${a[0]} sin ver"><span class="b3" style="width:${w(3)}%"></span><span class="b2" style="width:${w(2)}%"></span><span class="b1" style="width:${w(1)}%"></span></div><div class="num muted" style="text-align:right">${a[3]}/${a[4]}</div>`; }).join('');
    const sims = S.sims.slice(-12);
    view.innerHTML = `<div class="page">
      <div class="top"><div><p class="eyebrow">Callejero operativo · Bombers València</p><h1>Controla la ciudad</h1></div><button class="chip" id="loginBanner" style="border-color:var(--hi)" ${PS.cloud && PS.cloud.state === 'sin sesión' ? '' : 'hidden'}>Inicia sesión para guardar tu progreso en la nube</button>${days ? `<div class="count">${days}</div>` : `<button class="chip" id="setExam">Poner fecha de examen</button>`}</div>
      <section class="hero">
        <div id="hmap" style="position:relative"><div class="hero-leg"><span><i style="background:var(--ok)"></i>Dominada</span><span><i style="background:var(--warn)"></i>Aprendiendo</span><span><i style="background:var(--bad)"></i>Fallando</span></div></div>
        <div class="hero-side">
          <div><p class="eyebrow">Nota estimada hoy</p><div class="score num">${fmt(st.est, 1)}<small> / 20</small></div>
          <p style="margin-top:10px">${seen < 0.03 ? 'Todavía es una estimación a ciegas. Con las primeras sesiones se ajusta a lo que sabes de verdad.' : `Dominas el <b style="color:#fff">${fmt(dom * 100)} %</b> de lo que puede caer y has visto el ${fmt(seen * 100)} %. Cada calle se enciende en el plano cuando la dominas.`}</p></div>
          <div class="row"><button class="btn hi grow" id="goToday">Sesión de hoy · ${st.due ? st.due + ' repasos' : 'empezar'}${st.due && newToday ? ' + nuevas' : ''}</button></div>
        </div>
      </section>
      <section class="tiles">
        <div class="tile"><p class="eyebrow">Repasos pendientes</p><b class="num">${fmt(st.due)}</b></div>
        <div class="tile"><p class="eyebrow">Respondidas hoy</p><b class="num">${fmt(st.today[0])}</b></div>
        <div class="tile"><p class="eyebrow">Acierto 7 días</p><b class="num">${st.acc7 == null ? '–' : fmt(st.acc7 * 100) + ' %'}</b></div>
        <div class="tile"><p class="eyebrow">Racha</p><b class="num">${st.streak} ${st.streak === 1 ? 'día' : 'días'}</b></div>
      </section>
      <section class="two">
        <div class="card" style="display:flex;flex-direction:column;gap:16px"><div class="row" style="justify-content:space-between"><h3>Cobertura por bloque</h3><div class="legend"><span><i style="background:var(--ok)"></i>Dominadas</span><span><i style="background:var(--warn)"></i>Aprendiendo</span><span><i style="background:var(--bad)"></i>Fallando</span></div></div><div class="cov">${cov}</div></div>
        <div class="card" style="display:flex;flex-direction:column;gap:14px"><h3>${weak.length ? 'Donde más fallas' : 'Sets que suelen costar'}</h3><div class="weak">${weak.length ? weak.map((w, i) => `<button data-weak="${i}"><span>${esc(w.label)}<br><small class="muted">${w.items} vistas</small></span><b class="num">${fmt(w.acc * 100)} %</b></button>`).join('') : `<button data-preset="ped"><span>Calles de pedanías</span><b>→</b></button><button data-preset="cam"><span>Caminos, entradores y sendas</span><b>→</b></button><button data-preset="mon"><span>Museos y monumentos</span><b>→</b></button><button data-preset="lim"><span>Calles límite entre zonas</span><b>→</b></button>`}</div>${weak.length ? '<p class="muted" style="font-size:13.5px">Toca uno para entrenar solo eso.</p>' : ''}</div>
      </section>
      <section class="two">
        <div class="card" style="display:flex;flex-direction:column;gap:14px"><h3>Actividad · 12 semanas</h3><div class="act">${act}</div></div>
        <div class="card" style="display:flex;flex-direction:column;gap:12px"><h3>Simulacros</h3>${sims.length ? `<div class="row" style="align-items:flex-end;gap:5px;height:74px">${sims.map(s => `<div title="${s.full}/${s.n}" style="flex:1;max-width:26px;background:${s.full / s.n >= 0.9 ? 'var(--ok)' : s.full / s.n >= 0.7 ? 'var(--warn)' : 'var(--bad)'};height:${Math.max(6, 100 * s.full / s.n)}%;border-radius:4px 4px 0 0"></div>`).join('')}</div><p class="muted" style="font-size:13.5px">Último: <b class="num" style="color:var(--ink)">${sims[sims.length - 1].full}/${sims[sims.length - 1].n}</b> · media ${fmt(sims.reduce((a, s) => a + 20 * s.full / s.n, 0) / sims.length, 1)} sobre 20</p>` : '<p class="muted">Aún no has hecho ninguno. Son 20 preguntas sin pistas y sin corrección hasta el final, como en el supuesto.</p>'}<button class="btn ghost sm" data-go="simulacro" style="align-self:flex-start">Hacer un simulacro</button></div>
      </section></div>`;
    const m = new PS.VMap($('#hmap'), { interactive: false, layers: { mastery: true, stations: true } }); map = m; m.home();
    $('#hmap').onclick = () => { ATLAS.layers.mastery = true; go('atlas'); };
    $('#goToday').onclick = () => startTraining({ groups: PS.GROUPS.filter(g => g.exam).map(g => g.k) }, 'zona', PS.S.set.size, 'smart');
    const se = $('#setExam'); if (se) se.onclick = settings; $('#loginBanner').onclick = () => PS.cloud && PS.cloud.signIn();
    $$('[data-weak]').forEach(b => b.onclick = () => startTraining(weak[+b.dataset.weak].filt, 'zona', 30, 'smart'));
    const PRE = { ped: { ped: true, groups: ['C'] }, cam: { groups: ['C'], kinds: ['camino', 'entrador', 'senda'] }, mon: { groups: ['M'] }, lim: { limite: true, groups: ['C'] } };
    $$('[data-preset]').forEach(b => b.onclick = () => startTraining(PRE[b.dataset.preset], 'zona', 30, 'smart'));
  }

  /* ============================================================ ENTRENAR */
  const T = { f: { groups: ['C', 'M', 'H', 'G', 'P', 'K', 'R'], parks: [], kinds: [], distrito: -1, limite: false, ped: false, text: '', state: '' }, mode: 'zona', size: 30 };
  function entrenar() {
    const f = T.f, D = PS.D;
    const chip = (attr, val, label, on, sw) => `<button class="chip" data-${attr}="${val}" aria-pressed="${on}">${sw ? `<i style="background:${sw}"></i>` : ''}${label}</button>`;
    view.innerHTML = `<div class="page">
      <div class="top"><div><p class="eyebrow">Entrenar</p><h1>Monta tu sesión</h1></div></div>
      <div class="card" style="display:flex;flex-direction:column;gap:20px">
        <div class="field"><span class="lab">Tipo de pregunta</span><div class="seg" id="mode">${[['zona', 'Qué parques'], ['situar', 'Situar en el plano'], ['identificar', 'Reconocer la calle'], ['mixto', 'Mixto']].map(m => `<button data-mode="${m[0]}" aria-pressed="${T.mode === m[0]}">${m[1]}</button>`).join('')}</div><p class="muted" id="modeHelp" style="font-size:14px"></p></div>
        <div class="field"><span class="lab">Qué entra</span><div class="chips">${PS.GROUPS.map(g => chip('g', g.k, g.n, f.groups.includes(g.k))).join('')}</div></div>
        <div class="field"><span class="lab">Parque que actúa</span><div class="chips">${PS.PARKS.map((p, i) => chip('p', i, p.n, f.parks.includes(i), pcol(i))).join('')}</div></div>
        <div class="field"><span class="lab">Tipo de vía <small class="muted" style="font-weight:400">(solo calles)</small></span><div class="chips">${PS.KINDS.map(k => chip('k', k[0], k[1], f.kinds.includes(k[0]))).join('')}</div></div>
        <div class="row"><div class="field"><label for="fDist">Distrito</label><select id="fDist"><option value="-1">Toda la ciudad</option>${D.distritos.map((d, i) => `<option value="${i}" ${f.distrito === i ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></div>
          <div class="field"><label for="fState">Estado</label><select id="fState">${[['', 'Cualquiera'], ['due', 'Repasos pendientes'], ['fail', 'Las que estoy fallando'], ['new', 'Las que no he visto'], ['seen', 'Las ya vistas']].map(o => `<option value="${o[0]}" ${f.state === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></div>
          <div class="field grow"><label for="fText">El nombre contiene</label><input type="text" id="fText" placeholder="alquería, mestre, sant…" value="${esc(f.text)}"></div></div>
        <div class="chips">${chip('t', 'limite', 'Solo calles límite entre zonas', f.limite)}${chip('t', 'ped', 'Solo pedanías', f.ped)}</div>
        <div class="row" style="justify-content:space-between;border-top:1px solid var(--line);padding-top:18px"><div><b class="num" id="cnt" style="font:700 30px var(--f-display)"></b> <span class="muted">elementos cumplen el filtro</span></div>
          <div class="row"><div class="seg" id="size">${[10, 20, 30, 50, 100].map(n => `<button data-n="${n}" aria-pressed="${T.size === n}">${n}</button>`).join('')}</div><button class="btn hi" id="start">Empezar</button></div></div>
      </div>
      <p class="muted" style="font-size:14px;max-width:70ch">El orden lo pone el repaso espaciado: primero lo que estás fallando, después lo que toca repasar hoy y luego material nuevo, agrupado por barrios para que lo aprendas por zonas. Un fallo vuelve a salir dentro de la misma sesión.</p></div>`;
    const HELP = { zona: 'Como en el examen: sale el nombre a pecho y dices qué parque actúa y cuál apoya. Al responder, el plano vuela hasta el sitio.', situar: 'Sale el nombre y tocas en un plano mudo dónde está. Es lo que de verdad fija el callejero.', identificar: 'Se ilumina una calle en el plano mudo y eliges su nombre entre las de alrededor.', mixto: 'Mezcla los tres tipos de pregunta.' };
    const upd = () => { const ff = Object.assign({}, f, { geo: T.mode === 'situar' || T.mode === 'identificar' }); if (T.mode === 'identificar') ff.groups = f.groups.filter(g => g === 'C'); $('#cnt').textContent = fmt(PS.filter(ff).length); $('#modeHelp').textContent = HELP[T.mode]; };
    upd();
    view.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; const tog = (arr, v) => { const i = arr.indexOf(v); i >= 0 ? arr.splice(i, 1) : arr.push(v); b.setAttribute('aria-pressed', i < 0); };
      if (d.mode) { T.mode = d.mode; $$('#mode button').forEach(x => x.setAttribute('aria-pressed', x === b)); } else if (d.g) tog(f.groups, d.g); else if (d.p) tog(f.parks, +d.p); else if (d.k) tog(f.kinds, d.k); else if (d.t) { f[d.t] = !f[d.t]; b.setAttribute('aria-pressed', f[d.t]); } else if (d.n) { T.size = +d.n; $$('#size button').forEach(x => x.setAttribute('aria-pressed', x === b)); } else if (b.id === 'start') { view.onclick = null; return startTraining(f, T.mode, T.size, 'smart'); } else return; upd(); };
    $('#fDist').onchange = e => { f.distrito = +e.target.value; upd(); }; $('#fState').onchange = e => { f.state = e.target.value; upd(); }; $('#fText').oninput = e => { f.text = e.target.value; upd(); };
  }

  function startTraining(filt, mode, size, how, fixed) {
    view.onclick = null; clean();
    const f = Object.assign({}, filt, { geo: mode === 'situar' || mode === 'identificar' }); if (mode === 'identificar') f.groups = (f.groups || ['C']).filter(g => g === 'C');
    const list = fixed || PS.smartPick(PS.filter(f), size);
    if (!list.length) { view.innerHTML = `<div class="page"><div class="card"><h2>Nada que preguntar</h2><p class="muted" style="margin:8px 0 16px">Ningún elemento cumple ese filtro. Prueba a quitar alguna condición.</p><button class="btn" data-go="entrenar">Volver</button></div></div>`; return; }
    const R = { list: list.slice(), i: 0, mode, filt, size, log: [], again: new Set(), t0: 0, done: false };
    view.innerHTML = `<div class="run"><div class="side" id="side"></div><div id="rmap"></div></div>`;
    mountMap($('#rmap'), { onTap: ev => R.onTap && R.onTap(ev) }); map.home();
    const side = $('#side');
    const head = (it, kind) => `<div class="row" style="justify-content:space-between"><span class="eyebrow num">${R.i + 1} de ${R.list.length}</span><button class="link" id="quit">Terminar</button></div><div class="prog"><i style="width:${100 * R.i / R.list.length}%"></i></div>`;
    const plate = (it, label, hideName) => `<div class="plate"><div class="plate-in"><small>${esc(label)}</small><h2>${hideName ? '¿Qué calle es?' : esc(PS.name(it))}</h2>${!hideName && PS.alt(it) ? `<p>${esc(PS.alt(it))}</p>` : ''}${!hideName && PS.S.set.hints && it.c !== 'C' && it.sub ? `<p>${esc(it.sub)}</p>` : ''}</div></div>`;
    const nextBtn = () => `<button class="btn" id="next">${R.i + 1 < R.list.length ? 'Siguiente' : 'Ver resultado'} <small style="opacity:.6;font-weight:500">↵</small></button>`;
    const reveal = (it, color) => { map.L.zones = true; map.L.names = true; map.L.dim = false; map.L.pois = null; map.hl = [{ it, color: color || `${getComputedStyle(document.documentElement).getPropertyValue('--p' + it.pp)}` }]; map.marks = it.edges.length || it.x == null ? map.marks : map.marks.concat([{ x: it.x, y: it.y, color: getComputedStyle(document.documentElement).getPropertyValue('--p' + it.pp), label: PS.name(it).slice(0, 40) }]); if (it.x != null) map.focusItem(it, true, 70, 0.85, 380); else { map.home(true); } map.draw(); };
    const facts = it => `<div>${answerHTML(it)}</div>${it.combos.length > 1 && it.c !== 'P' ? '<p class="muted" style="font-size:14px">Calle límite: toca dos zonas. Se da por buena cualquiera de las dos.</p>' : ''}<p>${itemMeta(it)}</p>${crossHTML(it)}${it.x == null ? '<p class="muted" style="font-size:14px">Sin situación en el plano.</p>' : ''}`;
    const bindCommon = () => { $('#quit').onclick = finish; const n = $('#next'); if (n) { n.onclick = next; n.focus({ preventScroll: true }); } };
    function next() { R.i++; if (R.i >= R.list.length) return finish(); ask(); }
    function ask() {
      const it = R.list[R.i]; let m = R.mode; if (m === 'mixto') { const r = Math.random(); m = it.x == null ? 'zona' : r < 0.55 ? 'zona' : (r < 0.8 || it.c !== 'C' || !it.edges.length) ? 'situar' : 'identificar'; }
      R.t0 = performance.now(); R.onTap = null; map.hl = []; map.marks = []; map.routes = []; map.guessLine = null; map.L.zones = false; map.L.names = false; map.L.pois = null;
      ({ zona: askZona, situar: askSituar, identificar: askIdent })[m](it);
    }
    function askZona(it) {
      map.L.dim = true; map.home(true);
      const row = (r, lab) => `<div><p class="lbl">${lab}</p><div class="parks" data-row="${r}">${PS.PARKS.map((p, i) => `<button class="pk" style="--pc:${pcol(i)}" data-v="${i}" aria-pressed="false"><kbd>${i + 1}</kbd><i></i>${p.n}</button>`).join('')}</div></div>`;
      side.innerHTML = head(it) + plate(it, groupLabel(it)) + row('p', it.c === 'P' ? 'Parque que actúa (vale cualquiera de los suyos)' : 'Parque que actúa') + (it.needA ? row('a', 'Parque que apoya') : '') + `<div id="fb"></div>`;
      let p = -1, a = -1, done = false;
      const pick = (r, v) => { if (done) return; if (r === 'p') p = v; else a = v; $$(`.parks[data-row="${r}"] .pk`).forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === v)); if (p >= 0 && (!it.needA || a >= 0)) submit(); };
      side.onclick = e => { const b = e.target.closest('.pk'); if (b) pick(b.parentNode.dataset.row, +b.dataset.v); };
      keys(e => { if (done) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } return; } const n = +e.key; if (n >= 1 && n <= 5) pick(p < 0 ? 'p' : (it.needA ? 'a' : 'p'), n - 1); if (e.key === 'Backspace') { p = a = -1; $$('.pk').forEach(b => b.setAttribute('aria-pressed', false)); } });
      function submit() {
        done = true; const ms = performance.now() - R.t0, res = PS.isRight(it, p, a); PS.grade(it, res, ms); R.log.push({ it, res, p, a });
        if (res < 2 && !R.again.has(it.id)) { R.again.add(it.id); R.list.splice(Math.min(R.list.length, R.i + 5), 0, it); }
        $$('.parks[data-row="p"] .pk').forEach(b => { const v = +b.dataset.v; b.disabled = true; if (it.combos.some(c => c[0] === v)) b.classList.add('good'); else if (v === p) b.classList.add('wrong'); });
        $$('.parks[data-row="a"] .pk').forEach(b => { const v = +b.dataset.v; b.disabled = true; const okA = it.combos.some(c => c[1] === v && (res === 0 || c[0] === p)); if (okA) b.classList.add('good'); else if (v === a) b.classList.add('wrong'); });
        const r = PS.rec(it), dd = r[1] - PS.today();
        $('#fb').innerHTML = `<div class="fb r${res}"><div class="verdict">${res === 2 ? '✓ Correcto' : res === 1 ? '½ Actúa bien, apoyo no' : '✕ Fallo'}</div>${facts(it)}<p class="muted" style="font-size:13.5px">${res === 2 ? `Vuelve a salir en ${dd} ${dd === 1 ? 'día' : 'días'}.` : 'Te la repito en esta sesión.'}</p></div><div class="row" style="margin-top:12px">${nextBtn()}</div>`;
        map.L.dim = false; reveal(it); bindCommon();
      }
      bindCommon();
    }
    function askSituar(it) {
      map.L.dim = false; map.home(true);
      side.innerHTML = head(it) + plate(it, 'Sitúala en el plano') + `<div class="hint">Toca en el plano dónde está. Puedes acercarte y moverte antes de marcar.</div><div id="fb"></div>`;
      let done = false; keys(e => { if (done && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next(); } });
      R.onTap = ev => {
        if (done) return; done = true; const d = PS.distToItem(it, ev.x, ev.y), exact = ev.item === it, res = exact || d < 150 ? 2 : d < 500 ? 1 : 0; PS.gradeLoc(it, res === 2); R.log.push({ it, res, loc: true });
        const z = PS.zoneAt(ev.x, ev.y), sameZone = z && it.combos.some(c => c[0] === z.p && (c[1] === z.a || !it.needA));
        map.marks = [{ x: ev.x, y: ev.y, type: 'guess', color: res === 2 ? '#178F5A' : '#D4412E', label: 'Tu marca' }]; map.guessLine = res === 2 ? null : [ev.x, ev.y, it.x, it.y];
        reveal(it); if (res < 2) { const bb = it.bb || [it.x, it.y, it.x, it.y]; map.fit([Math.min(bb[0], ev.x) - 150, Math.min(bb[1], ev.y) - 150, Math.max(bb[2], ev.x) + 150, Math.max(bb[3], ev.y) + 150], 60, 1.6, true); }
        $('#fb').innerHTML = `<div class="fb r${res}"><div class="verdict">${res === 2 ? '✓ En el sitio' : res === 1 ? `½ Cerca · a ${fmt(d)} m` : `✕ A ${d >= 1000 ? fmt(d / 1000, 1) + ' km' : fmt(d) + ' m'}`}</div>${res < 2 ? `<p>${sameZone ? 'Al menos has marcado dentro de su zona de parque.' : 'Y has marcado en otra zona de parque.'}</p>` : ''}${facts(it)}</div><div class="row" style="margin-top:12px">${nextBtn()}</div>`; bindCommon();
      };
      bindCommon();
    }
    function askIdent(it) {
      map.L.dim = false; map.hl = [{ it, color: getComputedStyle(document.documentElement).getPropertyValue('--hi'), w: 6 }]; map.focusItem(it, true, 90);
      const pool = new Set(it.cross.map(i => PS.D.items[i]).filter(o => o.g === 'C')); const near = PS.D.items.filter(o => o.g === 'C' && o !== it && o.b === it.b && o.x != null).sort((a, b) => Math.hypot(a.x - it.x, a.y - it.y) - Math.hypot(b.x - it.x, b.y - it.y)).slice(0, 10); shuffle(near).forEach(o => { if (pool.size < 8) pool.add(o); }); pool.delete(it);
      const opts = shuffle([it, ...shuffle([...pool]).slice(0, 3)]);
      side.innerHTML = head(it) + plate(it, 'Calle iluminada en el plano', true) + `<div class="opts">${opts.map((o, i) => `<button class="opt" data-o="${o.i}"><span class="muted num" style="margin-right:8px">${i + 1}</span>${esc(PS.name(o))}</button>`).join('')}</div><div id="fb"></div>`;
      let done = false; const choose = o => { if (done) return; done = true; const res = o === it ? 2 : 0; PS.gradeLoc(it, res === 2); R.log.push({ it, res, loc: true }); $$('.opt').forEach(b => { b.disabled = true; if (+b.dataset.o === it.i) b.classList.add('good'); else if (+b.dataset.o === o.i) b.classList.add('wrong'); }); $('#fb').innerHTML = `<div class="fb r${res}"><div class="verdict">${res ? '✓ Correcto' : '✕ Era ' + esc(PS.short(it))}</div>${facts(it)}</div><div class="row" style="margin-top:12px">${nextBtn()}</div>`; reveal(it); bindCommon(); };
      side.onclick = e => { const b = e.target.closest('.opt'); if (b) choose(PS.D.items[+b.dataset.o]); };
      keys(e => { if (done) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } return; } const n = +e.key; if (n >= 1 && n <= opts.length) choose(opts[n - 1]); });
      bindCommon();
    }
    function finish() {
      clean(); const L = R.log, n = L.length, ok = L.filter(l => l.res === 2).length, miss = []; const seen = new Set(); for (const l of L) if (l.res < 2 && !seen.has(l.it.id)) { seen.add(l.it.id); miss.push(l.it); }
      if (!n) return go('entrenar');
      view.innerHTML = `<div class="page"><div class="top"><div><p class="eyebrow">Sesión terminada</p><h1>${ok} de ${n} a la primera</h1></div></div>
        <section class="tiles"><div class="tile"><p class="eyebrow">Acierto</p><b class="num">${fmt(100 * ok / n)} %</b></div><div class="tile"><p class="eyebrow">Para repasar</p><b class="num">${miss.length}</b></div><div class="tile"><p class="eyebrow">Hoy llevas</p><b class="num">${fmt((PS.S.days[PS.today()] || [0])[0])}</b></div><div class="tile"><p class="eyebrow">Nota estimada</p><b class="num">${fmt(PS.stats().est, 1)}</b></div></section>
        <div class="row"><button class="btn hi" id="more">Otra sesión igual</button>${miss.length ? '<button class="btn ghost" id="redo">Repetir solo los fallos</button>' : ''}<button class="btn ghost" data-go="inicio">Ir al inicio</button></div>
        ${miss.length ? `<div class="card"><h3 style="margin-bottom:8px">Lo que se te ha resistido</h3><div class="list">${miss.map(it => `<button class="li" data-see="${it.i}"><span class="dot" style="background:${pcol(it.pp)}"></span><span class="grow"><b>${esc(PS.name(it))}</b><small>${esc(PS.where(it) || it.sub || '')}</small><span class="ansline">${answerHTML(it)}</span></span></button>`).join('')}</div></div>` : ''}</div>`;
      $('#more').onclick = () => startTraining(R.filt, R.mode, R.size, 'smart'); const rd = $('#redo'); if (rd) rd.onclick = () => startTraining(R.filt, R.mode, miss.length, 'fixed', shuffle(miss.slice()));
      $$('[data-see]').forEach(b => b.onclick = () => { ATLAS.sel = PS.D.items[+b.dataset.see]; go('atlas'); });
    }
    ask();
  }

  /* ============================================================ SIMULACRO */
  const SIM = { st: 14, ot: 6, withE: false };
  function simulacro() {
    const S = PS.S;
    view.innerHTML = `<div class="page"><div class="top"><div><p class="eyebrow">Simulacro</p><h1>Callejero a pecho</h1></div></div>
      <div class="card" style="display:flex;flex-direction:column;gap:18px;max-width:720px">
        <p>Veinte nombres sin pistas ni plano. Marcas parque que actúa y parque que apoya en cada uno, puedes volver atrás y no ves la corrección hasta entregar. Así es como entra en el supuesto.</p>
        <div class="row"><div class="field"><label for="sSt">Calles</label><select id="sSt">${[20, 16, 14, 12, 10].map(n => `<option ${SIM.st === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div><div class="field"><label for="sOt">Museos, hospitales, EGAs, puentes…</label><select id="sOt">${[0, 4, 6, 8, 10].map(n => `<option ${SIM.ot === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
        <label class="row" style="gap:8px"><input type="checkbox" id="sE" ${SIM.withE ? 'checked' : ''}> Incluir también el resto de equipamientos municipales y El Saler</label>
        <div><button class="btn hi" id="sGo">Empezar simulacro</button></div></div>
      ${S.sims.length ? `<div class="card" style="max-width:720px"><h3 style="margin-bottom:8px">Historial</h3><div class="list">${S.sims.slice(-10).reverse().map(s => `<div class="li"><span class="grow"><b class="num">${s.full} de ${s.n} completas</b><small>${new Date(s.t).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })} · ${Math.round(s.ms / 60000)} min · ${s.half} con solo el principal bien</small></span><b class="num" style="font:700 22px var(--f-display)">${fmt(20 * s.full / s.n, 1)}</b></div>`).join('')}</div></div>` : ''}</div>`;
    $('#sSt').onchange = e => SIM.st = +e.target.value; $('#sOt').onchange = e => SIM.ot = +e.target.value; $('#sE').onchange = e => SIM.withE = e.target.checked;
    $('#sGo').onclick = () => runSim(PS.examPick(SIM.st, SIM.ot, SIM.withE));
  }
  function runSim(list) {
    clean(); const A = list.map(() => [-1, -1]); let i = 0; const t0 = Date.now();
    const done = k => A[k][0] >= 0 && (!list[k].needA || A[k][1] >= 0);
    const draw = () => {
      const it = list[i];
      const row = (r, lab, sel) => `<div><p class="lbl">${lab}</p><div class="parks" data-row="${r}">${PS.PARKS.map((p, k) => `<button class="pk" style="--pc:${pcol(k)}" data-v="${k}" aria-pressed="${sel === k}"><kbd>${k + 1}</kbd><i></i>${p.n}</button>`).join('')}</div></div>`;
      view.innerHTML = `<div class="page" style="max-width:640px"><div class="row" style="justify-content:space-between"><span class="eyebrow num">Pregunta ${i + 1} de ${list.length}</span><span class="count num" id="clock"></span></div>
        <div class="plate"><div class="plate-in"><small>${esc(groupLabel(it))}</small><h2>${esc(PS.name(it))}</h2>${PS.alt(it) ? `<p>${esc(PS.alt(it))}</p>` : ''}</div></div>
        ${row('p', 'Parque que actúa', A[i][0])}${it.needA ? row('a', 'Parque que apoya', A[i][1]) : ''}
        <div class="row" style="justify-content:space-between"><button class="btn ghost" id="pv" ${i ? '' : 'disabled'}>Anterior</button><button class="btn" id="nx">${i + 1 < list.length ? 'Siguiente' : 'Revisar'}</button></div>
        <div class="simgrid">${list.map((_, k) => `<button data-q="${k}" class="${k === i ? 'cur' : ''} ${done(k) ? 'done' : ''}">${k + 1}</button>`).join('')}</div>
        <div class="row" style="justify-content:space-between"><span class="muted">${list.filter((_, k) => done(k)).length} de ${list.length} respondidas</span><button class="btn hi" id="send">Entregar</button></div></div>`;
      tick();
      view.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('pk')) { const r = b.parentNode.dataset.row; A[i][r === 'p' ? 0 : 1] = +b.dataset.v; if (done(i) && i + 1 < list.length) { i++; } draw(); } else if (b.dataset.q) { i = +b.dataset.q; draw(); } else if (b.id === 'pv') { i--; draw(); } else if (b.id === 'nx') { i = Math.min(list.length - 1, i + 1); draw(); } else if (b.id === 'send') { const left = list.filter((_, k) => !done(k)).length; if (left && b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = `Faltan ${left}. Entregar igualmente`; return; } end(); } };
    };
    const tick = () => { const c = $('#clock'); if (c) { const s = Math.floor((Date.now() - t0) / 1000); c.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; } };
    timerH = setInterval(tick, 1000);
    keys(e => { const n = +e.key; if (n >= 1 && n <= 5) { const it = list[i]; if (A[i][0] < 0 || !it.needA) A[i][0] = n - 1; else A[i][1] = n - 1; if (done(i) && i + 1 < list.length) i++; draw(); } if (e.key === 'ArrowLeft' && i) { i--; draw(); } if (e.key === 'ArrowRight' && i + 1 < list.length) { i++; draw(); } });
    function end() {
      clean(); view.onclick = null; const ms = Date.now() - t0; let full = 0, half = 0; const rs = list.map((it, k) => { const r = A[k][0] < 0 ? 0 : PS.isRight(it, A[k][0], A[k][1]); if (r === 2) full++; else if (r === 1) half++; PS.grade(it, r, 0); return r; });
      PS.S.sims.push({ t: Date.now(), n: list.length, full, half, ms }); PS.save();
      view.innerHTML = `<div class="run"><div class="side"><div><p class="eyebrow">Simulacro entregado</p><h1 class="num" style="margin-top:6px">${full} de ${list.length}</h1></div>
        <p>${half ? `En otras ${half} acertaste el parque que actúa pero no el apoyo. ` : ''}Si el callejero vale 2 puntos, hoy serían <b class="num">${fmt(2 * full / list.length, 2)}</b>${half ? ` (o ${fmt(2 * (full + half / 2) / list.length, 2)} si puntúan media respuesta)` : ''}. Tiempo: ${Math.round(ms / 60000)} min.</p>
        <div class="row"><button class="btn hi" id="again">Otro simulacro</button><button class="btn ghost" data-go="inicio">Inicio</button></div>
        <div class="list">${list.map((it, k) => `<button class="li" data-k="${k}"><span class="dot" style="background:var(--${rs[k] === 2 ? 'ok' : rs[k] === 1 ? 'warn' : 'bad'})"></span><span class="grow"><b>${k + 1}. ${esc(PS.name(it))}</b><small>${A[k][0] < 0 ? 'Sin responder' : 'Pusiste ' + PS.PARKS[A[k][0]].n + (it.needA && A[k][1] >= 0 ? ' / ' + PS.PARKS[A[k][1]].n : '')}</small><span class="ansline">${answerHTML(it)}</span></span></button>`).join('')}</div></div><div id="rmap"></div></div>`;
      mountMap($('#rmap'), { layers: { zones: true, names: true } }); map.home();
      const cs = getComputedStyle(document.documentElement);
      $$('[data-k]').forEach(b => b.onclick = () => { const it = list[+b.dataset.k]; map.hl = [{ it, color: cs.getPropertyValue('--p' + it.pp) }]; map.marks = it.edges.length || it.x == null ? [] : [{ x: it.x, y: it.y, color: cs.getPropertyValue('--p' + it.pp), label: PS.name(it).slice(0, 40) }]; if (it.x != null) map.focusItem(it); map.draw(); });
      $('#again').onclick = () => go('simulacro');
    }
    draw();
  }

  /* ============================================================ ATLAS */
  const ATLAS = { layers: { zones: true, barrios: false, names: true, mastery: false, sentidos: false }, pois: new Set(), sel: null, view: null };
  function atlas() {
    const A = ATLAS, cs = getComputedStyle(document.documentElement);
    view.innerHTML = `<div class="atlas"><div id="amap"></div>
      <div class="a-top"><div class="search"><input type="search" id="q" placeholder="Buscar calle, museo, hospital…" autocomplete="off" aria-label="Buscar en el callejero"><div class="results" id="res" hidden></div></div>
      <div class="layers" id="lay">${[['zones', 'Zonas de parque'], ['barrios', 'Barrios'], ['names', 'Nombres'], ['mastery', 'Mi dominio'], ['sentidos', 'Sentidos']].map(l => `<button class="chip" data-l="${l[0]}" aria-pressed="${A.layers[l[0]]}">${l[1]}</button>`).join('')}${[['M', 'Museos y mon.'], ['H', 'Sanidad'], ['G', 'EGAs'], ['K', 'Lugares'], ['R', 'Equip. clave']].map(l => `<button class="chip" data-poi="${l[0]}" aria-pressed="${A.pois.has(l[0])}">${l[1]}</button>`).join('')}</div></div>
      <div class="maplegend" id="leg"></div><div id="info"></div></div>`;
    mountMap($('#amap'), { layers: Object.assign({}, A.layers, { pois: A.pois }), onTap: ev => { if (ev.item) select(ev.item, false); else point(ev); } });
    if (A.view) map.view(...A.view); else map.home();
    const legend = () => { const L = map.L; $('#leg').innerHTML = L.mastery ? 'Color de cada calle según tu dominio: verde dominada, ámbar aprendiendo, rojo fallando, gris sin ver.' : L.zones ? 'Color de fondo: parque que actúa. Rayas: parque que apoya. ' + PS.PARKS.map((p, i) => `<span style="white-space:nowrap"><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${pcol(i)};margin:0 4px 0 6px"></i>${p.n}</span>`).join('') : L.sentidos ? 'Flecha: sentido único. Punteado verde: peatonal. Acércate para verlas.' : 'Toca una calle para ver su ficha, o un punto vacío para saber qué parques entran ahí.'; };
    legend();
    $('#lay').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; if (b.dataset.l) { const k = b.dataset.l; A.layers[k] = map.L[k] = !map.L[k]; b.setAttribute('aria-pressed', map.L[k]); } else { const k = b.dataset.poi; A.pois.has(k) ? A.pois.delete(k) : A.pois.add(k); b.setAttribute('aria-pressed', A.pois.has(k)); } legend(); map.draw(); };
    const info = $('#info');
    function select(it, fly) {
      A.sel = it; const r = PS.rec(it), st = PS.status(it); map.hl = [{ it, color: cs.getPropertyValue('--p' + it.pp) }]; map.marks = it.edges.length || it.x == null ? [] : [{ x: it.x, y: it.y, color: cs.getPropertyValue('--p' + it.pp), label: PS.name(it).slice(0, 40) }];
      if (fly && it.x != null) map.focusItem(it); map.draw();
      let oneway = ''; if (it.edges.length) { const fs = it.edges.map(i => PS.D.edges[i].f); const n1 = fs.filter(f => f === 1).length, n0 = fs.filter(f => f === 0).length, n2 = fs.filter(f => f === 2).length; oneway = n2 === fs.length ? 'Peatonal' : n1 === fs.length ? 'Sentido único' : n0 === fs.length ? 'Doble sentido' : n1 && n0 ? 'Tramos de sentido único y de doble sentido' : ''; }
      info.innerHTML = `<div class="info"><button class="x" id="ix" aria-label="Cerrar">×</button><div><p class="eyebrow">${esc(groupLabel(it))}</p><h3 style="margin-top:6px;padding-right:30px">${esc(PS.name(it))}</h3>${PS.alt(it) ? `<p class="muted">${esc(PS.alt(it))}</p>` : ''}</div>
        <div>${answerHTML(it)}</div>${it.combos.length > 1 && it.c !== 'P' ? '<p class="muted" style="font-size:14px">Calle límite entre zonas.</p>' : ''}
        <p>${itemMeta(it)}${oneway ? ' · ' + oneway : ''}</p>${it.cross.length ? `<p><span class="muted">Cruza con </span>${it.cross.map(i => `<button class="link" data-j="${i}" style="color:var(--ink)">${esc(PS.short(PS.D.items[i]))}</button>`).join(', ')}</p>` : ''}
        <p class="muted" style="font-size:14px">${['Aún no te ha salido.', 'La estás fallando.', 'Aprendiéndola.', 'Dominada.'][st]}${r && r[2] ? ` ${r[3]} de ${r[2]} aciertos.` : ''}</p>
        ${it.x != null ? `<div class="row"><button class="btn sm" id="iroute">Ver recorrido desde sus parques</button></div>` : ''}</div>`;
      $('#ix').onclick = () => { A.sel = null; info.innerHTML = ''; map.hl = []; map.marks = []; map.draw(); };
      $$('[data-j]', info).forEach(b => b.onclick = () => select(PS.D.items[+b.dataset.j], true)); const ir = $('#iroute'); if (ir) ir.onclick = () => { REC.dest = it; go('recorridos'); };
    }
    function point(ev) {
      const z = PS.zoneAt(ev.x, ev.y), b = PS.barrioAt(ev.x, ev.y); map.hl = []; map.marks = [{ x: ev.x, y: ev.y, type: 'guess', color: cs.getPropertyValue('--ink') }]; map.draw();
      info.innerHTML = `<div class="info"><button class="x" id="ix" aria-label="Cerrar">×</button><p class="eyebrow">En este punto</p>${z ? `<div>${comboHTML(z.p, z.a)}</div>` : '<p>Fuera de las zonas de parque.</p>'}${b ? `<p>${esc(b.n)} · ${esc(PS.D.distritos[b.d])}</p>` : ''}</div>`; $('#ix').onclick = () => { info.innerHTML = ''; map.marks = []; map.draw(); };
    }
    const q = $('#q'), res = $('#res');
    q.oninput = () => { const s = PS.norm(q.value); if (s.length < 2) { res.hidden = true; return; } const hits = []; for (const it of PS.D.items) { const k = it.q.indexOf(s); if (k >= 0) hits.push([k === 0 || it.q[k - 1] === ' ' ? 0 : 1, it]); if (hits.length > 400) break; } hits.sort((a, b) => a[0] - b[0] || (a[1].g === 'C' ? 0 : 1) - (b[1].g === 'C' ? 0 : 1) || a[1].n.length - b[1].n.length);
      res.hidden = false; res.innerHTML = hits.length ? `<div class="list">${hits.slice(0, 30).map(h => `<button class="li" data-i="${h[1].i}"><span class="dot" style="background:${pcol(h[1].pp)}"></span><span class="grow"><b>${esc(PS.name(h[1]))}</b><small>${esc(PS.GROUP[h[1].g].one)}${PS.where(h[1]) ? ' · ' + esc(PS.where(h[1])) : ''}</small></span></button>`).join('')}</div>` : '<p class="muted" style="padding:12px 4px">Nada con ese nombre.</p>'; };
    res.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; res.hidden = true; q.blur(); select(PS.D.items[+b.dataset.i], true); };
    if (A.sel) select(A.sel, true);
    const keep = () => { if (map) A.view = [map.cx, map.cy, map.s]; }; view.addEventListener('pointerup', keep); view.addEventListener('wheel', keep, { passive: true });
  }

  /* ============================================================ RECORRIDOS */
  const REC = { dest: null, tab: 'iti' };
  function recorridos() {
    const cs = getComputedStyle(document.documentElement);
    view.innerHTML = `<div class="run"><div class="side" id="side"></div><div id="rmap"></div></div>`;
    mountMap($('#rmap'), { layers: { names: true, zones: false } }); map.home(); const side = $('#side');
    const tabs = () => `<div><p class="eyebrow">Recorridos</p><div class="seg" style="margin-top:10px">${[['iti', 'Itinerario a un aviso'], ['sal', 'Salidas de parque']].map(t => `<button data-tab="${t[0]}" aria-pressed="${REC.tab === t[0]}">${t[1]}</button>`).join('')}</div></div>`;
    const stepName = st => st.it >= 0 ? PS.short(PS.D.items[st.it]) : 'enlace sin nombre';
    const randomDest = () => { const pool = PS.D.items.filter(it => it.g === 'C' && it.edges.length && it.pp < 4 && it.aa >= 0 && it.aa < 4 && it.len > 80); return pool[Math.floor(Math.random() * pool.length)]; };
    function iti() {
      if (!REC.dest) REC.dest = randomDest(); const it = REC.dest, parks = [[it.pp, 'Actúa']]; if (it.aa >= 0) parks.push([it.aa, 'Apoya']);
      const routes = parks.map(([p, role]) => ({ p, role, r: PS.routeTo(p, it) }));
      map.hl = [{ it, color: cs.getPropertyValue('--hi'), w: 6 }]; map.marks = it.edges.length ? [] : [{ x: it.x, y: it.y, color: cs.getPropertyValue('--hi'), label: PS.name(it).slice(0, 40) }];
      let mode = 'quiz', qi = 0, step = 0, hits = 0, asked = 0;
      const showRoutes = upto => { map.routes = routes.filter(x => x.r).map((x, k) => ({ pts: x.r.pts, color: cs.getPropertyValue('--p' + x.p), dash: k === 1 })); if (upto != null) map.routes = map.routes.slice(0, upto); let bb = [1e9, 1e9, -1e9, -1e9]; for (const x of routes) if (x.r) { const b = PS.bbox(x.r.pts); bb = [Math.min(bb[0], b[0]), Math.min(bb[1], b[1]), Math.max(bb[2], b[2]), Math.max(bb[3], b[3])]; } if (bb[0] < 1e8) map.fit(bb, 60, 1.6, true); else map.focusItem(it); map.draw(); };
      const solution = x => x.r ? `<ol class="steps">${x.r.steps.map(s => `<li><span>${esc(stepName(s))}</span><small class="num">${fmt(s.len)} m</small></li>`).join('')}<li><span><b>${esc(PS.short(it))}</b></span><small>destino</small></li></ol><p class="muted num" style="font-size:13.5px">${fmt(x.r.dist / 1000, 1)} km</p>` : '<p class="muted">No hay conexión por la red de calles municipal desde este parque (el tramo discurre por carreteras que no están en el callejero).</p>';
      function draw() {
        let body = '';
        if (mode === 'sol') { body = routes.map(x => `<div class="card" style="padding:14px"><div class="row" style="margin-bottom:6px">${comboHTML(x.p, -1)}<span class="muted">${x.role} · sale de ${esc(PS.PARKS[x.p].addr)}</span></div>${solution(x)}</div>`).join(''); showRoutes(); }
        else {
          const x = routes[qi];
          if (!x || !x.r) { mode = 'sol'; return draw(); }
          const named = x.r.steps.filter(s => s.it >= 0);
          if (step >= named.length) { body = `<div class="fb r2"><div class="verdict">${x.role}: ${hits} de ${asked} a la primera</div></div>${qi + 1 < routes.length && routes[qi + 1].r ? '<button class="btn" id="nextPark">Ahora desde el parque que apoya</button>' : ''}<button class="btn ghost" id="showSol">Ver los dos recorridos completos</button>`; showRoutes(qi + 1); }
          else {
            const cur = named[step], prev = step ? PS.D.items[named[step - 1].it] : null; const pool = new Set(); if (prev) prev.cross.forEach(i => pool.add(i)); const nx = PS.D.nodes[cur.node * 2], ny = PS.D.nodes[cur.node * 2 + 1];
            const around = PS.D.items.filter(o => o.g === 'C' && o.edges.length && o.x != null && Math.hypot(o.x - nx, o.y - ny) < 450); shuffle(around).slice(0, 8).forEach(o => pool.add(o.i)); pool.delete(cur.it); named.slice(0, step).forEach(s => pool.delete(s.it));
            const opts = shuffle([cur.it, ...shuffle([...pool]).slice(0, 3)]);
            body = `<div class="card" style="padding:14px"><div class="row" style="margin-bottom:8px">${comboHTML(x.p, -1)}<span class="muted">${x.role} · paso ${step + 1} de ${named.length}</span></div>${step ? `<ol class="steps">${named.slice(0, step).map(s => `<li><span>${esc(stepName(s))}</span></li>`).join('')}</ol>` : `<p class="muted">Sale de ${esc(PS.PARKS[x.p].addr)}.</p>`}</div>
              <p class="lbl" style="margin:0">${step ? '¿Por dónde sigues?' : '¿Por qué calle empiezas?'}</p><div class="opts">${opts.map(o => `<button class="opt" data-o="${o}">${esc(PS.short(PS.D.items[o]))}</button>`).join('')}</div><button class="link" id="showSol" style="align-self:flex-start">Ver la solución</button>`;
            // se dibuja el recorrido hasta el punto actual
            const N = PS.D.nodes, tx = N[cur.node * 2], ty = N[cur.node * 2 + 1]; let cut = x.r.pts.length; for (let k = 0; k < x.r.pts.length; k += 2) if (Math.abs(x.r.pts[k] - tx) < 1 && Math.abs(x.r.pts[k + 1] - ty) < 1) { cut = k + 2; break; }
            map.routes = step ? [{ pts: x.r.pts.subarray(0, cut), color: cs.getPropertyValue('--p' + x.p) }] : []; map.marks = [{ x: tx, y: ty, color: cs.getPropertyValue('--p' + x.p), r: 6 }].concat(it.edges.length ? [] : [{ x: it.x, y: it.y, color: cs.getPropertyValue('--hi') }]);
            const P = PS.PARKS[x.p]; if (!step) map.fit([Math.min(P.x, it.x) - 300, Math.min(P.y, it.y) - 300, Math.max(P.x, it.x) + 300, Math.max(P.y, it.y) + 300], 50, 1.4, true); map.draw();
          }
        }
        side.innerHTML = tabs() + `<div class="plate"><div class="plate-in"><small>Aviso en</small><h2>${esc(PS.name(it))}</h2><p>${esc(PS.where(it))}</p></div></div><div class="row"><button class="btn sm ghost" id="other">Otro destino al azar</button><div class="seg"><button data-m="quiz" aria-pressed="${mode === 'quiz'}">Paso a paso</button><button data-m="sol" aria-pressed="${mode === 'sol'}">Solución</button></div></div>${body}<p class="muted" style="font-size:13px">Recorrido calculado sobre los ejes y sentidos oficiales del Ayuntamiento, buscando el camino rápido con pocos cambios de calle. Es una referencia razonable, no un itinerario oficial: si tu academia da otro, manda el suyo.</p>`;
      }
      side.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
        if (d.tab) { REC.tab = d.tab; return paint(); } if (b.id === 'other') { REC.dest = null; return paint(); } if (d.m) { mode = d.m; if (mode === 'quiz') { qi = 0; step = 0; hits = 0; asked = 0; } return draw(); } if (b.id === 'showSol') { mode = 'sol'; return draw(); } if (b.id === 'nextPark') { qi++; step = 0; hits = 0; asked = 0; return draw(); }
        if (d.o && !b.disabled) { const x = routes[qi], named = x.r.steps.filter(s => s.it >= 0), cur = named[step]; if (+d.o === cur.it) { if (!b.parentNode.dataset.miss) hits++; asked++; b.classList.add('good'); $$('.opt').forEach(o => o.disabled = true); setTimeout(() => { step++; draw(); }, 420); } else { b.classList.add('wrong'); b.disabled = true; b.parentNode.dataset.miss = '1'; } } };
      draw();
    }
    function sal() {
      map.routes = []; map.hl = []; map.marks = []; map.home(true); let park = REC.park || 0, drill = null;
      function draw() {
        const ex = PS.EXITS[park];
        let body;
        if (drill) { const d = drill; body = `<div class="card" style="padding:14px"><p class="lbl">Ordena la salida ${d.k + 1}</p><ol class="steps">${d.done.map(s => `<li><span>${esc(s)}</span></li>`).join('') || '<p class="muted">Toca las calles en el orden en que se recorren.</p>'}</ol></div>${d.left.length ? `<div class="chips">${d.left.map((s, i) => `<button class="chip" data-pick="${i}">${esc(s)}</button>`).join('')}</div>` : `<div class="fb r${d.err ? 1 : 2}"><div class="verdict">${d.err ? `Completada con ${d.err} ${d.err === 1 ? 'fallo' : 'fallos'}` : '✓ Perfecta'}</div></div><button class="btn" id="nextEx">Siguiente salida</button>`}<button class="link" id="endDrill" style="align-self:flex-start">Volver a la lista</button>`; }
        else body = `<div class="card" style="padding:14px"><p class="muted" style="margin-bottom:6px">${esc(PS.PARKS[park].full)} · ${esc(PS.PARKS[park].addr)}</p><div class="list">${ex.map((r, i) => `<div class="li" style="align-items:flex-start"><b class="num" style="font:700 17px var(--f-display);width:18px">${i + 1}</b><span class="grow">${esc(r).replace(/ – /g, ' <span class="muted">›</span> ')}</span></div>`).join('')}</div></div>${ex.length > 1 || ex[0].includes('–') ? '<button class="btn hi" id="drill">Practicar: ordenar las salidas</button>' : ''}<p class="muted" style="font-size:13px">Salidas habituales según los apuntes de academia que ya usabas. Son el arranque de casi cualquier itinerario: sabértelas de memoria resuelve media pregunta.</p>`;
        side.innerHTML = tabs() + `<div class="chips">${PS.PARKS.map((p, i) => `<button class="chip" data-park="${i}" aria-pressed="${park === i}"><i style="background:${pcol(i)}"></i>${p.n}</button>`).join('')}</div>` + body;
      }
      const startDrill = k => { const parts = PS.EXITS[park][k].split(' – '); drill = { k, parts, done: [], left: shuffle([...new Set(parts)]), err: 0 }; };
      side.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
        if (d.tab) { REC.tab = d.tab; return paint(); } if (d.park) { park = REC.park = +d.park; drill = null; const P = PS.PARKS[park]; map.fly(P.x, P.y, 0.5); return draw(); }
        if (b.id === 'drill') { startDrill(0); return draw(); } if (b.id === 'endDrill') { drill = null; return draw(); } if (b.id === 'nextEx') { startDrill((drill.k + 1) % PS.EXITS[park].length); return draw(); }
        if (d.pick) { const s = drill.left[+d.pick], want = drill.parts[drill.done.length]; if (s === want) { drill.done.push(s); if (!drill.parts.slice(drill.done.length).includes(s)) drill.left.splice(+d.pick, 1); draw(); } else { drill.err++; b.style.borderColor = 'var(--bad)'; b.disabled = true; } } };
      draw();
    }
    const paint = () => { side.onclick = null; REC.tab === 'iti' ? iti() : sal(); };
    paint();
  }

  /* ============================================================ AJUSTES */
  function settings() {
    const S = PS.S, sh = $('#sheet'); sh.classList.add('on');
    sh.innerHTML = `<div class="card"><button class="x" id="sx" aria-label="Cerrar">×</button><h2>Ajustes</h2>
      <div class="field"><span class="lab">Nombre que se pregunta</span><div class="seg" id="sLang"><button data-v="es" aria-pressed="${S.set.lang === 'es'}">Castellano</button><button data-v="va" aria-pressed="${S.set.lang === 'va'}">Valencià (oficial)</button></div><p class="muted" style="font-size:13.5px">El otro nombre sale debajo, en pequeño.</p></div>
      <div class="field"><label for="sExam">Fecha del examen</label><input type="date" id="sExam" value="${esc(S.set.exam)}"></div>
      <div class="field"><span class="lab">Preguntas en la sesión de hoy</span><div class="seg" id="sSize">${[20, 30, 50, 80].map(n => `<button data-v="${n}" aria-pressed="${S.set.size === n}">${n}</button>`).join('')}</div></div>
      <label class="row" style="gap:8px"><input type="checkbox" id="sHints" ${S.set.hints ? 'checked' : ''}> Mostrar la dirección como pista en museos, hospitales y equipamientos</label>
      <div class="field"><span class="lab">Copia de seguridad</span><div class="row"><button class="btn sm ghost" id="sCopy">Copiar mi progreso</button><button class="btn sm ghost" id="sPaste">Restaurar desde texto</button></div><textarea id="sBox" rows="3" placeholder="Pega aquí una copia para restaurarla" hidden></textarea><p class="muted" style="font-size:13.5px" id="sMsg">${PS.cloud ? 'Tu progreso se guarda en ' + esc(PS.cloud.user || 'tu cuenta') + ' y te sigue entre el móvil, el iPad y el ordenador. Estado: ' + esc(PS.cloud.state) + '.' : 'El progreso se guarda en este navegador.'}</p>${PS.cloud && PS.cloud.kind === 'firebase' ? `<div><button class="btn sm" id="sAuth">${PS.cloud.user ? 'Cerrar sesión' : 'Iniciar sesión con Google'}</button></div>` : ''}</div>
      <div><button class="link" id="sReset" style="color:var(--bad)">Borrar todo el progreso</button></div></div>`;
    const touch = () => { S.ts = Date.now(); PS.save([]); };
    const close = () => { sh.classList.remove('on'); sh.innerHTML = ''; render(); };
    const sa = $('#sAuth'); if (sa) sa.onclick = () => { PS.cloud.user ? PS.cloud.signOut() : PS.cloud.signIn(); close(); };
    $('#sx').onclick = close; sh.onclick = e => { if (e.target === sh) close(); };
    $('#sLang').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.set.lang = b.dataset.v; $$('#sLang button').forEach(x => x.setAttribute('aria-pressed', x === b)); touch(); };
    $('#sSize').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.set.size = +b.dataset.v; $$('#sSize button').forEach(x => x.setAttribute('aria-pressed', x === b)); touch(); };
    $('#sExam').onchange = e => { S.set.exam = e.target.value; touch(); }; $('#sHints').onchange = e => { S.set.hints = e.target.checked; touch(); };
    $('#sCopy').onclick = async () => { try { await navigator.clipboard.writeText(JSON.stringify({ prog: S.prog, days: S.days, sims: S.sims, set: S.set })); $('#sMsg').textContent = 'Copiado. Pégalo en una nota para guardarlo.'; } catch (e) { const b = $('#sBox'); b.hidden = false; b.value = JSON.stringify({ prog: S.prog, days: S.days, sims: S.sims, set: S.set }); b.select(); $('#sMsg').textContent = 'Copia el texto del recuadro.'; } };
    $('#sPaste').onclick = () => { const b = $('#sBox'); if (b.hidden) { b.hidden = false; b.value = ''; b.focus(); $('#sPaste').textContent = 'Restaurar ahora'; return; } try { const d = JSON.parse(b.value); if (!d.prog) throw 0; S.prog = d.prog; S.days = d.days || {}; S.sims = d.sims || []; S.set = Object.assign(S.set, d.set || {}); const now = Math.floor(Date.now() / 1000); for (const id in S.prog) S.prog[id][5] = now; S.ts = Date.now(); PS.save(Object.keys(S.prog)); $('#sMsg').textContent = 'Progreso restaurado.'; } catch (e) { $('#sMsg').textContent = 'Ese texto no es una copia válida.'; } };
    $('#sReset').onclick = e => { const b = e.target; if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Pulsa otra vez para borrarlo todo. No se puede deshacer.'; return; } const ids = Object.keys(S.prog); const now = Math.floor(Date.now() / 1000); for (const id of ids) S.prog[id] = [0, 0, 0, 0, 0, now, 0, 0]; S.days = {}; S.sims = []; S.ts = Date.now(); PS.save(ids); close(); };
  }

  /* ============================================================ arranque y rutas */
  const VIEWS = { inicio, entrenar, simulacro, atlas, recorridos }; let current = 'inicio';
  function render() { clean(); view.onclick = null; view.scrollTop = 0; $$('.nb[data-go]').forEach(b => b.toggleAttribute('aria-current', false)); const b = $(`.nb[data-go="${current}"]`); if (b) b.setAttribute('aria-current', 'page'); VIEWS[current](); }
  function go(v) { current = VIEWS[v] ? v : 'inicio'; if (location.hash !== '#' + current) { try { history.replaceState(null, '', '#' + current); } catch (e) { location.hash = current; } } render(); }
  document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
  $('#openSet').onclick = settings;
  window.addEventListener('hashchange', () => { const v = location.hash.slice(1); if (VIEWS[v] && v !== current) go(v); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => PS.resetTheme());
  new MutationObserver(() => PS.resetTheme()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  PS.onCloud = () => { const s = $('#sync'), C = PS.cloud; if (!s || !C) return; if (C.state === 'sin sesión') { s.innerHTML = '<button id="syncLogin">Iniciar sesión para sincronizar</button>'; $('#syncLogin').onclick = () => C.signIn(); } else s.textContent = C.state === 'sincronizado' ? '● Progreso en ' + (C.user || 'tu cuenta') : '○ ' + C.state; const b = $('#loginBanner'); if (b) b.hidden = C.state !== 'sin sesión'; };

  PS.loadLocal();
  PS.load().then(() => { PS.buildGeometry(); const v = location.hash.slice(1); current = VIEWS[v] ? v : 'inicio'; (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => PS.resetTheme()); render(); PS.initCloud(() => { if (current === 'inicio') render(); }); })
    .catch(err => { view.innerHTML = `<div class="boot"><h2>No se ha podido cargar el plano</h2><p>Recarga la página. Si sigue igual, falta algún archivo de datos (${esc(err.message)}).</p></div>`; });
})();
