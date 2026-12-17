/* ═══════════════════════════════════════════════════════════
   MATHAFI — polish.js : طبقة التفاعل (باش الزائر يبقى ويكتاشف)
   • شريط تقدّم + scrollspy فـ النافبار
   • الهيرو: دخول متدرّج (ملي كيسالي الـ intro) + ضو كيتبع الماوس + غبار ذهبي + scroll cue
   • marquee الجهات والمجموعات (من data.js) · ميلان 3D للبطاقات · أزرار "مغناطيسية"
   • لعبة الكنوز (teaser): كارطات كتتقلب بوحدها
   • Dock: CTA لاصق كيتبدل (جولة ← لعبة ← أنشئ متحفك) · Exit hint لطيف مرة وحدة (desktop)
   طفّي أي ميزة من CFG. كلشي كيحترم prefers-reduced-motion، ومتعدد اللغات (AR/FR).
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const CFG = { progress: true, hero: true, particles: true, spotlight: true, marquee: true, tilt: true, magnet: true, dock: true, exitHint: true, game: true };
  const root = document.documentElement, M = window.MATHAFI || {};
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const lang = () => (root.lang === 'fr' ? 'fr' : 'ar');
  const tr = (ar, fr) => (lang() === 'fr' ? fr : ar);
  const FR = (M.i18n && M.i18n.FR) || {};
  const tt = ar => (lang() === 'fr' && FR[ar]) || ar;
  const introOn = () => root.classList.contains('has-intro');
  const modalOpen = () => document.body.classList.contains('is-locked');
  const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const ss = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };
  const whenIntroDone = cb => {
    if (!introOn()) return cb();
    const mo = new MutationObserver(() => { if (!introOn()) { mo.disconnect(); cb(); } });
    mo.observe(root, { attributes: true, attributeFilter: ['class'] });
  };
  const hero = $('#hero');
  const onLang = [];                                           // دوال كتتعاود ملي كتبدل اللغة
  new MutationObserver(() => onLang.forEach(f => f())).observe(root, { attributes: true, attributeFilter: ['lang'] });

  /* ───────── 1) شريط التقدم + scrollspy + dock visibility ───────── */
  let bar = null; const scrollHooks = [];
  if (CFG.progress) { bar = mk('div', 'pg-bar'); bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar); }
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    if (bar) { const h = root.scrollHeight - innerHeight; bar.style.setProperty('--p', h > 0 ? Math.min(1, scrollY / h).toFixed(4) : 0); }
    scrollHooks.forEach(f => f());
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } });

  if ('IntersectionObserver' in window) {                      // النافبار: السكسيون الحالي
    const links = $$('.nav__links a[href^="#"]'), map = {};
    links.forEach(a => { map[a.getAttribute('href').slice(1)] = a; });
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.classList.remove('is-active')); const a = map[e.target.id]; if (a) a.classList.add('is-active');
    }), { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(id => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ───────── 2) الهيرو ───────── */
  if (hero && CFG.hero) {
    whenIntroDone(() => requestAnimationFrame(() => root.classList.add('hero-in')));
    const cue = mk('a', 'scroll-cue', '<i></i><span></span>'); cue.href = '#how'; cue.setAttribute('aria-label', tr('انزل لاكتشاف المزيد', 'Faites défiler pour découvrir'));
    const setCue = () => { cue.querySelector('span').textContent = tr('اكتشف', 'DÉCOUVRIR'); cue.setAttribute('aria-label', tr('انزل لاكتشاف المزيد', 'Faites défiler pour découvrir')); };
    setCue(); onLang.push(setCue); hero.appendChild(cue);
    scrollHooks.push(() => cue.classList.toggle('is-gone', scrollY > 90));

    if (CFG.spotlight && fine && !reduce) {                    // ضو كيتبع الماوس
      const spot = mk('div', 'hero__spot'); spot.setAttribute('aria-hidden', 'true'); hero.appendChild(spot);
      let raf = 0, px = 0, py = 0;
      hero.addEventListener('pointermove', e => {
        px = e.clientX; py = e.clientY; if (raf) return;
        raf = requestAnimationFrame(() => { raf = 0; const r = hero.getBoundingClientRect(); spot.style.setProperty('--mx', (px - r.left) + 'px'); spot.style.setProperty('--my', (py - r.top) + 'px'); });
      }, { passive: true });
    }
    if (CFG.particles && !reduce) {                            // غبار ذهبي (canvas خفيف، كيوقف ملي الهيرو ما باينش)
      const cv = mk('canvas', 'hero__dust'); cv.setAttribute('aria-hidden', 'true'); hero.appendChild(cv);
      const g = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, vis = true, parts = [], last = 0;
      const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = hero.clientWidth; H = hero.clientHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
      const spawn = (init) => ({ x: Math.random() * W, y: init ? Math.random() * H : H + 10, r: .6 + Math.random() * 1.9, v: .12 + Math.random() * .38, ph: Math.random() * 6.28, a: .25 + Math.random() * .6 });
      const init = () => { size(); parts = Array.from({ length: innerWidth < 700 ? 16 : 36 }, () => spawn(true)); };
      init(); addEventListener('resize', size);
      const frame = t => {
        requestAnimationFrame(frame);
        if (!vis || document.hidden) return;
        const dt = Math.min((t - last) / 16.7, 3); last = t; g.clearRect(0, 0, W, H);
        for (const p of parts) {
          p.y -= p.v * dt; p.x += Math.sin(t / 1800 + p.ph) * .25 * dt; if (p.y < -10) Object.assign(p, spawn(false));
          g.globalAlpha = p.a * (.55 + .45 * Math.sin(t / 700 + p.ph)); g.fillStyle = '#E8C766'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.2832); g.fill();
        }
      };
      requestAnimationFrame(frame);
      if ('IntersectionObserver' in window) new IntersectionObserver(es => { vis = es[0].isIntersecting; }, { threshold: 0 }).observe(hero);
    }
  }

  /* ───────── 3) marquee (جهات + مجموعات من data.js) ───────── */
  let mq = null;
  function buildMarquee() {
    if (!CFG.marquee || !hero) return;
    const regs = Object.values(M.REGIONS || {}), cats = Object.values(M.CATEGORIES || {}), words = [];
    for (let i = 0; i < Math.max(regs.length, cats.length); i++) { if (regs[i]) words.push(regs[i]); if (cats[i]) words.push(cats[i]); }
    if (!words.length) return;
    const one = words.map(w => `<span class="marquee__item" dir="${lang() === 'fr' ? 'ltr' : 'rtl'}">${tt(w).replace(/[&<>]/g, '')}</span>`).join('');
    const half = one + one;                                    // نص كافي باش الـ loop ما يبانش فيه فراغ
    if (!mq) { mq = mk('section', 'marquee'); mq.setAttribute('aria-hidden', 'true'); hero.after(mq); }
    mq.innerHTML = `<div class="marquee__track">${half}${half}</div>`;
  }
  buildMarquee(); onLang.push(buildMarquee);

  /* ───────── 4) ميلان 3D للبطاقات + أزرار مغناطيسية ───────── */
  if (CFG.tilt && fine && !reduce) {
    const SEL = '.cat-card,.museum-card,.item,.coll,.how__step';
    let cur = null, raf = 0;
    const reset = el => { ['--rx', '--ry', '--sx'].forEach(k => el.style.removeProperty(k)); };
    document.addEventListener('pointermove', e => {
      const el = e.target.closest ? e.target.closest(SEL) : null;
      if (cur && cur !== el) reset(cur);
      cur = el; if (!el) return;
      el.classList.add('tilt');
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0; if (cur !== el) return;
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty('--ry', ((x - .5) * 9).toFixed(2) + 'deg'); el.style.setProperty('--rx', ((.5 - y) * 9).toFixed(2) + 'deg');
        el.style.setProperty('--sx', ((.5 - x) * 26).toFixed(1) + 'px');
      });
    }, { passive: true });
    document.addEventListener('pointerleave', () => { if (cur) { reset(cur); cur = null; } }, true);
  }
  if (CFG.magnet && fine && !reduce) {
    $$('.hero__cta .btn, .cta .btn--lg').forEach(b => {
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.translate = ((e.clientX - r.left - r.width / 2) * .16).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * .22).toFixed(1) + 'px'; });
      b.addEventListener('pointerleave', () => { b.style.translate = ''; });
    });
  }

  /* ───────── 5) لعبة الكنوز (teaser): كارطات كتتقلب ───────── */
  if (CFG.game) {
    const cards = $$('.gtease .gc');
    if (cards.length && !reduce && 'IntersectionObserver' in window) {
      let vis = false, tm = 0;
      const flip = () => {
        if (vis && !document.hidden) { const c = cards[(Math.random() * cards.length) | 0]; c.classList.add('up'); setTimeout(() => c.classList.remove('up'), 1700); }
        tm = setTimeout(flip, 1300 + Math.random() * 900);
      };
      new IntersectionObserver(es => { vis = es[0].isIntersecting; }, { threshold: .25 }).observe($('.gtease'));
      flip();
    }
  }

  /* ───────── 6) Dock: CTA لاصق كيتبدل ───────── */
  if (CFG.dock) {
    const ACTIONS = [
      { ico: '🏛', ar: 'ابدأ الجولة الافتراضية', fr: 'Commencer la visite', href: 'museum-3d.html' },
      { ico: '🎴', ar: 'العب لعبة الكنوز', fr: 'Jouer au jeu des trésors', href: 'game.html' },
      { ico: '✦', ar: 'أنشئ متحفك', fr: 'Créer mon musée', modal: 'create' }
    ];
    const dock = mk('aside', 'dock'); dock.setAttribute('aria-label', tr('اقتراحات', 'Suggestions'));
    dock.innerHTML = '<span class="dock__slot"></span><button class="dock__x" type="button"></button>';
    document.body.appendChild(dock);
    const slot = $('.dock__slot', dock), x = $('.dock__x', dock);
    let i = 0, hover = false, dismissed = ss.get('mathafi-dock') === '1';
    const render = () => {
      const a = ACTIONS[i], label = `<span class="dock__ico" aria-hidden="true">${a.ico}</span><span>${tr(a.ar, a.fr)}</span>`;
      slot.innerHTML = a.href ? `<a class="dock__main" href="${a.href}">${label}</a>` : `<button class="dock__main" type="button" data-modal-open="${a.modal}">${label}</button>`;
      x.textContent = '×'; x.setAttribute('aria-label', tr('إخفاء', 'Masquer')); dock.setAttribute('aria-label', tr('اقتراحات', 'Suggestions'));
    };
    render(); onLang.push(render);
    x.addEventListener('click', () => { dismissed = true; ss.set('mathafi-dock', '1'); dock.classList.remove('is-on'); });
    dock.addEventListener('mouseenter', () => { hover = true; }); dock.addEventListener('mouseleave', () => { hover = false; });
    scrollHooks.push(() => {
      const f = $('.footer'), nearFooter = f && f.getBoundingClientRect().top < innerHeight - 40;
      dock.classList.toggle('is-on', !dismissed && !introOn() && !modalOpen() && scrollY > innerHeight * .85 && !nearFooter);
    });
    setInterval(() => {                                        // كيتبدل كل 9 ثواني (ماشي ملي كيتحط عليه الماوس)
      if (hover || !dock.classList.contains('is-on')) return;
      const m = $('.dock__main', dock); if (m && !reduce) m.classList.add('swap');
      setTimeout(() => { i = (i + 1) % ACTIONS.length; render(); }, reduce ? 0 : 260);
    }, 9000);
    addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-modal-open]')) setTimeout(onScroll, 50); });
    setInterval(onScroll, 1500);                                // modal تسد/تتحل → نحدّث الظهور
  }

  /* ───────── 7) Exit hint: مرة وحدة، desktop، من بعد 25 ثانية ───────── */
  if (CFG.exitHint && fine) {
    const t0 = performance.now(); let box = null;
    const LINKS = [
      { ar: 'قطعة اليوم', fr: 'La pièce du jour', href: '#today' },
      { ar: 'الجولة الافتراضية', fr: 'La visite virtuelle', href: 'museum-3d.html' },
      { ar: 'لعبة الكنوز', fr: 'Le jeu des trésors', href: 'game.html' }
    ];
    const close = () => { if (box) { box.classList.remove('is-on'); setTimeout(() => { box && box.remove(); box = null; }, 450); } };
    const show = () => {
      box = mk('div', 'exit');
      box.setAttribute('role', 'dialog'); box.setAttribute('aria-labelledby', 'exitT');
      box.innerHTML = `<button class="exit__x" type="button" aria-label="${tr('إغلاق', 'Fermer')}">×</button><h2 id="exitT">${tr('قبل ما تمشي… ✦', 'Avant de partir… ✦')}</h2><p>${tr('شوف شنو كيتسناك فـ المتحف:', 'Voici ce qui vous attend au musée :')}</p>` +
        `<div class="exit__links">${LINKS.map(l => `<a href="${l.href}">${tr(l.ar, l.fr)}</a>`).join('')}</div>`;
      document.body.appendChild(box); requestAnimationFrame(() => box && box.classList.add('is-on'));
      $('.exit__x', box).addEventListener('click', close);
      box.addEventListener('click', e => { if (e.target.closest('a')) close(); });
    };
    document.addEventListener('mouseout', e => {
      if (e.relatedTarget || e.clientY > 6 || box || ss.get('mathafi-exit') === '1') return;
      if (introOn() || modalOpen() || performance.now() - t0 < 25000 || scrollY < innerHeight * .3) return;
      ss.set('mathafi-exit', '1'); show();
    });
    addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  }

  onScroll();
})();
