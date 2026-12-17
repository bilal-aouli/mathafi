/* Intro: كيبان مرة وحدة فـ الجلسة (sessionStorage). زيد ?intro فـ الرابط باش تعاود تشوفو */
function mathafiIntro() {
  'use strict';
  const root = document.documentElement;
  const el = document.getElementById('intro');
  if (!el || !root.classList.contains('has-intro')) return;

  const slides = el.querySelectorAll('.intro__slide');
  const page = document.querySelectorAll('header, main, footer');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timers = [];
  let left = false;

  page.forEach(n => { n.inert = true; });          // الصفحة خلف الـ intro ما تتفوكوساش

  /* حمّل الصور قبل ما نبداو باش ما يبانش فراغ */
  const urls = [...slides].map(s => s.dataset.src);
  let loaded = 0, started = false;
  const start = () => {
    if (started) return; started = true;
    slides[0].classList.add('is-on');
    el.classList.add('intro--run');
    el.querySelector('.intro__enter').focus({ preventScroll: true });
    timers.push(setTimeout(() => {                  // crossfade: القاعة ← الممر
      slides[0].classList.remove('is-on'); slides[1].classList.add('is-on');
    }, reduce ? 3000 : 5500));
    timers.push(setTimeout(leave, reduce ? 8000 : 11500));   // دخول أوتوماتيكي
  };
  urls.forEach((u, i) => {
    slides[i].style.backgroundImage = `url('${u}')`;
    const img = new Image();
    img.onload = img.onerror = () => { if (++loaded === urls.length) start(); };
    img.src = u;
  });
  timers.push(setTimeout(start, 2500));             // احتياط إلا الشبكة بطيئة

  /* الخروج: زوم للداخل ثم نحيدو الـ overlay */
  function leave() {
    if (left) return; left = true;
    timers.forEach(clearTimeout);
    try { sessionStorage.setItem('mathafi-intro', '1'); } catch (e) {}
    el.classList.add('is-leaving');
    setTimeout(() => {
      el.remove();
      root.classList.remove('has-intro');
      page.forEach(n => { n.inert = false; });
      const h = document.getElementById('heroTitle');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    }, reduce ? 50 : 1500);
  }

  el.querySelector('.intro__enter').addEventListener('click', leave);
  el.querySelector('.intro__skip').addEventListener('click', leave);
  addEventListener('keydown', e => { if (e.key === 'Escape') leave(); });
}

/* تشغيل الـ intro: كيبان مرة وحدة فـ الجلسة (أو ?intro). كيتخطى إلا جيتي برابط عميق (#section / ?piece=…). */
(function () {
  const root = document.documentElement;
  const deep = (location.hash || location.search) && !/[?&]intro/.test(location.search);
  const run = () => {
    if (!deep) return mathafiIntro();
    root.classList.remove('has-intro'); const i = document.getElementById('intro'); if (i) i.remove();
  };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', run) : run();
})();
