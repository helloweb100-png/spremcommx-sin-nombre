const WHATSAPP_NUMBER = "525570870556"; // Único lugar donde vive el número (formato wa.me: 52 + 10 dígitos). Vacío = se oculta el contacto por WhatsApp.

/* ==========================================================
   SPREM · «El plano vivo» — comportamiento
   Vanilla JS, sin librerías. Todo el contenido es visible por defecto;
   los estados ocultos solo existen bajo la clase .js y siempre tienen respaldo.
   ========================================================== */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer: fine)').matches;
  const isDesk = () => window.innerWidth >= 900;
  let vw = window.innerWidth, vh = window.innerHeight, sy = window.scrollY, heroP = 0;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };

  root.classList.add('js-ok');
  if (reduce) root.classList.remove('js'); // movimiento reducido: todo estático y visible

  /* ---------------- WhatsApp ---------------- */
  const waUrl = msg => `https://wa.me/${WHATSAPP_NUMBER}` + (msg ? `?text=${encodeURIComponent(msg)}` : '');
  function setupWA() {
    const els = $$('[data-wa]');
    if (!WHATSAPP_NUMBER) {
      els.forEach(e => { e.hidden = true; e.style.display = 'none'; });
      const f = $('#form'); if (f) { f.classList.add('no-wa'); const n = $('#form-note'); if (n) n.hidden = false; }
      return;
    }
    els.forEach(a => { a.href = waUrl(a.dataset.wa); a.target = '_blank'; a.rel = 'noopener noreferrer'; });
  }

  /* ---------------- Revelados (IO + respaldo por geometría) ---------------- */
  const pending = new Set();
  function show(el) {
    if (el.classList.contains('in')) return;
    el.classList.add('in'); pending.delete(el);
    if (el.hasAttribute('data-reveal')) setTimeout(() => el.classList.add('rv-done'), 1500);
  }
  function geoReveal() {
    pending.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < vh * .94 && r.bottom > 0 && r.left < vw * .98 && r.right > 0) show(el);
    });
  }
  function initReveal() {
    const els = $$('[data-reveal], .hl, [data-svc], .tl-item');
    els.forEach(e => { if (!e.hasAttribute('data-wait')) pending.add(e); });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(en => {
        if (en.isIntersecting) { show(en.target); io.unobserve(en.target); }
      }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
      els.forEach(e => { if (!e.hasAttribute('data-wait')) io.observe(e); });
    }
    setTimeout(geoReveal, 2000);
    setTimeout(geoReveal, 4000);
  }

  /* ---------------- Cargador ---------------- */
  let heroDone = false;
  function heroIn() {
    if (heroDone) return; heroDone = true;
    $$('[data-wait]').forEach((e, i) => setTimeout(() => show(e), i * 130));
  }
  function loader() {
    const L = $('#loader');
    if (!L) { root.classList.remove('is-loading'); heroIn(); return; }
    const pct = $('#ld-pct');
    const dur = reduce ? 250 : 1400, t0 = performance.now();
    let finished = false;
    const finish = () => {
      if (finished) return; finished = true;
      L.classList.add('out');
      root.classList.remove('is-loading');
      setTimeout(heroIn, reduce ? 0 : 380);
      setTimeout(() => L.remove(), reduce ? 60 : 900);
    };
    const step = now => {
      const t = clamp((now - t0) / dur), e = 1 - Math.pow(1 - t, 3);
      L.style.setProperty('--ld', e.toFixed(3));
      if (pct) pct.textContent = String(Math.round(e * 100)).padStart(3, '0') + '%';
      if (t < 1) requestAnimationFrame(step); else finish();
    };
    requestAnimationFrame(step);
    setTimeout(finish, 2100);   // respaldo si rAF se pausa
    setTimeout(heroIn, 2600);
  }

  /* ---------------- Encabezado y menú ---------------- */
  const hdr = $('#hdr'), burger = $('#burger'), menu = $('#menu');
  let lastY = 0;
  function updHeader() {
    hdr.classList.toggle('shrunk', sy > 40);
    const down = sy > lastY && sy > 320;
    hdr.classList.toggle('hide', down && !root.classList.contains('menu-open'));
    lastY = sy;
  }
  function setMenu(open) {
    menu.classList.toggle('open', open);
    menu.setAttribute('aria-hidden', String(!open));
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    root.classList.toggle('menu-open', open);
  }
  function initMenu() {
    burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
    $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  }

  /* ---------------- Línea rotatoria del hero ---------------- */
  function rotator() {
    const el = $('#rotator'); if (!el || reduce) return;
    const words = ['Cableado estructurado', 'Fibra óptica', 'Videovigilancia CCTV', 'Obra civil para telecom', 'Instalaciones eléctricas'];
    let i = 0;
    setInterval(() => {
      el.classList.add('out');
      setTimeout(() => {
        i = (i + 1) % words.length; el.textContent = words[i];
        el.classList.remove('out'); el.classList.add('pre'); void el.offsetWidth; el.classList.remove('pre');
      }, 460);
    }, 2400);
  }

  /* ---------------- Hero: globo 3D de puntos ---------------- */
  const heroEl = $('#inicio');
  let heroVisible = true, heroDraw = null, heroRun = null;
  function heroCanvas() {
    const cv = $('#hero-canvas'); if (!cv) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    const mobile = () => window.innerWidth < 900;
    const D = Math.PI / 180;
    let W = 0, H = 0, cx = 0, cy = 0, R = 0, alphaK = 1;
    let rot = 1.78, cR = 1, sR = 0, cT = 1, sT = 0;
    const o = [0, 0, 0];
    const N = mobile() ? 500 : 1100;
    const MEX = [[-117.1,32.5],[-114.8,32.5],[-111.1,31.3],[-108.2,31.3],[-106.5,31.75],[-104.9,30.6],[-103.1,29],[-101.4,29.8],[-99.5,27.5],[-97.4,25.8],[-97.7,22.5],[-96.4,19.6],[-94.4,18.2],[-92.5,18.6],[-90.5,21],[-87,21.5],[-88,18.5],[-90.9,17.8],[-92.2,14.6],[-96,15.7],[-101,17.2],[-105.2,20],[-106.9,23.8],[-109,25.6],[-112.3,29],[-114.8,31.8]];
    const inPoly = (lon, lat) => {
      let c = false;
      for (let i = 0, j = MEX.length - 1; i < MEX.length; j = i++) {
        const xi = MEX[i][0], yi = MEX[i][1], xj = MEX[j][0], yj = MEX[j][1];
        if (((yi > lat) !== (yj > lat)) && (lon < (xj - xi) * (lat - yi) / (yj - yi) + xi)) c = !c;
      }
      return c;
    };
    const vec = (lat, lon) => [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
    const pts = [];
    for (let i = 0; i < N; i++) {
      const y = 1 - (i + .5) / N * 2, lat = Math.asin(y);
      let lon = (i * 2.399963229728653) % (2 * Math.PI); if (lon > Math.PI) lon -= 2 * Math.PI;
      const v = vec(lat, lon);
      pts.push({ x: v[0], y: v[1], z: v[2], m: inPoly(lon / D, lat / D) });
    }
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const extra = mobile() ? 110 : 300; let added = 0, guard = 0;
    while (added < extra && guard++ < 8000) {
      const lo = -118 + rnd() * 32, la = 14.5 + rnd() * 18.2;
      if (inPoly(lo, la)) { const v = vec(la * D, lo * D); pts.push({ x: v[0], y: v[1], z: v[2], m: true }); added++; }
    }
    const cities = [
      { n: 'CDMX · 19.43°N', v: vec(19.43 * D, -99.13 * D), l: true, ph: 0 },
      { n: '', v: vec(19.51 * D, -98.88 * D), l: false, ph: .6 },
      { n: '', v: vec(18.92 * D, -99.23 * D), l: false, ph: 1.2 }
    ];
    const nodes = cities.map(c => c.v);
    for (let i = 0; i < 14; i++) { const k = pts[Math.floor(rnd() * N)]; nodes.push([k.x, k.y, k.z]); }
    const arcs = [];
    const mkArc = () => {
      const a = nodes[Math.floor(Math.random() * nodes.length)];
      let b = nodes[Math.floor(Math.random() * nodes.length)];
      let dot = a[0]*b[0] + a[1]*b[1] + a[2]*b[2], tries = 0;
      while ((dot > .96 || dot < -.7) && tries++ < 20) { b = nodes[Math.floor(Math.random() * nodes.length)]; dot = a[0]*b[0] + a[1]*b[1] + a[2]*b[2]; }
      const w = Math.acos(clamp(dot, -1, 1)), sw = Math.sin(w) || 1, S = [];
      for (let i = 0; i <= 44; i++) {
        const t = i / 44, k1 = Math.sin((1 - t) * w) / sw, k2 = Math.sin(t * w) / sw;
        const lift = 1 + .2 * Math.sin(Math.PI * t) * (w / Math.PI + .3);
        S.push([(a[0]*k1 + b[0]*k2) * lift, (a[1]*k1 + b[1]*k2) * lift, (a[2]*k1 + b[2]*k2) * lift]);
      }
      return { S, t0: performance.now() - Math.random() * 1500, life: 3800 + Math.random() * 2400 };
    };
    for (let i = 0; i < 7; i++) arcs.push(mkArc());
    let lastArc = performance.now();
    const parts = [];
    const PN = mobile() ? 30 : 70;
    const initParts = () => { parts.length = 0; for (let i = 0; i < PN; i++) parts.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .18, vy: -.05 - Math.random() * .16, r: .6 + Math.random() * 1.4, a: .15 + Math.random() * .45 }); };
    const hudEls = $$('.hud[data-par]');

    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = heroEl.clientWidth; H = heroEl.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const m = mobile();
      cx = m ? W * .5 : W * .72; cy = m ? H * .38 : H * .46;
      R = Math.min(W, H) * (m ? .36 : .34); alphaK = m ? .55 : 1;
      initParts();
    }
    const view = (x0, y0, z0, k) => {
      const x = x0 * cR + z0 * sR, z1 = z0 * cR - x0 * sR;
      const y = y0 * cT - z1 * sT, z = y0 * sT + z1 * cT;
      o[0] = cx + x * k; o[1] = cy - y * k; o[2] = z;
    };
    function draw(now) {
      ctx.clearRect(0, 0, W, H);
      const k = R * (1 + .35 * heroP), T = .38 + ptr.y * .1, rr = rot + ptr.x * .1;
      cR = Math.cos(rr); sR = Math.sin(rr); cT = Math.cos(T); sT = Math.sin(T);
      // partículas
      ctx.fillStyle = '#9FB0D3';
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy; if (p.y < -4) { p.y = H + 4; p.x = Math.random() * W; } if (p.x < -4) p.x = W + 4; if (p.x > W + 4) p.x = -4;
        ctx.globalAlpha = p.a * alphaK; ctx.fillRect(p.x, p.y, p.r, p.r);
      }
      // meridianos y paralelos
      ctx.globalAlpha = alphaK; ctx.strokeStyle = 'rgba(39,193,255,.18)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let m = 0; m < 12; m++) {
        const lon = m * Math.PI / 6; let pen = false;
        for (let la = -90; la <= 90; la += 6) {
          const v = vec(la * D, lon); view(v[0], v[1], v[2], k);
          if (o[2] > 0) { pen ? ctx.lineTo(o[0], o[1]) : ctx.moveTo(o[0], o[1]); pen = true; } else pen = false;
        }
      }
      for (let la = -60; la <= 60; la += 20) {
        let pen = false;
        for (let lo = 0; lo <= 360; lo += 6) {
          const v = vec(la * D, lo * D); view(v[0], v[1], v[2], k);
          if (o[2] > 0) { pen ? ctx.lineTo(o[0], o[1]) : ctx.moveTo(o[0], o[1]); pen = true; } else pen = false;
        }
      }
      ctx.stroke();
      // puntos
      for (const p of pts) {
        view(p.x, p.y, p.z, k);
        const z = o[2];
        if (z > 0) {
          if (p.m) { ctx.fillStyle = '#27C1FF'; ctx.globalAlpha = (.55 + .45 * z) * alphaK; ctx.fillRect(o[0] - 1, o[1] - 1, 2.4, 2.4); }
          else { ctx.fillStyle = '#C7D8FF'; ctx.globalAlpha = (.18 + .7 * z) * alphaK; ctx.fillRect(o[0] - .7, o[1] - .7, 1.5, 1.5); }
        } else if (!p.m) { ctx.fillStyle = '#7FA0DC'; ctx.globalAlpha = .1 * alphaK; ctx.fillRect(o[0], o[1], 1.1, 1.1); }
      }
      // arcos con paquetes
      ctx.lineWidth = 1.3;
      for (let i = arcs.length - 1; i >= 0; i--) {
        const a = arcs[i], u = (now - a.t0) / a.life;
        if (u > 1) { arcs.splice(i, 1); continue; }
        if (u < 0) continue;
        const fade = Math.sin(Math.PI * u), n = a.S.length - 1;
        ctx.strokeStyle = `rgba(39,193,255,${.32 * fade * alphaK})`; ctx.beginPath(); let pen = false;
        for (let s = 0; s <= n; s++) { const v = a.S[s]; view(v[0], v[1], v[2], k); if (o[2] > 0) { pen ? ctx.lineTo(o[0], o[1]) : ctx.moveTo(o[0], o[1]); pen = true; } else pen = false; }
        ctx.stroke();
        const idx = clamp(u * 1.25) * n;
        for (let s = Math.max(0, Math.floor(idx) - 7); s <= Math.floor(idx); s++) {
          const v = a.S[s]; view(v[0], v[1], v[2], k);
          if (o[2] <= 0) continue;
          const f = 1 - (idx - s) / 8;
          ctx.fillStyle = '#27C1FF'; ctx.globalAlpha = clamp(f) * alphaK * (s === Math.floor(idx) ? 1 : .6);
          const sz = s === Math.floor(idx) ? 3.2 : 2; ctx.fillRect(o[0] - sz / 2, o[1] - sz / 2, sz, sz);
        }
        ctx.globalAlpha = alphaK;
      }
      if (now - lastArc > 1200) { lastArc = now; if (arcs.length < 8) arcs.push(mkArc()); }
      // ciudades
      const sec = now / 1000;
      for (const c of cities) {
        view(c.v[0], c.v[1], c.v[2], k * 1.003);
        if (o[2] < .08) continue;
        const ph = ((sec + c.ph) % 1.8) / 1.8;
        ctx.globalAlpha = alphaK; ctx.fillStyle = '#27C1FF'; ctx.beginPath(); ctx.arc(o[0], o[1], 3, 0, 6.283); ctx.fill();
        ctx.strokeStyle = `rgba(39,193,255,${(1 - ph) * .85})`; ctx.beginPath(); ctx.arc(o[0], o[1], 4 + ph * 18, 0, 6.283); ctx.stroke();
        if (c.l && !mobile()) { ctx.font = '500 10px "JetBrains Mono",monospace'; ctx.fillStyle = '#E6EDFB'; ctx.globalAlpha = .9; ctx.fillText(c.n, o[0] + 14, o[1] - 10); }
      }
      ctx.globalAlpha = 1;
    }
    heroDraw = () => { size(); draw(performance.now()); };
    size();
    let last = performance.now(), running = false;
    const frame = now => {
      if (!heroVisible || document.hidden) { running = false; return; }
      const dt = Math.min(now - last, 50); last = now;
      ptr.x += (ptr.tx - ptr.x) * .06; ptr.y += (ptr.ty - ptr.y) * .06;
      rot += dt / 1000 * (7 * D) * (1 + 2.2 * heroP);
      draw(now);
      if (!mobile()) hudEls.forEach(e => { const p = +e.dataset.par; e.style.setProperty('--hx', (ptr.x * p).toFixed(1) + 'px'); e.style.setProperty('--hyy', (ptr.y * p).toFixed(1) + 'px'); });
      requestAnimationFrame(frame);
    };
    heroRun = () => { if (running || reduce) return; running = true; last = performance.now(); requestAnimationFrame(frame); };
    addEventListener('resize', () => { size(); if (reduce || !running) draw(performance.now()); });
    if (reduce) { draw(performance.now()); return; }
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { heroVisible = es[0].isIntersecting; if (heroVisible) heroRun(); }).observe(heroEl);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) heroRun(); });
    heroRun();
  }

  /* ---------------- Riel de fibra ---------------- */
  const spine = $('#spine');
  let secs = [], snodes = [], spMax = 1, spFracs = [], lastActive = -1;
  function spineBuild() {
    const wrap = $('#spine-nodes'); if (!wrap) return;
    secs = $$('[data-spine]');
    secs.forEach(s => {
      const a = document.createElement('a'); a.className = 'snode'; a.href = '#' + s.id; a.title = s.dataset.spine; a.tabIndex = -1;
      wrap.appendChild(a); snodes.push(a);
    });
    const end = document.createElement('a'); end.className = 'snode'; end.href = '#foot'; end.title = 'Fin'; end.tabIndex = -1; wrap.appendChild(end); snodes.push(end);
    spineMeasure();
  }
  function spineMeasure() {
    spMax = Math.max(1, document.documentElement.scrollHeight - vh);
    spFracs = secs.map(s => clamp((s.getBoundingClientRect().top + window.scrollY) / spMax));
    spFracs.push(1);
    snodes.forEach((n, i) => { n.style.top = (spFracs[i] * 100) + '%'; });
  }
  function updSpine() {
    const total = clamp(sy / spMax);
    spine.style.setProperty('--total', total.toFixed(4));
    if (!snodes.length) return;
    let act = 0;
    for (let i = 0; i < secs.length; i++) { if (secs[i].getBoundingClientRect().top <= vh * .4) act = i; }
    if (total > .995) act = snodes.length - 1;
    if (act !== lastActive) {
      lastActive = act;
      snodes.forEach((n, i) => { n.classList.toggle('active', i === act); n.classList.toggle('passed', i < act); });
      const nm = $('#sp-name'); if (nm) nm.textContent = act < secs.length ? secs[act].dataset.spine : 'Fin';
    }
    const pc = $('#sp-pct'); if (pc) pc.textContent = 'TENDIDO ' + Math.round(total * 100) + '%';
  }

  /* ---------------- Cursor, imán, spotlight, tilt ---------------- */
  function pointerFx() {
    addEventListener('pointermove', e => {
      ptr.tx = (e.clientX / vw - .5) * 2; ptr.ty = (e.clientY / vh - .5) * 2;
    }, { passive: true });
    if (!fine || reduce) return;
    const cur = $('#cursor'); let cxp = -100, cyp = -100, tx = -100, ty = -100;
    root.classList.add('has-cursor');
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; }, { passive: true });
    const loop = () => { cxp = lerp(cxp, tx, .2); cyp = lerp(cyp, ty, .2); cur.style.transform = `translate3d(${cxp}px,${cyp}px,0)`; requestAnimationFrame(loop); };
    loop();
    document.addEventListener('pointerover', e => {
      const t = e.target; if (!(t instanceof Element)) return;
      cur.classList.toggle('is-view', !!t.closest('[data-cursor="view"]'));
      cur.classList.toggle('is-link', !t.closest('[data-cursor="view"]') && !!t.closest('a,button,summary,input,select,textarea,label'));
    });
    $$('[data-magnet]').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--tx', (clamp((e.clientX - r.left - r.width / 2) / (r.width / 2), -1, 1) * 8).toFixed(1) + 'px');
        b.style.setProperty('--ty', (clamp((e.clientY - r.top - r.height / 2) / (r.height / 2), -1, 1) * 8).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty', '0px'); });
    });
  }
  function spotTilt() {
    $$('[data-spot]').forEach(el => el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }));
    if (reduce) return;
    $$('[data-tilt]').forEach(el => {
      el.addEventListener('pointermove', e => {
        if (e.pointerType === 'touch') return;
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        el.style.setProperty('--ry', (x * 12).toFixed(2) + 'deg'); el.style.setProperty('--rx', (-y * 12).toFixed(2) + 'deg');
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
  }

  /* ---------------- Manifiesto: palabra por palabra ---------------- */
  let words = [], wordsOn = -1;
  function splitWords(node) {
    Array.from(node.childNodes).forEach(n => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(t => {
          if (!t) return;
          if (/^\s+$/.test(t)) f.appendChild(document.createTextNode(t));
          else { const s = document.createElement('span'); s.className = 'w'; s.textContent = t; f.appendChild(s); }
        });
        n.replaceWith(f);
      } else if (n.nodeType === 1) splitWords(n);
    });
  }
  const manEl = $('[data-words]');
  function manifesto() { if (manEl && !reduce) { splitWords(manEl); words = $$('.w', manEl); } }
  function updManifesto() {
    if (!words.length) return;
    const r = manEl.getBoundingClientRect();
    if (r.bottom < -100 || r.top > vh + 100) { if (r.top > vh + 100 && wordsOn !== 0) { wordsOn = 0; words.forEach(w => w.classList.remove('on')); } else if (r.bottom < -100 && wordsOn !== words.length) { wordsOn = words.length; words.forEach(w => w.classList.add('on')); } return; }
    const p = clamp((vh * .82 - r.top) / (r.height + vh * .3));
    const n = Math.round(p * words.length * 1.08);
    if (n === wordsOn) return; wordsOn = n;
    words.forEach((w, i) => w.classList.toggle('on', i < n));
  }

  /* ---------------- Blueprint parallax ---------------- */
  const bps = $$('.bp-grid').map(el => ({ el, sec: el.parentElement }));
  function updBp() {
    bps.forEach(b => {
      const r = b.sec.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const lim = r.height * .08;
      b.el.style.setProperty('--bpy', clamp(-r.top * .2, -lim, lim).toFixed(1) + 'px');
    });
  }

  /* ---------------- Servicios: tarjetas apiladas ---------------- */
  const svcs = $$('[data-svc]');
  function updSvc() {
    const desk = isDesk();
    svcs.forEach((c, i) => {
      const inner = $('.svc-in', c);
      const next = svcs[i + 1];
      if (desk && next && !reduce) {
        const nt = next.getBoundingClientRect().top;
        const t = clamp((vh - nt) / (vh * .9));
        c.style.setProperty('--s', (1 - .06 * t).toFixed(4)); inner.style.setProperty('--s', (1 - .06 * t).toFixed(4));
        inner.style.setProperty('--b', (1 - .35 * t).toFixed(3));
      } else { inner.style.setProperty('--s', 1); inner.style.setProperty('--b', 1); }
      const m = $('.svc-media', c), r = m.getBoundingClientRect();
      if (r.bottom > -50 && r.top < vh + 50) {
        const t = clamp((r.top + r.height / 2 - vh / 2) / vh, -1, 1);
        m.style.setProperty('--py', (-t * 5).toFixed(2) + '%');
      }
    });
  }

  /* ---------------- Zoom «Del suelo al enlace» ---------------- */
  const zoomEl = $('#obra'), zFrame = $('.zoom-frame'), zWord = $('.zoom-word'), zLeg = $$('.zoom-legend li');
  function updZoom() {
    if (!zoomEl || !root.classList.contains('js')) return;
    const r = zoomEl.getBoundingClientRect();
    if (r.bottom < -50 || r.top > vh + 50) return;
    const total = Math.max(1, r.height - vh), p = clamp(-r.top / total);
    const m = window.innerWidth < 900, sx = m ? 11 : 27, sY = m ? 30 : 24;
    const e = ease(clamp((p - .03) / .37));
    zFrame.style.setProperty('--ix', (sx * (1 - e)).toFixed(2) + '%');
    zFrame.style.setProperty('--iy', (sY * (1 - e)).toFixed(2) + '%');
    zFrame.style.setProperty('--r', (28 * (1 - e)).toFixed(1) + 'px');
    zFrame.style.setProperty('--sc', (1.25 - .25 * e).toFixed(4));
    zFrame.style.setProperty('--ov', (.2 + .7 * e).toFixed(3));
    zWord.style.setProperty('--wx', ((p - .5) * .2 * vw).toFixed(1) + 'px');
    const ph = p < .3 ? '0' : (p < .72 ? '1' : '2');
    if (zoomEl.dataset.phase !== ph) zoomEl.dataset.phase = ph;
    const th = [.36, .48, .6];
    zLeg.forEach((li, i) => li.classList.toggle('on', p >= th[i] && p < .72));
  }

  /* ---------------- Proceso: carril horizontal fijado ---------------- */
  const procEl = $('#proceso'), procList = $('#proc-list'), procTrack = $('#proc-track'), procBar = $$('#proc-bar i');
  let pin = false, procDist = 0;
  function setupProc() {
    if (!procEl) return;
    pin = isDesk() && !reduce && root.classList.contains('js');
    procEl.classList.toggle('pin', pin);
    if (pin) {
      procDist = Math.max(0, procList.scrollWidth - window.innerWidth);
      procEl.style.height = (vh + procDist * 1.15) + 'px';
    } else { procEl.style.height = ''; procList.style.removeProperty('--tx'); }
  }
  function updProc() {
    if (!procEl) return;
    const r = procEl.getBoundingClientRect();
    if (r.bottom < -50 || r.top > vh + 50) return;
    if (pin) {
      const p = clamp(-r.top / Math.max(1, r.height - vh));
      procList.style.setProperty('--tx', (-p * procDist).toFixed(1) + 'px');
      procTrack.style.setProperty('--cp', p.toFixed(4));
      const idx = Math.min(4, Math.floor(p * 5));
      procBar.forEach((b, i) => b.classList.toggle('on', i <= idx));
    } else {
      const lr = procList.getBoundingClientRect();
      procList.style.setProperty('--lp', clamp((vh * .65 - lr.top) / lr.height).toFixed(4));
    }
  }

  /* ---------------- Odómetro «1998» ---------------- */
  const odo = $('#odo'); let odoDone = false;
  function updOdo() {
    if (!odo || odoDone) return;
    const r = odo.getBoundingClientRect();
    if (r.top > vh * .88 || r.bottom < 0) return;
    odoDone = true;
    if (reduce) return;
    const target = +odo.dataset.count, t0 = performance.now(), d = 1700;
    const step = now => {
      const t = clamp((now - t0) / d), v = Math.round(lerp(1900, target, 1 - Math.pow(1 - t, 3)));
      odo.textContent = v; if (t < 1) requestAnimationFrame(step); else odo.textContent = target;
    };
    requestAnimationFrame(step);
  }

  /* ---------------- Línea de tiempo ---------------- */
  const tlItems = $$('.tl-item'), yearEl = $('#tl-year'), tlSec = $('#historia');
  const yGrad = ['linear-gradient(120deg,#1B3BA3,#27C1FF)', 'linear-gradient(120deg,#041B4D,#1B3BA3)', 'linear-gradient(120deg,#1B3BA3,#5B7BFF)', 'linear-gradient(120deg,#1B3BA3,#FF8A1F)'];
  let curYear = '1998';
  function setYear(txt, gi) {
    if (txt === curYear) return;
    const old = curYear; curYear = txt; yearEl.innerHTML = '';
    Array.from(txt).forEach((ch, i) => {
      const s = document.createElement('span'); s.textContent = ch;
      if (old[i] !== ch && !reduce) { s.className = 'roll'; s.style.animationDelay = (i * 70) + 'ms'; }
      yearEl.appendChild(s);
    });
    yearEl.style.setProperty('--yg', yGrad[gi]);
  }
  function updTimeline() {
    if (!tlSec || !yearEl) return;
    const sr = tlSec.getBoundingClientRect();
    if (sr.bottom < 0 || sr.top > vh) return;
    let act = 0;
    tlItems.forEach((it, i) => { if (it.getBoundingClientRect().top < vh * .55) act = i; });
    setYear(tlItems[act].dataset.year, act);
    $$('.tl-fig img').forEach(img => {
      const r = img.parentElement.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) img.style.setProperty('--py', (-clamp((r.top + r.height / 2 - vh / 2) / vh, -1, 1) * 5).toFixed(2) + '%');
    });
  }

  /* ---------------- Galería: carriles infinitos + lightbox ---------------- */
  const lanes = $$('.lane'), gItems = [];
  function lanesCollect() {
    $$('.g-card').forEach(c => {
      const i = +c.dataset.i, im = $('img', c);
      const gc = $('.g-cap', c); gItems[i] = { src: im.getAttribute('src'), alt: im.alt, cap: gc ? gc.textContent.trim() : im.alt };
    });
  }
  function setupLanes() {
    if (reduce || !root.classList.contains('js')) return;
    lanes.forEach(l => {
      const tr = $('.lane-track', l);
      $$('.clone', tr).forEach(c => c.remove());
      const orig = Array.from(tr.children);
      l.classList.remove('is-loop');
      const setW = tr.scrollWidth; if (!setW) return;
      const copies = Math.ceil(window.innerWidth / setW) + 1;
      for (let c = 1; c < copies; c++) orig.forEach(n => { const cl = n.cloneNode(true); cl.classList.add('clone'); cl.setAttribute('aria-hidden', 'true'); cl.tabIndex = -1; tr.appendChild(cl); });
      l.style.setProperty('--shift', setW + 'px');
      l.style.setProperty('--dur', (setW / (l.dataset.dir === '-1' ? 34 : 44)).toFixed(1) + 's');
      l.classList.add('is-loop');
    });
  }
  function lightbox() {
    const dlg = $('#lightbox'); if (!dlg) return;
    const img = $('#lb-img'), cap = $('#lb-cap'); let cur = 0;
    const set = i => { cur = (i + gItems.length) % gItems.length; const g = gItems[cur]; img.src = g.src; img.alt = g.alt; cap.textContent = g.cap; };
    const open = i => { set(i); if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', ''); };
    const close = () => { if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open'); };
    $$('.lane').forEach(l => l.addEventListener('click', e => { const c = e.target.closest('.g-card'); if (c) open(+c.dataset.i); }));
    $('#lb-close').addEventListener('click', close);
    $('#lb-prev').addEventListener('click', () => set(cur - 1));
    $('#lb-next').addEventListener('click', () => set(cur + 1));
    dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
    dlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') set(cur - 1); if (e.key === 'ArrowRight') set(cur + 1); });
  }

  /* ---------------- Zonas ---------------- */
  function zones() {
    const map = $('#zon-map'); if (!map) return;
    const btns = $$('.zone-btn'), nodes = $$('.node', map), cta = $('#zone-cta'), ctaT = $('#zone-cta-t'), nm = $('#map-name');
    let auto = true, idx = 0;
    const set = (key, user) => {
      const b = btns.find(x => x.dataset.zone === key); if (!b) return;
      btns.forEach(x => x.classList.toggle('is-on', x === b));
      nodes.forEach(n => n.classList.toggle('on', n.dataset.n === key));
      map.dataset.zone = key; nm.textContent = b.dataset.name;
      ctaT.textContent = `Estoy en ${b.dataset.name}, atiéndanme`;
      cta.dataset.wa = `Hola, mi proyecto es en ${b.dataset.name}.`;
      if (WHATSAPP_NUMBER) cta.href = waUrl(cta.dataset.wa);
      idx = btns.indexOf(b); if (user) auto = false;
    };
    btns.forEach(b => {
      b.addEventListener('click', () => set(b.dataset.zone, true));
      b.addEventListener('pointerenter', () => { if (fine) set(b.dataset.zone, true); });
    });
    nodes.forEach(n => n.addEventListener('click', () => set(n.dataset.n, true)));
    set('cdmx', false);
    if (!reduce) setInterval(() => { if (auto && document.hasFocus() !== false) set(btns[(idx + 1) % btns.length].dataset.zone, false); }, 3000);
  }

  /* ---------------- FAQ ---------------- */
  function faq() {
    $$('.qa').forEach(d => {
      const s = $('summary', d), a = $('.qa-a', d);
      s.addEventListener('click', e => {
        e.preventDefault();
        if (reduce || !a.animate) { d.open = !d.open; return; }
        if (d.open) {
          const h = a.offsetHeight;
          const an = a.animate([{ height: h + 'px' }, { height: '0px' }], { duration: 350, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
          an.onfinish = () => { d.open = false; an.cancel(); };
        } else {
          d.open = true; const h = a.offsetHeight;
          a.animate([{ height: '0px' }, { height: h + 'px' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
        }
      });
    });
  }

  /* ---------------- Formulario → WhatsApp ---------------- */
  function form() {
    const f = $('#form'); if (!f) return;
    const nom = $('#f-nombre'), btn = $('#form-btn');
    const check = () => { const ok = nom.value.trim().length > 1; nom.parentElement.classList.toggle('ok', ok); nom.parentElement.classList.toggle('bad', !ok && nom.dataset.touched === '1'); return ok; };
    nom.addEventListener('input', check);
    nom.addEventListener('blur', () => { nom.dataset.touched = '1'; check(); });
    f.addEventListener('submit', e => {
      e.preventDefault();
      if (!WHATSAPP_NUMBER) return;
      nom.dataset.touched = '1';
      if (!check()) { nom.focus(); return; }
      const g = id => $(id).value.trim();
      const emp = g('#f-empresa'), msg = g('#f-msg');
      const text = `Hola, soy ${g('#f-nombre')}${emp ? `, de ${emp}` : ''}. Me interesa: ${g('#f-serv')}. Mi proyecto está en: ${g('#f-zona')}. ${msg}`.trim();
      btn.classList.add('loading'); btn.disabled = true;
      setTimeout(() => {
        const a = document.createElement('a'); a.href = waUrl(text); a.target = '_blank'; a.rel = 'noopener noreferrer';
        document.body.appendChild(a); a.click(); a.remove();
        btn.classList.remove('loading'); btn.disabled = false;
      }, 600);
    });
  }

  /* ---------------- Footer revelado + marca ---------------- */
  const foot = $('#foot'), mainEl = $('#main'), footWord = $('#foot-word');
  let fx = false, footH = 0;
  function setupFooter() {
    footH = foot.offsetHeight;
    fx = isDesk() && !reduce && footH < vh * .95;
    root.classList.toggle('fx-footer', fx);
    if (fx) root.style.setProperty('--foot-h', footH + 'px');
  }
  function updFooter() {
    let p;
    if (fx) p = clamp((vh - mainEl.getBoundingClientRect().bottom) / footH);
    else { const r = foot.getBoundingClientRect(); p = clamp((vh - r.top) / r.height); }
    footWord.style.setProperty('--f', p.toFixed(3));
  }

  /* ---------------- Hero con scroll ---------------- */
  function updHero() {
    const r = heroEl.getBoundingClientRect();
    heroP = clamp(-r.top / (r.height * .9));
    const copy = $('[data-hero-copy]');
    copy.style.setProperty('--hy', (-heroP * vh * .4).toFixed(1) + 'px');
    copy.style.setProperty('--ho', clamp(1 - heroP * 1.5).toFixed(3));
  }

  /* ---------------- Bucle de scroll ---------------- */
  let ticking = false;
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  function update() {
    ticking = false; sy = window.scrollY; vh = window.innerHeight; vw = window.innerWidth;
    updHeader(); updHero(); updSpine(); updManifesto(); updBp(); updSvc(); updZoom(); updProc(); updOdo(); updTimeline(); updFooter(); geoReveal();
  }
  function measure() {
    vw = window.innerWidth; vh = window.innerHeight;
    setupProc(); setupFooter(); setupLanes(); spineMeasure(); update();
  }
  let rzT;
  addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(measure, 120); req(); });
  addEventListener('scroll', req, { passive: true });
  addEventListener('load', () => { setTimeout(measure, 100); });

  /* ---------------- Botón flotante ---------------- */
  function waFloat() {
    const w = $('#wa-float'); if (!w) return;
    setTimeout(() => { w.classList.add('show-tip'); setTimeout(() => w.classList.remove('show-tip'), 5000); }, 6000);
  }

  /* ---------------- Arranque ---------------- */
  setupWA();
  loader();
  initReveal();
  initMenu();
  rotator();
  manifesto();
  lanesCollect();
  lightbox();
  zones();
  faq();
  form();
  spineBuild();
  pointerFx();
  spotTilt();
  heroCanvas();
  waFloat();
  setupProc(); setupFooter(); setupLanes();
  update();
  setTimeout(measure, 600);
})();
