/* Fiorire — motion & bouquet composer */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const root = document.documentElement;
  const ease = 'expo.out';
  if (!window.gsap || !window.ScrollTrigger) { window.__rescue && window.__rescue(); return; }
  gsap.registerPlugin(ScrollTrigger);

  /* ---------------- headings into masked lines ---------------- */
  $$('.h2, .final-h').forEach((el) => {
    el.innerHTML = el.innerHTML.split(/<br\s*\/?>/i).map((p) => `<span class="hl"><span>${p.trim()}</span></span>`).join('');
  });

  /* ---------------- smooth scroll, nav, menu ---------------- */
  let lenis = null;
  if (!reduced && window.Lenis) { lenis = new Lenis({ duration: 1.25, smoothWheel: true }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
  const go = (t) => (lenis ? lenis.scrollTo(t, { duration: 1.8 }) : t === 0 ? scrollTo({ top: 0, behavior: 'smooth' }) : t.scrollIntoView({ behavior: 'smooth' }));
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href'), t = id === '#top' ? 0 : $(id); if (t === null) return;
    e.preventDefault(); root.classList.remove('menu-open'); lenis && lenis.start(); go(t);
  }));
  $('.nav-menu').addEventListener('click', () => { root.classList.toggle('menu-open'); lenis && (root.classList.contains('menu-open') ? lenis.stop() : lenis.start()); });
  const nav = $('.nav');
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => nav.classList.toggle('solid', s.scroll() > 30) });
  $$('.nav-links a').forEach((a) => { const t = $(a.getAttribute('href')); if (t) ScrollTrigger.create({ trigger: t, start: 'top 50%', end: 'bottom 50%', refreshPriority: -1, onToggle: (s) => a.classList.toggle('on', s.isActive) }); });
  $('.to-top').addEventListener('click', () => go(0));

  /* ---------------- falling petals ---------------- */
  (function petals() {
    const cv = $('.petals'), cx = cv.getContext('2d');
    if (reduced) { cv.remove(); return; }
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    let W = 0, H = 0;
    const size = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener('resize', size);
    const cols = ['142,27,42', '179,38,58', '233,207,200', '217,140,149'];
    const N = innerWidth < 700 ? 9 : 16;
    const P = Array.from({ length: N }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, s: 6 + Math.random() * 9, vy: 0.25 + Math.random() * 0.5, sw: Math.random() * 6.28, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.02, c: cols[(Math.random() * cols.length) | 0], a: 0.25 + Math.random() * 0.35 }));
    let vel = 0;
    if (lenis) lenis.on('scroll', (e) => (vel = e.velocity || 0));
    const draw = (p) => {
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(p.sw * 0.7)));
      cx.beginPath(); cx.moveTo(0, -p.s); cx.bezierCurveTo(p.s * 0.9, -p.s * 0.6, p.s * 0.7, p.s * 0.7, 0, p.s); cx.bezierCurveTo(-p.s * 0.7, p.s * 0.7, -p.s * 0.9, -p.s * 0.6, 0, -p.s);
      cx.fillStyle = `rgba(${p.c},${p.a})`; cx.fill(); cx.restore();
    };
    gsap.ticker.add(() => {
      if (document.hidden) return;
      cx.clearRect(0, 0, W, H);
      const boost = Math.max(-6, Math.min(6, vel * 0.15));
      P.forEach((p) => {
        p.sw += 0.012; p.r += p.vr; p.y += p.vy + boost * 0.5; p.x += Math.sin(p.sw) * 0.5;
        if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; } if (p.y < -30) p.y = H + 10;
        draw(p);
      });
    });
  })();

  /* ---------------- cursor + magnetic ---------------- */
  if (fine && !reduced) {
    const c = $('.cursor'), xTo = gsap.quickTo(c, 'x', { duration: 0.5, ease: 'power3' }), yTo = gsap.quickTo(c, 'y', { duration: 0.5, ease: 'power3' });
    addEventListener('mousemove', (e) => { xTo(e.clientX); yTo(e.clientY); });
    $$('[data-cursor]').forEach((el) => { el.addEventListener('mouseenter', () => c.classList.add('on')); el.addEventListener('mouseleave', () => c.classList.remove('on')); });
    $$('.magnetic').forEach((m) => {
      m.addEventListener('mousemove', (e) => { const r = m.getBoundingClientRect(); gsap.to(m, { x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.3, duration: 0.6, ease: 'power3' }); });
      m.addEventListener('mouseleave', () => gsap.to(m, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1,.4)' }));
    });
  }

  const count = (el) => { const to = +el.dataset.to, dec = +(el.dataset.dec || 0), o = { v: 0 }; gsap.to(o, { v: to, duration: 2.2, ease: 'power3.out', onUpdate: () => (el.textContent = o.v.toFixed(dec)) }); };

  /* ---------------- toast ---------------- */
  const toast = (msg) => { const t = $('.toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 3600); };

  /* ---------------- bouquet composer ---------------- */
  (function composer() {
    const NS = 'http://www.w3.org/2000/svg';
    const gF = $('.bd-flowers'), gG = $('.bd-green'), gW = $('.bd-wrap'), sum = $('.bd-summary'), note = $('#bd-note');
    const PAL = {
      Rosso: ['#8e1b2a', '#b3263a', '#6d1320', '#c9384d'], Blush: ['#f2c6c2', '#e8a5a5', '#f7dcd6', '#d98c95'],
      Bianco: ['#fbf8f2', '#efe9dc', '#f5f1e6', '#e3dccb'], Sole: ['#f4b63f', '#f7d36b', '#e8922c', '#fbe39a'], Lavanda: ['#b9a3d6', '#9b82c2', '#d8c9ec', '#7d64a8'],
    };
    const WRAP = { Kraft: ['#c49a6c', '#a87f53', '#8e1b2a'], Noir: ['#2a2020', '#120d0d', '#b08d57'], Ivory: ['#efe6d6', '#d9ccb6', '#8e1b2a'] };
    const SIZE = { Petite: [78, 7], Grande: [108, 13], Maestoso: [138, 21] };
    const MIX = { Love: ['rose'], Birthday: ['daisy', 'rose', 'peony'], Congratulations: ['star', 'peony', 'daisy'], "I'm sorry": ['rose', 'peony'], 'Thank you': ['peony', 'rose'], 'Just because': ['daisy', 'star'] };
    const PHRASE = { Love: 'to say I love you', Birthday: 'for a birthday', Congratulations: 'to say congratulations', "I'm sorry": 'to say sorry, properly', 'Thank you': 'to say thank you', 'Just because': 'for no reason at all' };
    const st = { feeling: 'Love', palette: 'Rosso', size: 'Grande', wrap: 'Noir' };
    const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
    const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };
    const flower = (type, x, y, r, col) => {
      const g = el('g', { transform: `translate(${x} ${y})` });
      const inner = el('g', {}, g);
      if (type === 'rose') {
        for (let i = 0; i < 6; i++) el('ellipse', { cx: 0, cy: -r * 0.55, rx: r * 0.55, ry: r * 0.5, fill: shade(col, 0.92), transform: `rotate(${i * 60})` }, inner);
        el('circle', { r: r * 0.72, fill: col }, inner);
        el('path', { d: `M${-r * 0.5} 0 a${r * 0.5} ${r * 0.5} 0 1 1 ${r * 0.5} ${r * 0.5} a${r * 0.35} ${r * 0.35} 0 1 1 ${-r * 0.1} ${-r * 0.62} a${r * 0.2} ${r * 0.2} 0 1 1 ${r * 0.18} ${r * 0.3}`, fill: 'none', stroke: shade(col, 0.68), 'stroke-width': Math.max(1.2, r * 0.09), 'stroke-linecap': 'round' }, inner);
      } else if (type === 'daisy') {
        for (let i = 0; i < 12; i++) el('ellipse', { cx: 0, cy: -r * 0.55, rx: r * 0.2, ry: r * 0.5, fill: col, transform: `rotate(${i * 30})` }, inner);
        el('circle', { r: r * 0.3, fill: '#d79a2b' }, inner); el('circle', { r: r * 0.18, fill: '#a8701a' }, inner);
      } else if (type === 'peony') {
        [1, 0.74, 0.48].forEach((k, j) => { for (let i = 0; i < 7; i++) el('ellipse', { cx: 0, cy: -r * 0.42 * k, rx: r * 0.42 * k, ry: r * 0.5 * k, fill: shade(col, 1 - j * 0.1), transform: `rotate(${i * 51 + j * 20})` }, inner); });
        el('circle', { r: r * 0.16, fill: shade(col, 0.7) }, inner);
      } else {
        for (let i = 0; i < 6; i++) el('path', { d: `M0 0 C${r * 0.28} ${-r * 0.3} ${r * 0.18} ${-r * 0.8} 0 ${-r} C${-r * 0.18} ${-r * 0.8} ${-r * 0.28} ${-r * 0.3} 0 0Z`, fill: col, transform: `rotate(${i * 60})` }, inner);
        for (let i = 0; i < 6; i++) el('line', { x1: 0, y1: 0, x2: 0, y2: -r * 0.45, stroke: shade(col, 0.55), 'stroke-width': 1.2, transform: `rotate(${i * 60 + 30})` }, inner);
        el('circle', { r: r * 0.12, fill: '#d79a2b' }, inner);
      }
      return g;
    };
    const draw = (animate) => {
      const [R, n] = SIZE[st.size], cols = PAL[st.palette], [w1, w2, rib] = WRAP[st.wrap], mix = MIX[st.feeling];
      gF.innerHTML = ''; gG.innerHTML = ''; gW.innerHTML = '';
      // greenery
      const leaves = Math.round(n * 1.3) + 6;
      for (let i = 0; i < leaves; i++) {
        const a = Math.PI + (i / (leaves - 1)) * Math.PI, rr = R * (0.9 + (i % 3) * 0.12);
        const x = 200 + Math.cos(a) * rr, y = 200 + Math.sin(a) * rr * 0.85;
        el('ellipse', { cx: x, cy: y, rx: 9 + (i % 4) * 2, ry: 24 + (i % 3) * 5, fill: ['#5f6f4f', '#7d8b6a', '#4b5a3d'][i % 3], transform: `rotate(${(a * 180) / Math.PI + 90} ${x} ${y})` }, gG);
      }
      for (let i = 0; i < 9; i++) { const a = Math.PI * 1.08 + (i / 8) * Math.PI * 0.84, x = 200 + Math.cos(a) * (R + 18), y = 205 + Math.sin(a) * (R + 18) * 0.85; el('circle', { cx: x, cy: y, r: 5, fill: '#9fb08c' }, gG); el('circle', { cx: x + 7, cy: y + 8, r: 4, fill: '#8a9c78' }, gG); }
      el('path', { d: `M${200 - R * 0.45} 250 L190 455 M200 250 L200 460 M${200 + R * 0.45} 250 L210 455`, stroke: '#5f6f4f', 'stroke-width': 4, 'stroke-linecap': 'round', fill: 'none' }, gG);
      // flowers, phyllotaxis inside a dome
      const fr = Math.min(42, (R / Math.sqrt(n)) * 1.12);
      const items = [];
      for (let i = 0; i < n; i++) {
        const r = R * 0.9 * Math.sqrt((i + 0.5) / n), a = i * 2.39996;
        items.push({ x: 200 + Math.cos(a) * r, y: 200 + Math.sin(a) * r * 0.78 - (1 - r / R) * 16, i });
      }
      items.sort((p, q) => p.y - q.y).forEach((p) => {
        const g = flower(mix[p.i % mix.length], p.x, p.y, fr * (0.92 + ((p.i * 7) % 5) * 0.04), cols[p.i % cols.length]);
        gF.appendChild(g);
      });
      // wrap
      const top = 238, wl = 200 - R - 30, wr = 200 + R + 30;
      el('path', { d: `M${wl} ${top} L${wr} ${top} L226 468 L174 468Z`, fill: w2 }, gW);
      el('path', { d: `M${wl + 10} ${top + 26} Q200 ${top + 70} ${wr - 10} ${top + 26} L222 468 L178 468Z`, fill: w1 }, gW);
      el('path', { d: `M${wl + 10} ${top + 26} Q200 ${top + 70} ${wr - 10} ${top + 26}`, fill: 'none', stroke: shade(w1.startsWith('#') ? w1 : '#888888', 0.8), 'stroke-width': 1.5 }, gW);
      el('path', { d: 'M200 400 C176 380 160 392 168 408 C176 420 192 410 200 400 C208 410 224 420 232 408 C240 392 224 380 200 400Z', fill: rib }, gW);
      el('path', { d: 'M196 404 L184 446 M204 404 L218 444', stroke: rib, 'stroke-width': 5, 'stroke-linecap': 'round' }, gW);
      el('circle', { cx: 200, cy: 402, r: 6, fill: shade(rib, 0.8) }, gW);
      // summary
      sum.textContent = `A ${st.size} bouquet in ${st.palette}, wrapped in ${st.wrap}, ${PHRASE[st.feeling]}.`;
      if (animate && !reduced) {
        const fs = $$(':scope > g > g', gF);
        gsap.fromTo(fs, { scale: 0, rotate: -60, transformOrigin: '50% 50%' }, { scale: 1, rotate: 0, duration: 1, ease: 'back.out(1.7)', stagger: { each: 0.035, from: 'center' } });
        gsap.fromTo(gG.children, { scale: 0.4, autoAlpha: 0, transformOrigin: '50% 100%' }, { scale: 1, autoAlpha: 1, duration: 0.9, ease, stagger: 0.008 });
        gsap.fromTo(gW, { y: 16 }, { y: 0, duration: 0.8, ease: 'elastic.out(1,.5)' });
        gsap.fromTo(sum, { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, ease });
      }
    };
    $$('.chips, .swatches').forEach((grp) => $$('button', grp).forEach((b) => b.addEventListener('click', () => {
      $$('button', grp).forEach((x) => x.classList.toggle('on', x === b));
      st[grp.dataset.k] = b.dataset.v || b.textContent.trim(); draw(true);
    })));
    // the bouquet idles: a slow breathing sway
    if (!reduced) gsap.to('.bd-svg', { rotate: 1.5, transformOrigin: '50% 95%', duration: 3.2, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    const order = () => [
      'Ciao Fiorire! I would like to order a bouquet:',
      `• Feeling: ${st.feeling}`, `• Palette: ${st.palette}`, `• Size: ${st.size}`, `• Wrap: ${st.wrap}`,
      note.value.trim() ? `• Card: "${note.value.trim()}"` : '• Card: (you choose the words)',
      '• Delivery area & date: ',
    ].join('\n');
    const copy = async (txt) => { try { await navigator.clipboard.writeText(txt); return true; } catch (e) { const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) {} t.remove(); return ok; } };
    $('.bd-copy').addEventListener('click', async () => toast((await copy(order())) ? 'Your order is copied ✿ Paste it anywhere.' : 'Could not copy. Please type it in our DM.'));
    $('.bd-send').addEventListener('click', async () => { const ok = await copy(order()); toast(ok ? 'Order copied ✿ Paste it in our Instagram DM.' : 'Opening our DM…'); setTimeout(() => window.open('https://ig.me/m/fiorire.pk', '_blank', 'noopener'), 700); });
    draw(false);
    ScrollTrigger.create({ trigger: '.builder', start: 'top 60%', once: true, onEnter: () => draw(true) });
  })();

  /* ---------------- scroll choreography ---------------- */
  function motion() {
    if (reduced) { $$('.mf-text').forEach((m) => m.classList.add('done')); return; }
    $$('.h2, .final-h').forEach((h) => gsap.from($$('.hl > span', h), { yPercent: 110, duration: 1.5, ease, stagger: 0.1, scrollTrigger: { trigger: h, start: 'top 86%' } }));
    $$('.kick').forEach((k) => gsap.from(k, { x: -30, autoAlpha: 0, duration: 1.2, ease, scrollTrigger: { trigger: k, start: 'top 90%' } }));

    // manifesto: words light up as you read
    const mf = $('.mf-text');
    mf.innerHTML = mf.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(' ');
    const ws = $$('.w', mf);
    ScrollTrigger.create({ trigger: mf, start: 'top 78%', end: 'bottom 45%', scrub: true, onUpdate: (s) => { const k = Math.round(s.progress * ws.length); ws.forEach((w, i) => w.classList.toggle('on', i < k)); } });
    [['.p1', -120], ['.p2', -60], ['.p3', -180]].forEach(([s, y]) => gsap.fromTo(s, { y: 80 }, { y, ease: 'none', scrollTrigger: { trigger: '.manifesto', start: 'top bottom', end: 'bottom top', scrub: true } }));
    gsap.from('.mf-sign', { y: 30, autoAlpha: 0, duration: 1.2, ease, scrollTrigger: { trigger: '.mf-sign', start: 'top 90%' } });

    // hero art drifts as you leave
    gsap.to('.arch-main img', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.arch-small', { yPercent: -30, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.badge', { y: -80, rotate: 40, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    // collections: the gallery walks sideways
    ScrollTrigger.matchMedia({
      '(min-width: 961px)': () => {
        const track = $('.col-track'), view = $('.col-view'), dist = () => Math.max(0, track.scrollWidth - view.clientWidth);
        const tw = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.collections', pin: '.col-pin', start: 'top top', end: () => '+=' + dist(), scrub: 0.8, invalidateOnRefresh: true, onUpdate: (s) => gsap.set('.col-bar i', { scaleX: s.progress }) } });
        $$('.card .arch img').forEach((im) => gsap.fromTo(im, { scale: 1.25 }, { scale: 1.02, ease: 'none', scrollTrigger: { trigger: im.closest('.card'), containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } }));
        return () => tw.scrollTrigger && tw.scrollTrigger.kill();
      },
    });
    gsap.from('.card', { y: 80, autoAlpha: 0, duration: 1.4, ease, stagger: 0.08, scrollTrigger: { trigger: '.collections', start: 'top 75%' } });

    // ritual: the stem grows, each step blooms
    const fg = $('.rt-fg'), L = fg.getTotalLength();
    fg.style.strokeDasharray = L; fg.style.strokeDashoffset = L;
    gsap.to(fg, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.rt-body', start: 'top 60%', end: 'bottom 60%', scrub: 0.6 } });
    $$('.rt').forEach((r, i) => {
      ScrollTrigger.create({ trigger: r, start: 'top 62%', onEnter: () => r.classList.add('on'), onLeaveBack: () => r.classList.remove('on') });
      gsap.from($$('h3, p', r), { y: 40, autoAlpha: 0, duration: 1.3, ease, stagger: 0.1, scrollTrigger: { trigger: r, start: 'top 80%' } });
      const fig = $('figure', r);
      gsap.from(fig, { clipPath: 'inset(100% 0 0 0 round 999px 999px 14px 14px)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: r, start: 'top 80%' } });
      gsap.fromTo($('img', fig), { yPercent: -8 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: r, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // builder
    gsap.from('.bd-stage', { y: 80, autoAlpha: 0, duration: 1.5, ease, scrollTrigger: { trigger: '.bd-grid', start: 'top 80%' } });
    gsap.from('.bd-form fieldset, .bd-actions', { y: 40, autoAlpha: 0, duration: 1.2, ease, stagger: 0.08, scrollTrigger: { trigger: '.bd-form', start: 'top 80%' } });

    // occasions
    gsap.from('.oc', { y: 90, autoAlpha: 0, scale: 0.96, duration: 1.5, ease, stagger: 0.1, scrollTrigger: { trigger: '.bento', start: 'top 82%' } });

    // italia: the window opens onto Rome
    gsap.to('.it-media', { clipPath: 'inset(0% 0% 0% 0% round 40px)', ease: 'none', scrollTrigger: { trigger: '.italia', start: 'top 85%', end: 'top 10%', scrub: true } });
    gsap.fromTo('.it-media img', { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.italia', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.it-copy > *:not(.h2), .it-flag i', { y: 40, autoAlpha: 0, duration: 1.3, ease, stagger: 0.1, scrollTrigger: { trigger: '.it-copy', start: 'top 85%' } });

    // journal + visit
    gsap.from('.wl', { y: 70, autoAlpha: 0, duration: 1.3, ease, stagger: 0.08, scrollTrigger: { trigger: '.wall', start: 'top 85%' } });
    gsap.from('.br', { y: 70, autoAlpha: 0, duration: 1.4, ease, stagger: 0.12, scrollTrigger: { trigger: '.branches', start: 'top 85%' } });
    $$('.br-art path').forEach((p) => { const l = p.getTotalLength(); p.style.strokeDasharray = l; p.style.strokeDashoffset = l; gsap.to(p, { strokeDashoffset: 0, duration: 2.4, ease: 'power2.inOut', scrollTrigger: { trigger: p.closest('.br'), start: 'top 80%' } }); });
    gsap.from('.final-ctas', { y: 30, autoAlpha: 0, duration: 1.2, ease, scrollTrigger: { trigger: '.final', start: 'top 75%' } });
    gsap.from('.ft-word', { yPercent: 50, autoAlpha: 0, duration: 1.8, ease, scrollTrigger: { trigger: '.foot', start: 'top 85%' } });
    $$('.hero-sprig path').forEach((p) => { const l = p.getTotalLength(); p.style.strokeDasharray = l; p.style.strokeDashoffset = l; });
  }

  /* ---------------- loader → hero ---------------- */
  const heroIn = () => {
    root.style.overflow = ''; lenis && lenis.start();
    if (reduced) return;
    gsap.timeline({ defaults: { ease } })
      .from('.hero-h .hl > span', { yPercent: 115, duration: 1.7, stagger: 0.12 }, 0)
      .from('.eyebrow, .hero-p, .hero-ctas, .hero-proof', { y: 30, autoAlpha: 0, duration: 1.3, stagger: 0.1 }, 0.4)
      .from('.arch-main', { clipPath: 'inset(100% 0 0 0 round 999px 999px 18px 18px)', duration: 1.8, ease: 'expo.inOut' }, 0)
      .from('.arch-main img', { scale: 1.5, duration: 2.4 }, 0.2)
      .from('.arch-small', { y: 120, autoAlpha: 0, duration: 1.6 }, 0.6)
      .from('.badge', { scale: 0, rotate: -120, duration: 1.6, ease: 'back.out(1.4)' }, 0.8)
      .to('.hero-sprig path', { strokeDashoffset: 0, duration: 2, ease: 'power2.inOut', stagger: 0.15 }, 0.9)
      .from('.nav', { y: -30, autoAlpha: 0, duration: 1.2, clearProps: 'transform,opacity,visibility' }, 0.3)
      .from('.hero-foot', { autoAlpha: 0, duration: 1 }, 1.2)
      .add(() => $$('.hero .num').forEach(count), 0.8);
  };
  const ready = Promise.race([Promise.all([document.fonts.ready, new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })))]), new Promise((r) => setTimeout(r, 4000))]);
  const loader = $('.loader');
  const dropLoader = () => { if (loader && loader.isConnected) loader.remove(); };
  root.style.overflow = 'hidden'; lenis && lenis.stop();
  if (reduced) { ready.then(() => { dropLoader(); motion(); heroIn(); }); return; }
  const rose = $$('.ld-rose path');
  rose.forEach((p) => { const l = p.getTotalLength(); p.style.strokeDasharray = l; p.style.strokeDashoffset = l; });
  gsap.timeline()
    .to(rose, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut', stagger: 0.12 }, 0)
    .to('.ld-word span', { y: 0, opacity: 1, duration: 0.9, ease, stagger: 0.07 }, 0.7)
    .to('.ld-sub', { opacity: 1, duration: 0.8 }, 1.3);
  Promise.all([ready, new Promise((r) => setTimeout(r, 2400))]).then(() => {
    motion();
    gsap.timeline()
      .to('.ld-word span', { y: -16, opacity: 0, duration: 0.5, ease: 'power2.in', stagger: 0.03 })
      .to('.ld-rose, .ld-sub', { scale: 0.85, opacity: 0, duration: 0.6, ease: 'power2.in' }, 0)
      .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' }, 0.4)
      .add(heroIn, 0.75)
      .add(() => { dropLoader(); ScrollTrigger.refresh(); });
  });
  gsap.set(loader, { clipPath: 'inset(0 0 0% 0)' });
  addEventListener('load', () => setTimeout(() => ScrollTrigger.refresh(), 300));
  let rf; $$('img').forEach((im) => { if (!im.complete) im.addEventListener('load', () => { clearTimeout(rf); rf = setTimeout(() => ScrollTrigger.refresh(), 250); }, { once: true }); });
})();
