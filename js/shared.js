/* متحفي — shared.js : case «جولة مشتركة» فـ الصفحة الرئيسية.
   كيختار الزائر الشخصية والاسم، كينشئ رمز/رابط دعوة أو كينضم برمز،
   ومن بعد كيدخل للجولة 3D (museum-3d.html?room=CODE) فين كتوقع المزامنة. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const box = $('sharedTour'); if (!box) return;
  const store = {
    get(k, d) { try { const v = localStorage.getItem('mathafi.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('mathafi.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  const lang = () => (store.get('lang', 'ar') === 'fr' ? 'fr' : 'ar');
  const STR = {
    ar: { visitor: 'زائر', created: 'الجولة واجدة! ابعث الرابط لصديقك، ومن بعد ادخل وانتظره داخل المتحف.',
          copied: 'تنسخ الرابط ✦ ابعثه لصديقك', copyFail: 'ما قدرناش ننسخو تلقائيًا — انسخ الرابط بيدك',
          needCode: 'دخّل رمز الجولة أو الصق رابط الدعوة', invited: 'وصلتك دعوة لجولة مشتركة! اختر شخصيتك واسمك، ومن بعد اضغط «انضم للجولة».',
          shareTitle: 'جولة مشتركة في متحفي', shareText: 'تعالَ نزور متحفي معًا في جولة مشتركة:' },
    fr: { visitor: 'Visiteur', created: 'La visite est prête ! Envoyez le lien à votre ami, puis entrez et attendez-le dans le musée.',
          copied: 'Lien copié ✦ Envoyez-le à votre ami', copyFail: 'Copie automatique impossible — copiez le lien manuellement',
          needCode: 'Entrez le code de la visite ou collez le lien d’invitation', invited: 'Vous êtes invité(e) à une visite partagée ! Choisissez votre personnage et votre nom, puis cliquez sur « Rejoindre la visite ».',
          shareTitle: 'Visite partagée à Mathafi', shareText: 'Viens visiter Mathafi avec moi en visite partagée :' }
  };
  const t = k => STR[lang()][k];
  const nameEl = $('sharedName'), codeEl = $('sharedJoinCode'), statusEl = $('sharedStatus');
  const profile = store.get('profile', {}) || {};
  let avatar = profile.avatar === 'woman' ? 'woman' : 'man';
  if (profile.name) nameEl.value = profile.name;

  function paintAvatars() {
    box.querySelectorAll('[data-avatar]').forEach(b => {
      const on = b.dataset.avatar === avatar;
      b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function saveProfile() {
    const name = (nameEl.value || '').trim().slice(0, 24) || t('visitor');
    store.set('profile', { name, avatar });
    return name;
  }
  box.querySelectorAll('[data-avatar]').forEach(b => b.addEventListener('click', () => { avatar = b.dataset.avatar; paintAvatars(); saveProfile(); }));
  nameEl.addEventListener('change', saveProfile);
  paintAvatars();

  const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // بلا حروف كتشابه (I/L/O/0/1)
  function newCode() {
    const buf = new Uint8Array(6);
    (window.crypto && crypto.getRandomValues) ? crypto.getRandomValues(buf) : buf.forEach((_, i) => buf[i] = Math.random() * 256);
    return [...buf].map(n => ALPHABET[n % ALPHABET.length]).join('');
  }
  function parseCode(v) {
    v = (v || '').trim(); if (!v) return '';
    try { const u = new URL(v); const r = u.searchParams.get('room'); if (r) return r.toUpperCase(); } catch (e) {}
    const m = v.toUpperCase().match(/[A-Z0-9]{4,10}/); return m ? m[0] : '';
  }
  const inviteUrl = code => new URL('museum-3d.html?room=' + encodeURIComponent(code) + '&v=202612241800', location.href).href;
  let currentCode = '';

  $('sharedCreate').addEventListener('click', () => {
    saveProfile();
    currentCode = newCode();
    $('sharedCode').textContent = currentCode;
    $('sharedLink').value = inviteUrl(currentCode);
    $('sharedEnter').href = 'museum-3d.html?room=' + currentCode + '&host=1&v=202612241800';
    $('sharedInvite').hidden = false;
    statusEl.textContent = t('created');
  });
  $('sharedCopy').addEventListener('click', async () => {
    const link = $('sharedLink'); link.select();
    try { await navigator.clipboard.writeText(link.value); statusEl.textContent = t('copied'); }
    catch (e) { try { document.execCommand('copy'); statusEl.textContent = t('copied'); } catch (e2) { statusEl.textContent = t('copyFail'); } }
  });
  $('sharedShare').addEventListener('click', async () => {
    const url = $('sharedLink').value;
    if (navigator.share) { try { await navigator.share({ title: t('shareTitle'), text: t('shareText'), url }); } catch (e) {} }
    else $('sharedCopy').click();
  });
  function join() {
    const code = parseCode(codeEl.value);
    if (!code) { statusEl.textContent = t('needCode'); codeEl.focus(); return; }
    saveProfile();
    location.href = 'museum-3d.html?room=' + encodeURIComponent(code) + '&v=202612241800';
  }
  $('sharedJoin').addEventListener('click', join);
  codeEl.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); join(); } });

  /* رابط دعوة وصل للصفحة الرئيسية: ?room=CODE كيعمّر خانة الانضمام */
  const roomParam = new URLSearchParams(location.search).get('room');
  if (roomParam) {
    codeEl.value = parseCode(roomParam);
    statusEl.textContent = t('invited');
    setTimeout(() => box.scrollIntoView({ behavior: 'smooth', block: 'center' }), 350);
  }
  /* تحديث نص الحالة ملي كتبدل اللغة */
  const lt = $('langToggle');
  if (lt) lt.addEventListener('click', () => setTimeout(() => { if (roomParam && !currentCode) statusEl.textContent = t('invited'); }, 60));
})();
