/* ═══════════════════════════════════════════════════════════
   متحفي — app.js : modals، catalogue، favoris، musée perso (localStorage)،
   i18n AR/FR (كل الموقع)، thème، parallaxe، أرقام الـ hero الحقيقية.
   (IIFE modulaire — كيخدم حتى بـ double-click)
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const M = window.MATHAFI;
  const FR = (M.i18n && M.i18n.FR) || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  root.classList.add('js');

  /* ───────── Utils ───────── */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const fullImg = src => (!src || src.startsWith('data:') || src.includes('/pieces/')) ? src : src.replace(/\.(png|jpg)$/, '.webp');
  const thumb = src => (!src || src.startsWith('data:')) ? src : 'assets/thumb/' + src.split('/').pop().replace(/\.[^.]+$/, '.webp');
  const store = {
    get(k, d) { try { const v = localStorage.getItem('mathafi.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('mathafi.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };

  /* ───────── Langue (AR / FR) : T() كيترجم نص عربي، tx() كيجيب حقل ديال قطعة ───────── */
  let lang = store.get('lang', 'ar') === 'fr' ? 'fr' : 'ar';
  const T = s => (lang === 'fr' && FR[s]) || s;
  const fmt = n => Number(n).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US');
  const nPieces = n => lang === 'fr' ? `${n} pièce${n > 1 ? 's' : ''}` : `${n} قطعة`;
  const FLD = { title: 'title', story: 'story', origin: 'origin', era: 'eraLabel', region: 'region' };
  function tx(a, f) {
    if (lang === 'fr') {
      if (a.fr && a.fr[f]) return a.fr[f];
      if (f !== 'title' && f !== 'story') return T(a[FLD[f]] || '');   // قطع المستخدم: العنوان والحكاية كيبقاو كما كتبهم
    }
    return a[FLD[f]] || '';
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 2600);
  }

  /* ───────── State ───────── */
  let favs  = new Set(store.get('favs', []));
  let mine  = store.get('museum', []);     // قطع المستخدم
  let cart  = store.get('cart', []);
  let views = store.get('views', {});
  const allItems = () => M.ARTIFACTS.concat(mine.filter(i => i.forSale));
  const findItem = id => M.byId(id) || mine.find(i => i.id === id);
  const catName = k => T(M.CATEGORIES[k] || k);

  /* ───────── Thème ───────── */
  root.dataset.theme = store.get('theme', 'dark');
  $('#themeToggle').addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    store.set('theme', root.dataset.theme);
  });

  /* ═════════ الأرقام الحقيقية ديال الـ hero ═════════
     pieces  = قطع الكاتالوغ (M.ARTIFACTS) + قطع إضافية ديال متاحف المجتمع (extra) + قطع المستخدم
     museums = متاحف المجتمع + متحف المستخدم (إلا زاد قطعة وحدة على الأقل)
     regions = الجهات المختلفة فـ القطع ومتاحف المجتمع
     كلشي كيتبدل أوتوماتيكيا ملي تزيد/تحيد قطعة أو تتبدل data.js. */
  function computeStats() {
    const community = M.COMMUNITY || [], catalog = M.ARTIFACTS.concat(mine);
    const regions = new Set(catalog.map(a => a.region).concat(community.map(c => c.region)).filter(Boolean));
    return {
      pieces: catalog.length + community.reduce((s, c) => s + (c.extra || 0), 0),
      museums: community.length + (mine.length ? 1 : 0),
      regions: regions.size
    };
  }
  const statEls = $$('[data-stat]');
  const shown = {};                                    // القيمة المعروضة حاليا (باش التحديث يبدا من عندها)
  let heroVisible = false, statsDirty = false, statsPlayed = false;

  function animateStat(el, from, to, dur) {
    const k = el.dataset.stat;
    cancelAnimationFrame(el._raf);
    if (reduce || from === to) { el.textContent = fmt(to); shown[k] = to; return; }
    const t0 = performance.now();
    (function f(t) {
      const p = Math.min((t - t0) / dur, 1), v = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      el.textContent = fmt(v); shown[k] = v;
      if (p < 1) el._raf = requestAnimationFrame(f);
    })(t0);
  }
  /* mode: 'replay' = من 0 | 'update' = من القيمة الحالية للقيمة الجديدة | 'static' = بلا أنيميشن */
  function renderStats(mode) {
    const s = computeStats();
    statEls.forEach(el => {
      const k = el.dataset.stat, to = s[k];
      if (mode === 'replay') animateStat(el, 0, to, 1600);
      else if (mode === 'update') { animateStat(el, shown[k] || 0, to, 1000); el.classList.remove('is-bump'); void el.offsetWidth; el.classList.add('is-bump'); }
      else { cancelAnimationFrame(el._raf); el.textContent = fmt(to); shown[k] = to; }
    });
  }
  function refreshStats() {                            // بعد أي تبديل فـ البيانات
    if (current) { statsDirty = true; return; }        // الموقع مغطّى بـ modal: نستناو يتسد
    statsDirty = false; renderStats(heroVisible ? 'update' : 'static');
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => {
      heroVisible = e.isIntersecting;
      if (heroVisible && !statsPlayed) { statsPlayed = true; renderStats('replay'); }  // مرة وحدة، ماشي مع كل سكرول
    }), { threshold: .4 }).observe($('.hero__stats'));
  } else heroVisible = true;
  renderStats('static');   // hero observer replays the count-up once when visible
  addEventListener('storage', e => {                   // تبديل من tab/صفحة أخرى
    if (e.key === 'mathafi.museum') { mine = store.get('museum', []); afterMineChange(false); }
  });

  /* ───────── Contenu dynamique de la page (cards، tour…) ───────── */
  function renderHeroCard() {
    const a = M.byId('a1'); if (!a) return;
    $('#heroCardTitle').textContent = tx(a, 'title');
    $('#heroCardMeta').textContent = `${tx(a, 'era')} · ${tx(a, 'region')}`;
  }
  function renderTour() {
    const n = M.SECTIONS.length, names = M.SECTIONS.slice(0, 4).map(s => lang === 'fr' ? (s.fr || s.name).toLowerCase() : s.name);
    $('#tourSections').textContent = lang === 'fr'
      ? `${n} sections : ${names.join(', ')}…`
      : `${n} ${n >= 3 && n <= 10 ? 'أقسام' : 'قسم'}: ${names.join('، ')}…`;
  }
  function topRegion(list) {
    const c = {}; list.forEach(i => (c[i.region] = (c[i.region] || 0) + 1));
    return Object.keys(c).sort((a, b) => c[b] - c[a])[0] || '';
  }
  function renderCommunity() {
    const card = (cover, avatar, name, count, region, attrs, cls) =>
      `<article class="museum-card${cls || ''}"${attrs || ''}>
        <img class="museum-card__cover" src="${esc(thumb(cover))}" alt="" loading="lazy" decoding="async">
        <img class="avatar" src="${esc(avatar)}" alt="" width="64" height="64" loading="lazy">
        <div class="museum-card__body"><h3>${esc(name)}</h3><p class="muted">${nPieces(count)}${region ? ' · ' + esc(T(region)) : ''}</p></div>
      </article>`;
    const out = [];
    if (mine.length) out.push(card(mine[0].img, mine[0].img, T('متحفي الخاص'), mine.length, topRegion(mine), ' data-modal-open="dashboard" tabindex="0" role="button"', ' is-mine'));   // متحفك كيبان أول واحد
    (M.COMMUNITY || []).forEach(c => {
      const items = M.museumItems(c.id), cover = c.cover || (items[0] && items[0].img) || 'assets/room-1.jpg';
      out.push(card(cover, c.avatar || cover, lang === 'fr' ? (c.fr || c.name) : c.name, M.museumCount(c), c.region,
        items.length ? ` data-museum="${esc(c.id)}" tabindex="0" role="button"` : '', items.length ? ' is-link' : ''));   // كيتفتح الكاتالوغ ديالو إلا عندو قطع
    });
    $('#communityGrid').innerHTML = out.join('');
  }
  function afterMineChange(persist = true) {
    if (persist) store.set('museum', mine);
    renderCommunity(); renderToday(); renderMarket(); refreshStats();
    if (current === 'dashboard') renderTab(activeTab);
    if (current === 'catalog') renderCatalog();
  }

  /* ───────── i18n : تبديل اللغة فـ كل الموقع ───────── */
  function setLang(l) {
    lang = l; root.lang = l; root.dir = l === 'ar' ? 'rtl' : 'ltr';
    M.i18n && M.i18n.apply(l);                         // النصوص الثابتة (HTML)
    const b = $('#langToggle'); b.dataset.lang = l; b.textContent = l === 'ar' ? 'AR | FR' : 'FR | AR';
    store.set('lang', l);
    renderHeroCard(); renderTour(); renderCommunity(); renderToday(); renderMarket(); renderMapInfo(); syncFavUI();
    renderStats('static');                             // نفس الأرقام بتنسيق اللغة
    if (current === 'catalog') renderCatalog();
    if (current === 'detail' && detailId) renderDetail(detailId);
    if (current === 'dashboard') renderTab(activeTab);
  }
  $('#langToggle').addEventListener('click', () => setLang(lang === 'ar' ? 'fr' : 'ar'));

  /* ───────── Navbar / burger ───────── */
  const nav = $('#navbar'), burger = $('#burger'), links = $('#navLinks');
  const progress = $('#scrollProgress'), toTop = $('#toTop');
  const onScroll = () => {
    nav.classList.toggle('is-scrolled', scrollY > 40);
    const max = document.documentElement.scrollHeight - innerHeight;
    if (progress) progress.style.width = (max > 0 ? Math.min(100, scrollY / max * 100) : 0) + '%';
    if (toTop) toTop.hidden = scrollY < 700;
  };
  onScroll();
  if (toTop) toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
  burger.addEventListener('click', () => {
    const o = links.classList.toggle('is-open'); burger.setAttribute('aria-expanded', o);
  });
  links.addEventListener('click', e => { if (e.target.closest('a')) { links.classList.remove('is-open'); burger.setAttribute('aria-expanded', false); } });

  /* ───────── Parallaxe (Hero) ───────── */
  const px = $$('[data-parallax]');
  let ticking = false;
  function parallax() {
    ticking = false; onScroll();
    if (reduce || scrollY > innerHeight * 1.3) return;
    px.forEach(n => { n.style.transform = `translate3d(0,${(scrollY * parseFloat(n.dataset.parallax)).toFixed(1)}px,0)`; });
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(parallax); } }, { passive: true });

  /* ───────── Favoris ───────── */
  function syncFavUI() {
    const c = $('#favCount'); c.textContent = favs.size; c.hidden = !favs.size;
    $$('[data-fav]').forEach(b => {
      const on = favs.has(b.dataset.fav); b.setAttribute('aria-pressed', on);
      if (b.classList.contains('heart')) b.textContent = on ? '♥' : '♡';
      else b.textContent = T(on ? '♥ فـ المفضلة' : '♡ أضف للمفضلة');
    });
  }
  function toggleFav(id) {
    favs.has(id) ? favs.delete(id) : favs.add(id);
    store.set('favs', [...favs]); syncFavUI();
    toast(T(favs.has(id) ? 'تزادت للمفضلة ♥' : 'تحيدات من المفضلة'));
    if (current === 'dashboard') renderTab(activeTab);
  }

  /* ───────── Modal manager ───────── */
  const overlay = $('#modalOverlay');
  let current = null, lastFocus = null, detailId = null;
  function openModal(name) {
    if (current) $('#modal-' + current).hidden = true; else lastFocus = document.activeElement;
    const sh = $('#modal-' + name); overlay.hidden = false; sh.hidden = false; current = name;
    document.body.classList.add('is-locked');
    ($('[data-modal-close]', sh) || sh).focus();
  }
  function closeModal() {
    if (!current) return;
    $('#modal-' + current).hidden = true; overlay.hidden = true; current = null;
    document.body.classList.remove('is-locked');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    if (statsDirty) refreshStats();                    // الأرقام اللي تبدلات وانت فـ modal كتتحدّث دابا
  }
  overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
  document.addEventListener('keydown', e => {
    if (!current) return;
    if (e.key === 'Escape') return closeModal();
    if (e.key === 'Tab') {                          // focus trap
      const f = $$('button:not([hidden]),a[href],input,select,textarea,[tabindex="0"]', $('#modal-' + current)).filter(n => !n.disabled && n.offsetParent);
      if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });

  /* ───────── Catalogue ───────── */
  const filtersForm = $('#catalogFilters');
  let query = '', museumFilter = '';
  const searchText = a => [a.title, a.story, a.region, a.fr ? Object.values(a.fr).join(' ') : ''].join(' ').toLowerCase();
  function catalogCard(a) {
    const t = tx(a, 'title');
    return `<article class="cat-card" data-open="${esc(a.id)}" tabindex="0" role="button" aria-label="${esc(t)}">
      <div class="cat-card__media"><img class="cat-card__img" src="${esc(thumb(a.img))}" alt="${esc(t)}" loading="lazy" decoding="async">
        <button class="heart" type="button" data-fav="${esc(a.id)}" aria-pressed="false" aria-label="${T('أضف للمفضلة')}">♡</button>
        ${a.forSale ? `<span class="cat-badge cat-badge--sale">${T('للبيع')}</span>` : ''}
        ${a.ai ? `<span class="cat-badge cat-badge--ai">${T('تركيب رقمي')}</span>` : ''}
      </div>
      <div class="cat-card__body"><h3>${esc(t)}</h3>
        <p class="cat-meta"><span>⏳ ${esc(tx(a, 'era'))}</span><span>📍 ${esc(tx(a, 'region'))}</span></p>
        ${a.forSale ? `<p class="price">${fmt(a.price)} MAD</p>` : `<p class="muted">${esc(catName(a.category))}</p>`}
      </div></article>`;
  }
  function renderCatalog() {
    const f = new FormData(filtersForm), cat = f.get('category'), reg = f.get('region'), era = f.get('era'), sale = f.get('forSale'), q = query.toLowerCase();
    const sort = f.get('sort');
    const list = allItems().filter(a =>
      (!cat || a.category === cat) && (!reg || a.region === reg) && (!era || String(a.era) === era) &&
      (!sale || a.forSale) && (!museumFilter || a.museum === museumFilter) && (!q || searchText(a).includes(q)));
    const mu = museumFilter && (M.COMMUNITY || []).find(c => c.id === museumFilter);
    $('#catalogCount').innerHTML = nPieces(list.length) + (mu ? ` · 🏛 ${esc(lang === 'fr' ? (mu.fr || mu.name) : mu.name)} <button class="link" type="button" data-clear-museum>✕</button>` : '') + (q ? ` · ${T('بحث:')} <b>${esc(query)}</b> <button class="link" type="button" data-clear-q>✕</button>` : '');
    if (sort === 'new') list.sort((x, y) => stamp(y) - stamp(x));
    else if (sort === 'price-asc') list.sort((x, y) => (x.price || 1e12) - (y.price || 1e12));
    else if (sort === 'price-desc') list.sort((x, y) => (y.price || 0) - (x.price || 0));
    else if (sort === 'title') list.sort((x, y) => tx(x, 'title').localeCompare(tx(y, 'title'), lang));
    $$('#catChips .cat-chip').forEach(c => c.classList.toggle('is-active', (c.dataset.cat || '') === (cat || '')));
    $('#catalogGrid').innerHTML = list.length ? list.map(catalogCard).join('') : `<p class="empty" style="grid-column:1/-1">${T('ما لقينا حتى قطعة بهاد الفلاتر.')}</p>`;
  }
  filtersForm.addEventListener('change', renderCatalog);
  function renderCatChips() {
    const el = $('#catChips'); if (!el) return;
    el.innerHTML = `<button class="cat-chip" type="button" data-cat="">${T('الكل')}</button>` +
      M.SECTIONS.map(s => `<button class="cat-chip" type="button" data-cat="${esc(s.key)}">${esc(lang === 'fr' ? (s.fr || s.name) : s.name)}</button>`).join('');
  }
  $('#catChips').addEventListener('click', e => {
    const c = e.target.closest('.cat-chip'); if (!c) return;
    filtersForm.elements.category.value = c.dataset.cat; renderCatalog();
  });
  filtersForm.addEventListener('reset', () => { query = ''; museumFilter = ''; setTimeout(renderCatalog); });
  function openCatalog(opts = {}) {
    filtersForm.reset(); query = opts.q || ''; museumFilter = opts.museum || '';
    ['category', 'region'].forEach(k => { if (opts[k]) filtersForm.elements[k].value = opts[k]; });
    if (opts.forSale) filtersForm.elements.forSale.checked = true;
    renderCatChips(); renderCatalog(); openModal('catalog');
  }

  /* ───────── Détail d'une pièce ───────── */
  function renderDetail(id) {
    const a = findItem(id); if (!a) return;
    const origin = tx(a, 'origin');
    $('#detailBody').innerHTML = `
      <div class="detail__img" style="background-image:url('${esc(fullImg(a.img))}')"></div>
      <div class="detail__body">
        <h2 id="detailTitle">${esc(tx(a, 'title'))}</h2>
        <div class="tags"><span class="tag">⏳ ${esc(tx(a, 'era'))}</span><span class="tag">📍 ${esc(tx(a, 'region'))}</span><span class="tag">${esc(catName(a.category))}</span>${a.ai ? `<span class="tag tag--ai">${T('تركيب رقمي')}</span>` : ''}</div>
        <p>${esc(tx(a, 'story'))}</p>
        ${origin ? `<p class="muted">${T('الأصل:')} ${esc(origin)}</p>` : ''}
        ${a.forSale ? `<p class="price detail__price">${fmt(a.price)} MAD</p><p class="muted">${T('البائع:')} ${esc(a.seller || T('عضو متحفي'))}</p>` : ''}
        <div class="row" style="margin-top:1.2rem">
          ${a.forSale ? `<button class="btn btn--gold btn--sm" type="button" data-act="cart" data-id="${esc(a.id)}">${T('🛒 أضف للسلة')}</button>
                         <button class="btn btn--outline btn--sm" type="button" data-act="contact" data-id="${esc(a.id)}">${T('💬 تواصل مع البائع')}</button>` : ''}
          <button class="btn btn--ghost btn--sm" type="button" data-fav="${esc(a.id)}" aria-pressed="false">♡</button>
          ${M.byId(id) ? `<a class="btn btn--ghost btn--sm" href="museum-3d.html?piece=${esc(a.id)}&v=202612241610">${T('🏛 شوفها فـ 3D')}</a>` : ''}
        </div>
      </div>`;
    syncFavUI();
  }
  function openDetail(id) {
    if (!findItem(id)) return;
    views[id] = (views[id] || 0) + 1; store.set('views', views);
    detailId = id; renderDetail(id); openModal('detail');
  }

  /* ───────── Créer mon musée ───────── */
  const createForm = $('#createForm'), preview = $('#createPreview'), cErr = $('#createError');
  let photoData = '';
  const showErr = k => { cErr.textContent = T(k); cErr.hidden = false; };
  function compress(file) {                         // صغّر الصورة باش localStorage ما يتعمرش
    return new Promise((ok, ko) => {
      const fr = new FileReader();
      fr.onerror = ko;
      fr.onload = () => {
        const img = new Image();
        img.onerror = ko;
        img.onload = () => {
          const s = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          ok(c.toDataURL('image/jpeg', .8));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  createForm.elements.photo.addEventListener('change', async e => {
    const f = e.target.files[0]; photoData = ''; preview.hidden = true; preview.removeAttribute('src'); cErr.hidden = true;
    if (!f) return;
    if (!f.type.startsWith('image/') || f.size > 12e6) return showErr('اختار صورة (أقل من 12MB).');
    try { photoData = await compress(f); preview.src = photoData; preview.alt = T('معاينة الصورة'); preview.hidden = false; }
    catch (err) { showErr('ما قدرناش نقراو هاد الصورة.'); }
  });
  createForm.addEventListener('submit', e => {
    e.preventDefault(); cErr.hidden = true;
    const f = createForm.elements, title = f.title.value.trim(), story = f.story.value.trim();
    if (!photoData || !title || !f.region.value || !f.category.value || story.length < 10) return showErr('عمّر كل الخانات (الحكاية 10 حروف على الأقل) وزيد صورة.');
    const item = { id: 'u' + Date.now(), category: f.category.value, title, region: f.region.value, era: 20, eraLabel: 'غير محددة',
      origin: 'متحف المستخدم', img: photoData, story, forSale: false, created: Date.now() };
    mine.unshift(item);
    if (!store.set('museum', mine)) { mine.shift(); return showErr('الذاكرة ممتلئة. حيّد شي قطعة قديمة.'); }
    createForm.reset(); preview.hidden = true; preview.removeAttribute('src'); photoData = '';
    toast(T('تزادت القطعة لمتحفك ✦')); openDashboard('museum');
    afterMineChange(false);                          // الأرقام + بطاقة متحفك كتتحدّث
  });

  /* ───────── Dashboard ───────── */
  let activeTab = 'museum';
  const emptyBox = (t, btn) => `<p class="empty">${t}${btn ? `<br><br>${btn}` : ''}</p>`;
  const addBtn = () => `<button class="btn btn--gold btn--sm" type="button" data-modal-open="create">${T('+ أضف قطعة')}</button>`;
  function myCard(a) {
    return `<article class="cat-card"><div class="cat-card__media"><img class="cat-card__img" src="${esc(thumb(a.img))}" alt="${esc(tx(a, 'title'))}" loading="lazy" decoding="async" data-open="${esc(a.id)}"></div>
      <div class="cat-card__body"><h3>${esc(tx(a, 'title'))}</h3><p class="muted">${esc(tx(a, 'region'))} · ${esc(catName(a.category))}</p>
      ${a.forSale ? `<p class="price">${fmt(a.price)} MAD</p>` : ''}
      <div class="mini-actions">
        ${a.forSale ? `<button class="btn btn--ghost btn--sm" type="button" data-act="unlist" data-id="${esc(a.id)}">${T('إلغاء العرض')}</button>`
          : `<input type="number" min="1" placeholder="MAD" aria-label="${T('السعر')}" data-price="${esc(a.id)}"><button class="btn btn--outline btn--sm" type="button" data-act="list" data-id="${esc(a.id)}">${T('للبيع')}</button>`}
        <button class="btn btn--ghost btn--sm" type="button" data-act="del" data-id="${esc(a.id)}">${T('حذف')}</button>
      </div></div></article>`;
  }
  function renderTab(t) {
    activeTab = t;
    $$('.tab').forEach(b => { const on = b.dataset.tab === t; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on); });
    $$('.tabpanel').forEach(p => (p.hidden = p.id !== 'tab-' + t));
    const el = $('#tab-' + t);
    if (t === 'museum') el.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:1rem"><p class="muted">${lang === 'fr' ? `${nPieces(mine.length)} dans votre musée` : `${mine.length} قطعة فـ متحفك`}</p>${addBtn()}</div>` +
      (mine.length ? `<div class="grid grid--4">${mine.map(myCard).join('')}</div>` : emptyBox(T('متحفك خاوي حتى دابا. زيد أول قطعة وكتب حكايتها.'), addBtn()));
    if (t === 'listings') { const l = mine.filter(i => i.forSale); el.innerHTML = l.length ? `<div class="grid grid--4">${l.map(myCard).join('')}</div>` : emptyBox(T('ما عندك حتى عرض. من تاب «متحفي» حدد سعر لقطعة وكليكي «للبيع».')); }
    if (t === 'favs') { const l = [...favs].map(findItem).filter(Boolean); el.innerHTML = l.length ? `<div class="grid grid--4">${l.map(catalogCard).join('')}</div>` : emptyBox(T('ما زال ما زدتي حتى قطعة للمفضلة (♡).')); }
    if (t === 'stats') {
      const byCat = {}; mine.forEach(i => (byCat[i.category] = (byCat[i.category] || 0) + 1));
      const totalViews = Object.values(views).reduce((a, b) => a + b, 0), max = Math.max(1, ...Object.values(byCat));
      el.innerHTML = `<div class="stat-grid"><div class="stat"><b>${mine.length}</b>${T('قطعة')}</div><div class="stat"><b>${mine.filter(i => i.forSale).length}</b>${T('عروض')}</div><div class="stat"><b>${favs.size}</b>${T('مفضلة')}</div><div class="stat"><b>${totalViews}</b>${T('مشاهدات')}</div></div>` +
        (Object.keys(byCat).length ? Object.entries(byCat).map(([k, n]) => `<div class="bar"><span>${esc(catName(k))}</span><i style="width:${n / max * 100}%"></i><b>${n}</b></div>`).join('') : `<p class="empty">${T('الإحصائيات غادي تبان ملي تزيد قطع.')}</p>`) +
        `<p class="muted" style="margin-top:1rem">${lang === 'fr' ? `🛒 Dans le panier : ${nPieces(cart.length)}` : `🛒 فـ السلة: ${cart.length} قطعة`}</p>`;
    }
  }
  function openDashboard(tab) { renderTab(tab || 'museum'); openModal('dashboard'); }
  $('.tabs').addEventListener('click', e => { const b = e.target.closest('.tab'); if (b) renderTab(b.dataset.tab); });

  /* ───────── قطعة اليوم + سوق التحف (من البيانات، ماشي static) ─────────
     قطعة اليوم كتتحدد مرة وحدة فـ النهار وكتبقى ثابتة (حتى إلا تزادو قطع بزاف).
     كل قطعة كتاخد دورها: القطع الجداد (added / created) كتتقدم، والباقي بترتيب data.js،
     ومللي كلشي يدوز كتبدا الدورة من جديد. القطعة كتتحفظ فـ المتصفح ('potd'). */
  const dayKey = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  let lastDay = dayKey();
  const stamp = a => a.created || (a.added ? Date.parse(a.added) : 0) || 0;
  function pieceOfDay() {
    const key = dayKey(), saved = store.get('potd', null) || {};
    const pool = M.ARTIFACTS.concat(mine).filter(a => a.img && a.story);
    if (!pool.length) return null;
    if (saved.day === key) { const keep = pool.find(a => a.id === saved.id); if (keep) return keep; }
    let seen = saved.seen || [], cand = pool.filter(a => !seen.includes(a.id));
    if (!cand.length) { seen = []; cand = pool.slice(); }          // الدورة كملات: نبداو من جديد
    cand.sort((a, b) => stamp(b) - stamp(a));                       // الأحدث أول (الترتيب مستقر)
    store.set('potd', { day: key, id: cand[0].id, seen: seen.concat(cand[0].id) });
    return cand[0];
  }
  /* القطع الجداد ديال اليوم (added / created = اليوم): إلا كانو 2+ كتتبدل قطعة اليوم بينهم كل 30–60 ثانية */
  const sameDay = ms => ms && new Date(ms).toDateString() === new Date().toDateString();
  const pad = n => String(n).padStart(2, '0');
  const isoToday = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const newToday = () => M.ARTIFACTS.concat(mine).filter(a => a.img && a.story && (a.isToday === true || a.date === isoToday() || sameDay(stamp(a))));
  let todayIdx = 0, todayTimer = 0;
  function scheduleToday() {
    clearInterval(todayTimer);
    let el = $('#todayNext');
    if (!el) { el = document.createElement('div'); el.id = 'todayNext'; el.className = 'today-next'; el.dataset.dyn = ''; el.innerHTML = '<span></span><i><b></b></i>'; $('#todayStory').before(el); }
    el.hidden = newToday().length < 2; if (el.hidden) return;
    const total = Math.min(60, Math.max(30, Number(M.TODAY_SECONDS) || 45)); let left = total;
    const paint = () => {
      el.firstChild.textContent = lang === 'fr' ? `Pièce suivante dans ${left} s` : `القطعة التالية بعد ${left} ث`;
      el.querySelector('b').style.width = (1 - left / total) * 100 + '%';
    };
    paint();
    todayTimer = setInterval(() => {
      if (document.hidden) return;
      if (--left > 0) return paint();
      clearInterval(todayTimer);
      const box = document.querySelector('#today .split'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (box && !calm) { box.style.transition = 'opacity .45s'; box.style.opacity = 0; }
      setTimeout(() => { todayIdx++; renderToday(); if (box) box.style.opacity = 1; }, box && !calm ? 450 : 0);
    }, 1000);
  }
  function renderToday() {
    const fresh = newToday();
    const a = fresh.length ? fresh[todayIdx % fresh.length] : pieceOfDay(); if (!a) return;
    scheduleToday();
    const img = $('#todayImg'); img.src = fullImg(a.img); img.alt = tx(a, 'title');
    $('#todayName').textContent = tx(a, 'title');
    $('#todayStory').textContent = tx(a, 'story');
    const pick = k => (lang === 'fr' && a.fr && a.fr[k]) || a[k];
    const rows = [['الأصل', tx(a, 'region')], ['الحقبة', tx(a, 'era')], pick('material') ? ['المادة', pick('material')] : ['الفئة', catName(a.category)]];
    if (pick('condition')) rows.push(['الحالة', pick('condition')]);
    $('#todaySpec').innerHTML = rows.map(([k, v]) => `<div><dt>${T(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    $('#todayOpen').dataset.open = a.id; $('#todayFav').dataset.fav = a.id; syncFavUI();
  }
  function marketCard(a) {
    const t = tx(a, 'title');
    return `<article class="item" data-open="${esc(a.id)}" tabindex="0" role="button" aria-label="${esc(t)}, ${fmt(a.price)} MAD">
      <div class="item__img"><img src="${esc(thumb(a.img))}" alt="${esc(t)}" loading="lazy" decoding="async">
        <button class="heart" type="button" data-fav="${esc(a.id)}" aria-pressed="false" aria-label="${T('أضف للمفضلة')}">♡</button>
      </div><h3>${esc(t)}</h3><p class="price"><span>${fmt(a.price)}</span> MAD</p></article>`;
  }
  function renderMarket() {
    $('#marketGrid').innerHTML = allItems().filter(a => a.forSale).sort((a, b) => stamp(b) - stamp(a)).slice(0, 3).map(marketCard).join('');
    syncFavUI();
  }

  /* ───────── Carte du Maroc ───────── */
  let pickedRegion = '';
  function renderMapInfo() {
    const el = $('#mapInfo');
    if (!pickedRegion) { el.textContent = T('اختر جهة من الخريطة'); return; }
    const n = allItems().filter(a => a.region === pickedRegion).length;
    el.innerHTML = `${esc(T(pickedRegion))} — ${nPieces(n)} <button class="link" type="button" data-browse-region>${T('تصفّح ←')}</button>`;
  }
  function pickRegion(pin) {
    $$('.pin').forEach(p => p.classList.toggle('is-active', p === pin));
    pickedRegion = M.REGIONS[pin.dataset.region]; renderMapInfo();
  }

  /* ───────── Router d'événements (delegation) ───────── */
  document.addEventListener('click', e => {
    const t = e.target;
    let el;
    if (t.closest('[data-soon]')) { e.preventDefault(); return toast(T('قريبًا ✦')); }
    if ((el = t.closest('[data-fav]'))) { e.preventDefault(); e.stopPropagation(); return toggleFav(el.dataset.fav); }
    if ((el = t.closest('[data-act]'))) return act(el);
    if (t.closest('[data-modal-close]')) return closeModal();
    if (t.closest('[data-clear-q]')) { query = ''; return renderCatalog(); }
    if (t.closest('[data-browse-region]')) return openCatalog({ region: pickedRegion });
    if ((el = t.closest('.pin'))) return pickRegion(el);
    if (t.closest('[data-clear-museum]')) { museumFilter = ''; return renderCatalog(); }
    if ((el = t.closest('[data-museum]'))) return openCatalog({ museum: el.dataset.museum });
    if ((el = t.closest('[data-category]'))) return openCatalog({ category: el.dataset.category });
    if ((el = t.closest('[data-modal-open]'))) {
      e.preventDefault(); links.classList.remove('is-open');
      const n = el.dataset.modalOpen;
      if (n === 'catalog') return openCatalog({ forSale: !!el.dataset.filterMarket });
      if (n === 'dashboard') return openDashboard(activeTab);
      return openModal(n);
    }
    if ((el = t.closest('[data-open]'))) return openDetail(el.dataset.open);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('[data-open][tabindex]')) openDetail(e.target.dataset.open);
    if (e.key === 'Enter' && e.target.matches('.museum-card[data-modal-open]')) openDashboard(activeTab);
    if (e.key === 'Enter' && e.target.matches('.museum-card[data-museum]')) openCatalog({ museum: e.target.dataset.museum });
  });

  function act(el) {
    const id = el.dataset.id, a = el.dataset.act;
    if (a === 'cart') { const had = cart.includes(id); if (!had) { cart.push(id); store.set('cart', cart); } toast(T(had ? 'هي أصلاً فـ السلة 🛒' : 'تزادت للسلة 🛒')); }
    if (a === 'contact') {
      const it = findItem(id), who = it.seller || T('البائع');
      toast(lang === 'fr' ? `${who} a reçu votre demande et vous contactera bientôt` : `توصل ${who} بطلبك، غادي يتواصل معاك قريبًا`);
    }
    if (a === 'list') {
      const v = +$(`[data-price="${CSS.escape(id)}"]`).value;
      if (!(v > 0)) return toast(T('دخّل سعر صحيح'));
      const it = mine.find(i => i.id === id); it.forSale = true; it.price = Math.round(v); it.seller = 'أنا';
      store.set('museum', mine); renderMarket(); renderTab(activeTab); toast(T('القطعة دابا معروضة للبيع'));
    }
    if (a === 'unlist') { const it = mine.find(i => i.id === id); it.forSale = false; store.set('museum', mine); renderMarket(); renderTab(activeTab); }
    if (a === 'del') {
      if (el.dataset.sure !== '1') { el.dataset.sure = '1'; el.textContent = T('تأكيد الحذف؟'); return; }
      mine = mine.filter(i => i.id !== id); favs.delete(id); store.set('favs', [...favs]); syncFavUI(); afterMineChange();
    }
  }

  /* ───────── Recherche navbar → catalogue ───────── */
  $('#searchForm').addEventListener('submit', e => {
    e.preventDefault(); const q = $('#searchInput').value.trim();
    if (q) openCatalog({ q });
  });

  /* ───────── Newsletter (démo) ───────── */
  $('#newsForm').addEventListener('submit', e => { e.preventDefault(); e.target.reset(); toast(T('شكرًا! تسجلتي فـ النشرة ✦')); });

  /* ───────── Reveal (بعد ما كتتبنى البطاقات الديناميكية) ───────── */
  renderHeroCard(); renderTour(); renderCommunity(); renderToday(); renderMarket(); renderMapInfo();
  setInterval(() => { const k = dayKey(); if (k !== lastDay) { lastDay = k; renderToday(); } }, 60000);   // الجديد كيبان مع نهار جديد حتى والتاب مفتوحة
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in'); io.unobserve(e.target);
  }), { threshold: .15 }) : null;
  $$('.section__head, .split > *, .grid > *, .cta__inner').forEach((n, i) => {
    n.classList.add('reveal'); n.style.transitionDelay = (i % 5) * 70 + 'ms';
    io ? io.observe(n) : n.classList.add('is-in');
  });

  /* ───────── Init + deep-link (?piece=ID من الجولة 3D) ───────── */
  if (lang === 'fr') setLang('fr'); else renderStats('static');
  syncFavUI();
  const pid = new URLSearchParams(location.search).get('piece');
  if (pid && findItem(pid)) setTimeout(() => openDetail(pid), 400);
  if (new URLSearchParams(location.search).get('create')) setTimeout(() => openModal('create'), 400);   // من قاعة "متحفي" فـ 3D
})();
