/* ═══════════════════════════════════════════════════════════════════════
   متحفي — museum3d.js  (Three.js r128, vanilla)
   زيارة متحف حقيقية: فناء (riad) + 6 قاعات موضوعاتية + قاعة "متحفي"
   • buildCourtyard / buildRoom(type,config) / buildShelf / placeArtifact
   • setupControls / buildMinimap
   • كلشي كيتبنى من M.SECTIONS و M.ARTIFACTS (js/data.js) أوتوماتيكيا.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const M = window.MATHAFI;

  /* ───────── 0. Fallback (WebGL / CDN) ───────── */
  function hasWebGL() {
    try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); }
    catch (e) { return false; }
  }
  if (typeof THREE === 'undefined' || !hasWebGL()) {
    $('loading').remove(); $('fallback').style.display = 'flex'; return;
  }

  /* ───────── 1. Utils + i18n ───────── */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('mathafi.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('mathafi.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(pointer:coarse)').matches;
  const TOUR_V = '202612251000';   // نسخة الجولة — كتبان فـ ?debug=1 وكتستعمل فـ روابط الدعوة (cache-busting)
  const weak = (navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory && navigator.deviceMemory <= 2);   // اللمس ماشي ضعف: iPhone/POCO القويين جودة عالية

  let lang = store.get('lang', 'ar') === 'fr' ? 'fr' : 'ar';
  const I18N = {
    ar: { back: '→ رجوع', loading: 'جاري تحضير القاعات…', court: 'الفناء', my: 'متحفي', pieces: 'قطعة', story: 'اكتشف القصة', close: 'رجوع', favAdd: '♡ أضف للمفضلة', favRm: '♥ فـ المفضلة',
          era: 'الفترة', origin: 'الأصل', region: 'الجهة', hintDesk: 'WASD للمشي · اسحب للنظر · انقر على قطعة أو باب', hintTouch: 'عصا اليسار للمشي · جرّ بصبع واحد في أي بلاصة أخرى للتدوير · المس قطعة أو باب',
          lock: '🖱 قفل الفأرة', unlock: '🖱 تحرير', empty: 'متحفك خاوي. زيد قطعك من الموقع.', add: '＋ أضف قطعة', map: 'خريطة المتحف', fallback: 'جهازك ما كيدعمش 3D. هادي صورة ديال المتحف.', kicker: 'قطعة من المتحف', enter: 'ادخل المتحف', sharedBtn: '👥 جولة مشتركة', sharedTitle: 'جولة مشتركة مع أصدقائك', sharedIntro: 'اختر شخصيتك واسمك، أنشئ جولة وابعث الرابط لصديقك، أو انضم برمز.', man: 'رجل', manSub: 'سويتر أخضر غامق', woman: 'امرأة', womanSub: 'توب عنابي وشعر طويل', wave: '👋 سلّم', yourName: 'اسمك في الجولة', createShared: 'أنشئ جولة مشتركة', leaveShared: 'غادر الجولة', roomCode: 'رمز الجولة:', inviteLink: 'رابط الدعوة', copyLink: 'نسخ الرابط', share: 'مشاركة', joinCode: 'عندك رمز أو رابط؟', joinShared: 'انضم للجولة', send: 'ابعث', chatPh: 'اكتب رسالة لصديقك…', visitor: 'زائر', waiting: 'الجولة واجدة. ابعث الرابط لصديقك وانتظره هنا…', connecting: 'كنتصلو بالجولة…', connected: 'راك فـ الجولة المشتركة ✦', friendJoined: 'دخل للجولة', friendLeft: 'غادر الجولة', notFound: 'ما لقيناش هاد الجولة. تأكد من الرمز، أو خاص صاحب الجولة يكون داخل.', connFail: 'ما قدرناش نتصلو. تأكد من الإنترنت وحاول مرة أخرى.', copied: 'تنسخ الرابط ✦', needCode: 'دخّل رمز الجولة أو الصق الرابط', left: 'غادرتي الجولة المشتركة', codeTaken: 'هاد الرمز مستعمل. أنشئ جولة جديدة.', friendsHere: 'معاك دابا:', alone: 'بوحدك دابا — ابعث الرابط لصديقك', shareTitle: 'جولة مشتركة في متحفي', shareText: 'تعالَ نزور متحفي معًا في جولة مشتركة:', viewThird: '🧍 منظور الشخص الثالث', viewFirst: '👁 منظور الشخص الأول', recenter: '◎ رجّع الكاميرا', mic: 'الميكروفون', micLive: 'الميكروفون خدام', micOnMsg: '🎤 الميكروفون خدام — صحابك كيسمعوك', micOffMsg: 'الميكروفون مسكوت', micDenied: 'ما عطيتيناش إذن الميكروفون. فعّلو من إعدادات المتصفح وحاول مرة أخرى.', micNone: 'ما لقينا حتى ميكروفون فـ هاد الجهاز.', micFail: 'ما قدرناش نشغلو الميكروفون. حاول مرة أخرى.', guide: '🧭 المرشد', guideName: 'المرشد', guideListen: '🔊 اسمع الشرح', guideClose: 'إغلاق', guideIntro: 'أنا مرشدك في متحفي، غادي نمشي معاك ونشرح ليك كل قطعة تقرب ليها.' },
    fr: { back: '← Retour', loading: 'Préparation des salles…', court: 'Cour', my: 'Mon musée', pieces: 'pièces', story: 'Voir l’histoire', close: 'Retour', favAdd: '♡ Ajouter aux favoris', favRm: '♥ Dans mes favoris',
          era: 'Époque', origin: 'Origine', region: 'Région', hintDesk: 'WASD pour marcher · glisser pour regarder · cliquer sur une pièce ou une porte', hintTouch: 'Joystick à gauche pour marcher · glisser à un doigt ailleurs pour tourner · toucher une pièce ou une porte',
          lock: '🖱 Verrouiller', unlock: '🖱 Libérer', empty: 'Votre musée est vide. Ajoutez des pièces depuis le site.', add: '＋ Ajouter une pièce', map: 'Plan du musée', fallback: 'Votre appareil ne supporte pas la 3D. Voici une image du musée.', kicker: 'Pièce du musée', enter: 'Entrer dans le musée', sharedBtn: '👥 Visite partagée', sharedTitle: 'Visite partagée avec vos amis', sharedIntro: 'Choisissez votre personnage et votre nom, créez une visite et envoyez le lien à un ami, ou rejoignez avec un code.', man: 'Homme', manSub: 'Pull vert foncé', woman: 'Femme', womanSub: 'Haut bordeaux, cheveux longs', wave: '👋 Saluer', yourName: 'Votre nom dans la visite', createShared: 'Créer une visite partagée', leaveShared: 'Quitter la visite', roomCode: 'Code de la visite :', inviteLink: 'Lien d’invitation', copyLink: 'Copier le lien', share: 'Partager', joinCode: 'Vous avez un code ou un lien ?', joinShared: 'Rejoindre la visite', send: 'Envoyer', chatPh: 'Écrivez à votre ami…', visitor: 'Visiteur', waiting: 'La visite est prête. Envoyez le lien à votre ami et attendez-le ici…', connecting: 'Connexion à la visite…', connected: 'Vous êtes dans la visite partagée ✦', friendJoined: 'a rejoint la visite', friendLeft: 'a quitté la visite', notFound: 'Visite introuvable. Vérifiez le code, ou l’hôte doit être présent.', connFail: 'Connexion impossible. Vérifiez Internet et réessayez.', copied: 'Lien copié ✦', needCode: 'Entrez le code ou collez le lien', left: 'Vous avez quitté la visite partagée', codeTaken: 'Ce code est déjà utilisé. Créez une nouvelle visite.', friendsHere: 'Avec vous :', alone: 'Vous êtes seul(e) — envoyez le lien à un ami', shareTitle: 'Visite partagée à Mathafi', shareText: 'Viens visiter Mathafi avec moi en visite partagée :', viewThird: '🧍 Vue 3e personne', viewFirst: '👁 Vue 1re personne', recenter: '◎ Recentrer', mic: 'Micro', micLive: 'Micro actif', micOnMsg: '🎤 Micro actif — vos amis vous entendent', micOffMsg: 'Micro coupé', micDenied: 'Micro refusé. Autorisez-le dans les réglages du navigateur puis réessayez.', micNone: 'Aucun micro trouvé sur cet appareil.', micFail: 'Impossible d’activer le micro. Réessayez.', guide: '🧭 Guide', guideName: 'Guide', guideListen: '🔊 Écouter', guideClose: 'Fermer', guideIntro: 'Je suis votre guide à Mathafi, je vous accompagne et je vous explique chaque pièce approchée.' }
  };
  const tr = k => I18N[lang][k] || k;
  const FIELD = { title: 'title', story: 'story', origin: 'origin', era: 'eraLabel', region: 'region' };
  const tx = (a, f) => (lang === 'fr' && a.fr && a.fr[f]) || a[FIELD[f]] || '';

  /* ───────── 2. Constantes du musée ───────── */
  const EYE = 1.65, RAD = 0.38, DH = 3.0, DW = 3.0, ROT = Math.PI / 2;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wrapPi = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();   // random déterministe

  /* Palettes (design contemporain): murs blancs chauds, zellige en bandeau, lumière neutre */
  const PAL = {
    court:  { wall: '#efe9dc', zel: ['#15305c', '#f1e6cf', '#1f7a5a', '#c4622d'], floor: 28, wood: '#5b3519', light: 0xffe2b8 },
    ruby:   { wall: '#f0e4df', zel: ['#3b1210', '#f1e6cf', '#8c1d2b', '#d4af37'], floor: 14, wood: '#4a2414', light: 0xffe2b8 },
    ochre:  { wall: '#f3ead6', zel: ['#2b4a2a', '#f4ead2', '#2f8f4e', '#c9972e'], floor: 36, wood: '#5b3519', light: 0xffe2b8 },
    emerald:{ wall: '#e5ece5', zel: ['#0f3326', '#e8dfc4', '#d4af37', '#1c6b52'], floor: 24, wood: '#3f2412', light: 0xffe2b8 },
    copper: { wall: '#f1e4d8', zel: ['#4a1f0c', '#f1e0c2', '#d07a2a', '#1d4e8a'], floor: 20, wood: '#4d2a14', light: 0xffe2b8 },
    sand:   { wall: '#f1ebdd', zel: ['#15305c', '#f6efe0', '#2d6fb5', '#d4af37'], floor: 32, wood: '#6b4424', light: 0xffe2b8 },
    sepia:  { wall: '#e6e2dc', zel: ['#2a1d13', '#e9dcc3', '#8c6a3f', '#b9893a'], floor: 18, wood: '#3d2414', light: 0xffe2b8 },
    indigo: { wall: '#e4e9f1', zel: ['#0e1d3a', '#e8eef7', '#3c78c4', '#d4af37'], floor: 22, wood: '#4a2c17', light: 0xffe2b8 }
  };

  /* Plan du musée: cour 18×18 + 7 salles. door = point sur le mur partagé (les 2 salles ont la même porte). */
  const COURT = { key: 'court', shape: 'rect', x0: -9, x1: 9, z0: -9, z1: 9, h: 7.2, pal: 'court',
    doors: [{ x: -1, z: -9, to: 'jewelry' }, { x: 6, z: -9, to: 'clothes' }, { x: 9, z: 0, to: 'manuscripts' },
            { x: -4.5, z: 9, to: 'crafts' }, { x: 2.5, z: 9, to: 'historic' }, { x: -9, z: 0, to: 'photos' }],
  };
  const ROOMS = [
    { key: 'jewelry',     sec: 0, shape: 'rect', x0: -3.5, x1: 2.5, z0: -16, z1: -9,  h: 4.05, pal: 'ruby',
      doors: [{ x: -1, z: -9, to: 'court' }, { x: 2.5, z: -12.5, to: 'clothes' }] },
    { key: 'clothes',     sec: 1, shape: 'rect', x0: 2.5, x1: 8,  z0: -15.5, z1: -9,  h: 3.95, pal: 'ochre',
      doors: [{ x: 6, z: -9, to: 'court' }, { x: 2.5, z: -12.5, to: 'jewelry' }] },
    { key: 'manuscripts', sec: 2, shape: 'rect', x0: 9,   x1: 16, z0: -3.5, z1: 3.5,  h: 4.20, pal: 'emerald',
      doors: [{ x: 9, z: 0, to: 'court' }, { x: 12.5, z: 3.5, to: 'my' }] },
    { key: 'crafts',      sec: 3, shape: 'rect', x0: -8,  x1: -1, z0: 9,  z1: 16.5,   h: 4.00, pal: 'copper',
      doors: [{ x: -4.5, z: 9, to: 'court' }, { x: -1, z: 12.5, to: 'historic' }] },
    { key: 'historic',    sec: 4, shape: 'rect', x0: -1,  x1: 6,  z0: 9,  z1: 16.5,   h: 4.30, pal: 'sand',
      doors: [{ x: 2.5, z: 9, to: 'court' }, { x: -1, z: 12.5, to: 'crafts' }] },
    { key: 'photos',      sec: 5, shape: 'rect', x0: -16, x1: -9, z0: -3.5, z1: 3.5,  h: 4.00, pal: 'sepia', hang: true,
      doors: [{ x: -9, z: 0, to: 'court' }] },
    { key: 'my',          sec: null, shape: 'rect', x0: 9,  x1: 16, z0: 3.5, z1: 10.5, h: 4.00, pal: 'indigo',
      doors: [{ x: 12.5, z: 3.5, to: 'manuscripts' }] }
  ];

  /* ───────── 3. Textures procédurales (zellige / cèdre / sol / tapis) ───────── */
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const srgb = t => { t.encoding = THREE.sRGBEncoding; return t; };
  const wrapT = (t, s) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = weak ? 4 : 8; if (s !== false) srgb(t); return t; };
  function star(x, cx, cy, R, r, n) { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = Math.PI * i / n - Math.PI / 2, d = i % 2 ? r : R; x.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } x.closePath(); }

  function zelligeTex(z) {
    const [c, x] = cv(256, 256); x.fillStyle = z[0]; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const cx = i * 128 + 64, cy = j * 128 + 64;
      x.fillStyle = z[3]; [[0, 0], [128, 0], [0, 128], [128, 128]].forEach(p => { x.save(); x.translate(i * 128 + p[0], j * 128 + p[1]); x.rotate(Math.PI / 4); x.fillRect(-14, -14, 28, 28); x.restore(); });
      star(x, cx, cy, 58, 30, 8); x.fillStyle = z[1]; x.fill(); x.strokeStyle = '#D4AF37'; x.lineWidth = 2; x.stroke();
      star(x, cx, cy, 30, 15, 8); x.fillStyle = z[2]; x.fill(); x.stroke();
      x.beginPath(); x.arc(cx, cy, 7, 0, 7); x.fillStyle = '#D4AF37'; x.fill();
    }
    return wrapT(new THREE.CanvasTexture(c));
  }
  function woodTex(base) {
    const [c, x] = cv(256, 256); x.fillStyle = base; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) { x.strokeStyle = 'rgba(' + (i % 2 ? '255,200,140' : '30,15,5') + ',' + (.05 + rnd() * .08) + ')'; x.lineWidth = rnd() * 2 + .4; const p = rnd() * 256; x.beginPath(); x.moveTo(p, 0); x.bezierCurveTo(p + 8, 80, p - 8, 170, p, 256); x.stroke(); }
    x.strokeStyle = 'rgba(20,10,3,.7)'; x.lineWidth = 2; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { star(x, i * 128 + 64, j * 128 + 64, 46, 22, 8); x.stroke(); }
    return wrapT(new THREE.CanvasTexture(c));
  }
  function floorTex(h) {                                  // حجر/ترافرتين فاتح + نجمة زليج دقيقة فـ تقاطع الفصوص
    const [c, x] = cv(256, 256);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = 'hsl(' + (h + rnd() * 6) + ',' + (14 + rnd() * 6) + '%,' + (80 + rnd() * 4) + '%)'; x.fillRect(i * 128, j * 128, 128, 128); }
    for (let k = 0; k < 500; k++) { x.fillStyle = 'rgba(' + (rnd() > .5 ? '120,100,80' : '255,255,255') + ',' + (.04 + rnd() * .06) + ')'; x.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 2); }
    x.strokeStyle = 'rgba(150,135,115,.8)'; x.lineWidth = 2; x.strokeRect(0, 0, 256, 256); x.beginPath(); x.moveTo(128, 0); x.lineTo(128, 256); x.moveTo(0, 128); x.lineTo(256, 128); x.stroke();
    star(x, 128, 128, 16, 8, 8); x.fillStyle = '#b5842c'; x.fill();
    return wrapT(new THREE.CanvasTexture(c));
  }
  function noiseTex() {
    const [c, x] = cv(128, 128), d = x.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) { const v = 110 + rnd() * 90; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); return wrapT(new THREE.CanvasTexture(c), false);
  }
  function rugTex(c1, c2) {
    const [c, x] = cv(256, 384); x.fillStyle = c1; x.fillRect(0, 0, 256, 384);
    x.strokeStyle = '#D4AF37'; x.lineWidth = 8; x.strokeRect(12, 12, 232, 360); x.lineWidth = 3; x.strokeRect(28, 28, 200, 328);
    for (let k = 0; k < 3; k++) { const cy = 80 + k * 112; x.fillStyle = k % 2 ? '#1c3a66' : c2; x.beginPath(); x.moveTo(128, cy - 48); x.lineTo(188, cy); x.lineTo(128, cy + 48); x.lineTo(68, cy); x.closePath(); x.fill(); star(x, 128, cy, 22, 10, 8); x.fillStyle = '#f1e6cf'; x.fill(); }
    return srgb(new THREE.CanvasTexture(c));
  }
  function radialTex() {
    const [c, x] = cv(128, 128), g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  }
  function skyTex() {
    const [c, x] = cv(64, 256), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#22335c'); g.addColorStop(.55, '#46587e'); g.addColorStop(.86, '#96755c'); g.addColorStop(1, '#e0a35e');
    x.fillStyle = g; x.fillRect(0, 0, 64, 256); return srgb(new THREE.CanvasTexture(c));
  }
  function embroideryTex(h) {                       // قماش مطرز للأقمشة المعلقة
    const [c, x] = cv(128, 256); x.fillStyle = 'hsl(' + h + ',55%,32%)'; x.fillRect(0, 0, 128, 256);
    x.strokeStyle = '#D4AF37'; x.lineWidth = 3; x.strokeRect(8, 8, 112, 240);
    for (let k = 0; k < 4; k++) { star(x, 64, 40 + k * 58, 22, 10, 8); x.stroke(); }
    return srgb(new THREE.CanvasTexture(c));
  }
  const NOISE = noiseTex();

  /* ───────── 4. Matériaux ───────── */
  const S = THREE.MeshStandardMaterial;
  const MAT = {
    gold: new S({ color: 0xb08a3a, metalness: .92, roughness: .34, envMapIntensity: 1.2 }),          // ذهب معتّق
    silver: new S({ color: 0xd6d8de, metalness: 1, roughness: .18, envMapIntensity: 1.45 }),
    brass: new S({ color: 0x9c7a35, metalness: .92, roughness: .36, envMapIntensity: 1.25 }),
    copper: new S({ color: 0xb8643a, metalness: .95, roughness: .32 }),
    wood: new S({ map: woodTex('#b58a58'), roughness: .55, envMapIntensity: .4 }),
    white: new S({ color: 0x726a5c, roughness: .9, envMapIntensity: .3 }),
    glass: new S({ color: 0xdcebff, transparent: true, opacity: .07, roughness: .02, metalness: 0, depthWrite: false, envMapIntensity: 1.6 }),
    stone: new S({ color: 0x6f695c, roughness: .85, envMapIntensity: .3 }),
    cushion: new S({ color: 0x3a3733, roughness: .95 }),
    hit: new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }),
    shadow: new THREE.MeshBasicMaterial({ map: radialTex(), transparent: true, opacity: .72, depthWrite: false, color: 0x000000 }),
    lantern: new THREE.MeshBasicMaterial({ color: 0xffd28a })
  };
  const LED = new THREE.MeshBasicMaterial({ color: 0xffe6bf });
  /* صور حقيقية: كنحملوها مرة وحدة (cache) وكنطبقوها على المواد؛ حتى تتحمل كيبقى الـ procedural */
  /* file:// (double-click): Chrome/Edge كيمنع تحميل textures من القرص، كنستعملو نسخ data: URI */
  const SFX = window.MATHAFI_SFX || { creak() {}, thud() {}, roomTone() {} };
  const FILE_MODE = location.protocol === 'file:';
  const TEX = u => (FILE_MODE && window.MATHAFI_TEX && window.MATHAFI_TEX[u]) ? window.MATHAFI_TEX[u] : u;
  const TEXL = new THREE.TextureLoader(), FT = {};
  function useTex(mat, url, rx, ry, mirror) {
    let e = FT[url];
    if (!e) {
      e = FT[url] = { tex: null, cbs: [] };
      TEXL.load(TEX(url), t => {
        srgb(t); t.wrapS = t.wrapT = mirror ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping; t.anisotropy = weak ? 4 : 8;
        if (rx) t.repeat.set(rx, ry); e.tex = t; e.cbs.forEach(f => f(t));
      }, undefined, () => console.warn('texture missing', url));
    }
    const set = t => { mat.map = t; mat.color.set(mat.userData.tint || 0xffffff); mat.needsUpdate = true; };
    e.tex ? set(e.tex) : e.cbs.push(set);
  }
  const roomMats = {};
  function matsFor(key) {
    if (roomMats[key]) return roomMats[key];
    const p = PAL[key];
    const M = key === 'court' ? THREE.MeshLambertMaterial : S;   // الفناء: Lambert أخف (بلا lag فالهاتف)
    const floor = new M({ map: floorTex(p.floor), color: 0x6b6357, roughness: .34, envMapIntensity: .5, side: THREE.DoubleSide });
    floor.userData.tint = 0x6b6357;
    const zwall = new M({ map: zelligeTex(p.zel), roughness: .42, envMapIntensity: .4 });
    useTex(floor, 'assets/tex/floor-marble.jpg', .4, .4, false);          // رخام بيج فاتح (4×4 فصوص = 2.5م)
    useTex(zwall, 'assets/tex/wall-zellige.jpg', null, null, true);       // زليج أزرق وبيج (mirrored باش ما يبانوش الخطوط)
    return (roomMats[key] = {
      zwall, floorM: floor,
      plaster: new M({ color: new THREE.Color(p.wall).multiplyScalar(.40), roughness: .92, bumpMap: NOISE, bumpScale: .5, envMapIntensity: .35 }),
      dado: new S({ map: zelligeTex(p.zel), roughness: .32 }),
      frieze: new M({ color: p.wall, roughness: .92 }),
      floor,
      ceil: new M({ color: 0x5f594e, roughness: .95, side: THREE.DoubleSide, envMapIntensity: .25 }),
      rug: new M({ map: rugTex(p.zel[0] === '#15305c' ? '#6e1b1b' : p.zel[2], '#c9a24a'), roughness: 1 })
    });
  }

  /* ───────── 5. Renderer / Scène / Environnement ───────── */
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x120e09);
  scene.fog = new THREE.Fog(0x140f0a, 20, 62);
  const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, .1, 90);
  camera.rotation.order = 'YXZ';
  const renderer = new THREE.WebGLRenderer({ antialias: !weak, stencil: false, powerPreference: 'high-performance' });
  const maxRatio = Math.min(devicePixelRatio || 1, weak ? 1.5 : 2); let pixelRatio = Math.min(maxRatio, weak ? 1.25 : 1.75);   // جودة عالية افتراضياً، التكيّف كينقص غير تحت ضغط مستمر وكيرجع يطلع
  renderer.setPixelRatio(pixelRatio);      // mobile: pixel ratio réduit, pas d'ombres temps réel
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .92;
  renderer.shadowMap.enabled = !weak; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;   // ظلال ثابتة: كتترسم مرة، ماشي كل frame (freeze)   // ظلال حقيقية فـ الفناء (desktop فقط)
  $('stage').appendChild(renderer.domElement);
  scene.add(camera);
  const ambLight = new THREE.AmbientLight(0xffe4c2, .16); scene.add(ambLight);
  const hemiLight = new THREE.HemisphereLight(0xffe7c8, 0x2a1d12, .24); scene.add(hemiLight);

  /* ── جدران فوتوغرافية: بانوراما 360° كتنحط على الحيوط بإسقاط حقيقي ── */
  const PANOS = {
    court: 'assets/tex/pano360-court.jpg',
    jewelry: 'assets/tex/pano360-jewelry.jpg', clothes: 'assets/tex/pano360-clothes.jpg',
    manuscripts: 'assets/tex/pano360-manuscripts.jpg', crafts: 'assets/tex/pano360-crafts.jpg',
    historic: 'assets/tex/pano360-historic.jpg', photos: 'assets/tex/pano360-photos.jpg'
  };
  const FLOORS = {
    court: 'assets/tex/floor-court.jpg', jewelry: 'assets/tex/floor-jewelry.jpg', clothes: 'assets/tex/floor-clothes.jpg',
    manuscripts: 'assets/tex/floor-manuscripts.jpg', crafts: 'assets/tex/floor-crafts.jpg',
    historic: 'assets/tex/floor-historic.jpg', photos: 'assets/tex/floor-photos.jpg'
  };
  const panoTex = {}, panoWait = {}, panoWalls = [];
  let panoRot = 0, skyPlane = null;            // panoRot: إزاحة أفقية باش الأقواس تجي فوق الأبواب
  const PTEX = new THREE.TextureLoader();
  function loadPano(key, cb) {
    if (panoTex[key]) { cb(panoTex[key]); return; }
    if (panoWait[key]) { panoWait[key].push(cb); return; }
    panoWait[key] = [cb];
    PTEX.load(TEX(PANOS[key]), t => {
      srgb(t); t.mapping = THREE.EquirectangularReflectionMapping;
      panoTex[key] = t; panoWait[key].forEach(f => f(t));
    }, undefined, () => console.warn('pano missing', PANOS[key]));
  }
  function clearPanoWalls() { panoWalls.forEach(o => o.parent && o.parent.remove(o)); panoWalls.length = 0; }
  let panoU = .36, panoV0 = .30, panoV1 = .95;     // إطار الصورة: عرض الشريحة + القص العمودي
  function photoWall(room, e, tex, y0, y1, tint) {     // حيط فوتوغرافي: شريحة من البانوراما
    const c = room.center, p0 = e.a, p1 = e.b;
    const a0 = Math.atan2(p0.x - c.x, p0.z - c.z), a1 = Math.atan2(p1.x - c.x, p1.z - c.z);
    let d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    const u0 = (Math.min(a0, a0 + d) / (2 * Math.PI) + panoRot + 1) % 1;
    const yaw = Math.atan2(e.n.x, e.n.z), h = y1 - y0, out = [];
    const spans = []; let cur = 0;
    e.doors.forEach(dd => { spans.push([cur, dd.t - DW / 2]); cur = dd.t + DW / 2; });
    spans.push([cur, e.len]);
    spans.forEach(sp => {                                  // كنخليو بلاصة الأبواب محلولة
      const w = sp[1] - sp[0]; if (w < .05) return;
      const t = tex.clone(); t.needsUpdate = true;
      t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
      t.repeat.set(panoU * (w / e.len), panoV1 - panoV0);
      t.offset.set(u0 + panoU * (sp[0] / e.len), panoV0);
      const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ map: t, color: tint || 0xffffff, fog: false }));
      o.position.set(p0.x + e.dir.x * (sp[0] + w / 2) + e.n.x * .006, (y0 + y1) / 2,
                     p0.z + e.dir.z * (sp[0] + w / 2) + e.n.z * .006);
      o.rotation.y = yaw; room.group.add(o); out.push(o);
    });
    return out;
  }
  /* إسقاط كروي: البانوراما كتلف على كورة، الحركة كتبع البيرسبكتيف بحال حيط حقيقي */
  function photoSphere(room, tex, key, tint) {          // 360 حقيقي: الأرضية والحيوط والسقف من الصورة
    const c = room.center, b = room.bbox, eye = 1.6;
    const R = Math.hypot(b.x1 - b.x0, b.z1 - b.z0) / 2 * 1.02;
    const geo = new THREE.SphereGeometry(R, 96, 64);
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    const VH = (window.__VH && window.__VH[key] != null) ? window.__VH[key] : .72, VT = .04, VB = .99, ET = .62, EB = .70;   // خط الأرضية فـ الصورة = الأفق
    for (let i = 0; i < pos.count; i++) {
      const horiz = Math.hypot(pos.getX(i), pos.getZ(i)) || .001;
      const e = Math.atan2(pos.getY(i), horiz);
      let v = e >= 0 ? VH - (e / ET) * (VH - VT) : VH + (-e / EB) * (VB - VH);
      uv.setY(i, Math.max(.01, Math.min(.99, 1 - v)));
    }
    uv.needsUpdate = true;
    const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, color: tint || 0xffffff, side: THREE.BackSide, fog: false }));
    o.position.set(c.x, eye, c.z); o.rotation.y = Math.PI; o.renderOrder = -1;
    if ((window.__TIGHT_ROOMS || []).indexOf(key) >= 0) {      // البانوراما تتقارب مع حدود الصالة باش الباب يبان مركّب فالحيط
      o.scale.set(((b.x1 - b.x0) / 2) / R, 1, ((b.z1 - b.z0) / 2) / R);
    }
    room.group.add(o); return o;
  }
  /* ───────── 6a-bis. أبواب حقيقية: درفات كتتحل ملي كتقرب ليهم ───────── */
  const doorSets = [], KEEP_EXTRA = new Set();
  const MAT_DOORWOOD = new THREE.MeshStandardMaterial({ color: 0x3d2618, roughness: .5, metalness: .14, envMapIntensity: .55 });
  const MAT_DOORDARK = new THREE.MeshStandardMaterial({ color: 0x241710, roughness: .62, metalness: .1, envMapIntensity: .4 });
  const MAT_STONE = new THREE.MeshStandardMaterial({ color: 0x8d8172, roughness: .78, metalness: .02, envMapIntensity: .35 });
  const shaftTex = (() => {                              // بقعة ضو دافية فالبلاط ملي كتتحل الدرفة
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), rg = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    rg.addColorStop(0, 'rgba(255,226,176,.85)'); rg.addColorStop(.5, 'rgba(255,206,140,.30)'); rg.addColorStop(1, 'rgba(255,200,130,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); return t;
  })();
  const doorWoodTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#3d2413'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 170; i++) {
      const x = Math.random() * 256, a = .05 + Math.random() * .22;
      g.strokeStyle = 'rgba(18,9,3,' + a.toFixed(3) + ')'; g.lineWidth = .5 + Math.random() * 2.4;
      g.beginPath(); let xx = x; g.moveTo(xx, 0);
      for (let y = 0; y <= 256; y += 16) { xx += (Math.random() - .5) * 3; g.lineTo(xx, y); } g.stroke();
    }
    for (let i = 0; i < 46; i++) {
      const x = Math.random() * 256;
      g.strokeStyle = 'rgba(128,84,46,' + (.04 + Math.random() * .10).toFixed(3) + ')'; g.lineWidth = 1;
      g.beginPath(); let xx = x; g.moveTo(xx, 0);
      for (let y = 0; y <= 256; y += 24) { xx += (Math.random() - .5) * 2; g.lineTo(xx, y); } g.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1.35); return t;
  })();
  function buildDoor(room, d) {
    const cx = d.x, cz = d.z;
    const n = V3(cx - room.center.x, 0, cz - room.center.z); if (n.lengthSq() < .001) n.set(0, 0, 1); n.normalize();
    const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = Math.atan2(n.x, n.z);
    const DS = window.__DOOR_SCALE || 1; g.scale.set(DS, 1, 1);
    room.group.add(g); KEEP_EXTRA.add(g); g.traverse(o => KEEP_EXTRA.add(o));
    const DW2 = 2.05, LW = DW2 / 2 - .04, LH = 2.40, TH = .06, OW = DW2 + .26, JD = .22, JW = .15, HD = 2.46, DZ = 0;
    const stT = stoneTex('#b7a07b', '#94795a'); stT.repeat.set(2.2, 2.2);
    const stoneM = new THREE.MeshStandardMaterial({ map: stT, color: 0xc3b193, emissive: 0x4c3f2d, emissiveIntensity: .24, roughness: .94, metalness: .02, envMapIntensity: .18 });
    const stoneD = new THREE.MeshStandardMaterial({ map: stoneTex('#5c4d39', '#463a2a'), color: 0x8a7355, emissive: 0x2a2016, emissiveIntensity: .5, roughness: .96, metalness: .02, envMapIntensity: .12 });
    const woodM = new THREE.MeshStandardMaterial({ map: doorWoodTex, color: 0xcfae8c, emissive: 0x1a1008, emissiveIntensity: .26, roughness: .62, metalness: .04, envMapIntensity: .35 });
    const woodPanel = new THREE.MeshStandardMaterial({ map: doorWoodTex, color: 0x6b4a2e, emissive: 0x1a0f07, emissiveIntensity: .26, roughness: .70, metalness: .03, envMapIntensity: .3 });
    const woodDeep = new THREE.MeshStandardMaterial({ color: 0x140b05, roughness: .8, metalness: .02 });
    const box = (w, h, dp, mat, x, y, z, par, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, dp), mat); m.position.set(x, y, z); if (ry) m.rotation.y = ry; (par || g).add(m); KEEP_EXTRA.add(m); return m; };
    /* حجر محيط بالباب */
    [-1, 1].forEach(sg => {
      box(JW, HD, JD, stoneM, sg * (OW / 2 - JW / 2), HD / 2, DZ);
      box(.05, HD - .05, JD + .05, stoneD, sg * (DW2 / 2 + .025), (HD - .05) / 2, DZ + .02);        // حلية داخلية غامقة
    });
    box(OW + .07, .15, JD + .07, stoneM, 0, HD + .075, DZ + .02);                                   // عتبة فوق
    box(OW + .16, .07, JD + .12, stoneM, 0, HD + .18, DZ + .02);                                   // كرنيش
    box(.12, .07, .04, MAT.brass, 0, HD + .075, DZ + JD / 2 + .05);                                 // زخرفة نحاسية وسط العتبة
    box(OW, .05, JD + .10, stoneD, 0, .025, DZ + .02);                                             // سدة الأرض
    /* جوج درفات خشب */
    const hinges = [];
    [-1, 1].forEach(sg => {
      const hinge = new THREE.Group(); hinge.position.set(sg * (DW2 / 2 - .03), 0, 0); g.add(hinge); KEEP_EXTRA.add(hinge);
      const leaf = new THREE.Group(); leaf.position.set(-sg * LW / 2, 0, 0); hinge.add(leaf); KEEP_EXTRA.add(leaf);
      const st = .10;
      box(st, LH, TH, woodM, -sg * (LW / 2 - st / 2), LH / 2 + .03, 0, leaf);                   // قائمة المفصل
      box(st, LH, TH, woodM, sg * (LW / 2 - st / 2), LH / 2 + .03, 0, leaf);                    // قائمة الوسط
      box(LW + (sg < 0 ? .09 : 0), LH, .014, woodDeep, (sg < 0 ? .045 : 0), LH / 2 + .03, 0, leaf);   // ظهر صلب + سدّ اللقاء
      if (sg < 0) box(.06, LH, .052, woodM, LW / 2 + .022, LH / 2 + .03, 0, leaf);              // سدّ اللقاء
      box(LW - st * 2, .13, TH, woodM, 0, LH - .035, 0, leaf);                                   // عارضة فوق
      box(LW - st * 2, .17, TH, woodM, 0, .115, 0, leaf);                                        // عارضة تحت
      box(LW - st * 2, .09, TH, woodM, 0, .84, 0, leaf);                                         // عارضة القفل
      box(LW - st * 2 - .04, LH - .98, TH * .5, woodPanel, 0, (.90 + LH - .08) / 2, -.006, leaf);  // حشوة فوق
      box(LW - st * 2 - .04, .52, TH * .5, woodPanel, 0, .45, -.006, leaf);                          // حشوة تحت
      box(.045, .045, .11, MAT.brass, -sg * (LW / 2 - .14), .84, TH / 2 + .07, leaf);             // مقبض
      box(.045, .045, .11, MAT.brass, -sg * (LW / 2 - .14), .84, -TH / 2 - .07, leaf);            // مقبض الوجه الآخر
      box(.07, .20, .018, MAT.brass, -sg * (LW / 2 - .14), .84, TH / 2 + .011, leaf);            // حلقة نحاس
      box(.07, .20, .018, MAT.brass, -sg * (LW / 2 - .14), .84, -TH / 2 - .011, leaf);           // حلقة الوجه الآخر
      box(.05, .05, .018, MAT.brass, sg * (LW / 2 - .08), 1.36, TH / 2 + .011, leaf);            // رزة فوق
      hinges.push({ hinge, sg });
    });
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(DW * 1.7, 2.9),
      new THREE.MeshBasicMaterial({ map: shaftTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    shaft.rotation.x = -Math.PI / 2; shaft.position.set(0, .035, 1.3); g.add(shaft); KEEP_EXTRA.add(shaft);
    const motes = (() => {
      const N = 30, pos = new Float32Array(N * 3), ph = new Float32Array(N);
      for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - .5) * DW * .9; pos[i * 3 + 1] = Math.random() * 2.4; pos[i * 3 + 2] = Math.random() * 2.2 + .2; ph[i] = Math.random() * 6.28; }
      const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pm = new THREE.PointsMaterial({ color: 0xffe6c4, size: .014, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
      const o = new THREE.Points(ge, pm); g.add(o); KEEP_EXTRA.add(o); return { o, ph };
    })();
    const dl = new THREE.PointLight(0xffd9a2, 0, 7.5, 2); dl.position.set(0, 1.7, .6); g.add(dl); KEEP_EXTRA.add(dl);
    doorSets.push({ room, group: g, wall: d.__wallG, x: cx, z: cz, n, hinges, shaft, motes, dl, open: 0 });
    buildRoomLife(room);
  }

  /* حياة فالصالة: غبار طاير فالضو + نفَس فالضو */
  const lifeSets = [];
  function buildRoomLife(room) {
    if (lifeSets.some(L => L.room === room)) return;
    const N = 190, pos = new Float32Array(N * 3), ph = new Float32Array(N), sp = new Float32Array(N);
    let k = 0, guard = 0;
    while (k < N && guard < 8000) {
      guard++;
      const x = -26 + Math.random() * 54, z = -26 + Math.random() * 54;
      if (!room.inside(x, z, -0.8)) continue;
      pos[k * 3] = x; pos[k * 3 + 1] = 1.95 + Math.random() * 1.85; pos[k * 3 + 2] = z;
      ph[k] = Math.random() * 6.28; sp[k] = .5 + Math.random() * .9; k++;
    }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({ color: 0xffdcae, size: .011, transparent: true, opacity: .24, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    const o = new THREE.Points(ge, pm); o.frustumCulled = false; room.group.add(o); KEEP_EXTRA.add(o);
    lifeSets.push({ room, o, ph, sp, N: k });
  }
  function updateFlames(t) {
    const cur = state.inspect ? state.inspect.room : state.room;
    const r = cur; if (!r || !r.flames) return;
    r.flames.forEach(f => {
      const n = Math.sin(t * 11 + f.ph) * .12 + Math.sin(t * 23.7 + f.ph * 2.1) * .07 + Math.sin(t * 4.1 + f.ph) * .10;
      f.fl.scale.set(1 + n * .55, 1.6 + n * 1.0, 1 + n * .55);
      f.fl.material.opacity = Math.max(.35, .85 + n * .5);
      f.gl.material.opacity = Math.max(.10, .34 + n * .34);
      f.gl.scale.setScalar(.62 + n * .22);
    });
  }
  const _pq = new THREE.Vector3();
  function updatePlaques(dt) {
    const cur = state.inspect ? state.inspect.room : state.room;
    photoPieces.forEach(p => {
      if (!p.pq) return;
      let want = .40;
      if (p.room === cur) {
        const d = Math.hypot(cam.x - p.pq.getWorldPosition(_pq).x, cam.z - _pq.z);
        const fwd = _pq.set(0, 0, 1).applyQuaternion(p.gl.getWorldQuaternion(new THREE.Quaternion()));
        const facing = ((cam.x - p.m.position.x) * fwd.x + (cam.z - p.m.position.z) * fwd.z) > 0 ? 1 : .55;
        want = d < 5.4 ? facing : .45;
      }
      p.pq.material.opacity += (want - p.pq.material.opacity) * Math.min(1, dt * 3.2);
    });
  }
  function updateRoomLife(dt, t) {
    updateFlames(t); if (frameN % 3 === 0) { updatePlaques(dt * 3); updateLitPlaques(dt * 3); }
    const hr = state.inspect ? state.inspect.room : state.room;
    if (hr && hr.haze) hr.haze.forEach(g => { g.rotation.y = Math.atan2(cam.x - g.position.x, cam.z - g.position.z); });
    lifeSets.forEach(L => {
      const on = L.room === state.room || L.room === (state.inspect && state.inspect.room);
      L.o.visible = !!on; if (!on) return;
      const p = L.o.geometry.attributes.position;
      for (let i = 0; i < L.N; i++) {
        let y = p.getY(i) + dt * (.05 + L.sp[i] * .07);
        if (y > 4.5) y = .3;
        p.setY(i, y);
        p.setX(i, p.getX(i) + Math.sin(t * .35 + L.ph[i]) * dt * .06);
        p.setZ(i, p.getZ(i) + Math.cos(t * .28 + L.ph[i] * 1.3) * dt * .06);
      }
      p.needsUpdate = true;
    });
  }

  /* حيط حقيقي فحيط الباب: نفس الصورة، نفس الحجر، والباب مقطوع فيه */
  const wallTexCache = {};
  function buildDoorWall(room, d, wi) {
    if (d.__wall) return; d.__wall = true;
    const b = room.bbox, c = room.center, h = room.h;
    const n = V3(d.x - c.x, 0, d.z - c.z).normalize();
    const t = V3(n.z, 0, -n.x);
    let tmin = 1e9, tmax = -1e9;
    [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1]].forEach(([x, z]) => {
      const sv = (x - d.x) * t.x + (z - d.z) * t.z; tmin = Math.min(tmin, sv); tmax = Math.max(tmax, sv);
    });
    const WW = tmax - tmin, OW2 = 2.15, OH2 = 2.51;
    const tex = new THREE.TextureLoader().load(TEX('assets/tex/wall-clothes-door' + (wi || 0) + '.jpg'), tx => { srgb(tx); tx.anisotropy = 8; });
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: 0xf2eee6, fog: false, side: THREE.DoubleSide });
    const g = new THREE.Group(); room.group.add(g); KEEP_EXTRA.add(g);
    const quad = (s0, s1, y0, y1) => {
      const geo = new THREE.BufferGeometry();
      const p = [d.x + t.x * s0, y0, d.z + t.z * s0, d.x + t.x * s1, y0, d.z + t.z * s1, d.x + t.x * s1, y1, d.z + t.z * s1, d.x + t.x * s0, y1, d.z + t.z * s0];
      const vy = yy => Math.min(yy, h) / h;
      const uv = [(s0 - tmin) / WW, vy(y0), (s1 - tmin) / WW, vy(y0), (s1 - tmin) / WW, vy(y1), (s0 - tmin) / WW, vy(y1)];
      geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat); g.add(m); KEEP_EXTRA.add(m); return m;
    };
    const WH = h;
    quad(tmin, -OW2 / 2, 0, WH);
    quad(OW2 / 2, tmax, 0, WH);
    quad(-OW2 / 2, OW2 / 2, OH2, WH);
    return g;
  }

  function buildDoors() {
    (window.__DOOR_ROOMS || ['clothes']).forEach(k => { const r = byKey[k]; if (r && r.doors) r.doors.forEach((d, wi) => { d.__wallG = GEO_ROOMS[k] ? null : buildDoorWall(r, d, wi); buildDoor(r, d); }); });
  }
  function updateDoors(dt, t) {
    const cur = state.inspect ? state.inspect.room : state.room;
    doorSets.forEach(S => {
      const on = S.room === cur; S.group.visible = on; if (S.wall) S.wall.visible = on; if (!on) return;
      const dist = Math.hypot(cam.x - S.x, cam.z - S.z);
      const want = dist < 3.8 ? 1 : 0;
      if (want) S.away = 0; else S.away = (S.away || 0) + dt;
      const closeNow = !want && S.away > .6;                     // كيتسد بشوية من بعد ما تبعد
      const tgt = want ? 1 : (closeNow ? 0 : S.open);
      S.open += (tgt - S.open) * Math.min(1, dt * (want ? 3.4 : .55));
      if (S.open < .012) S.open = 0; else if (S.open > .988) S.open = 1;
      if (want && S.open < .04 && !S.creaked) { S.creaked = true; S.wasOpen = 0; SFX.creak(); }
      if (S.open > .55) S.wasOpen = 1;
      if (!want && S.open < .02 && S.creaked) { S.creaked = false; if (S.wasOpen) { SFX.thud(); S.wasOpen = 0; } }
      const a = S.open * 1.28;
      S.hinges.forEach(h => { h.hinge.rotation.y = -h.sg * a; });
      const k = Math.max(0, Math.min(1, (S.open - .12) / .8));
      S.shaft.material.opacity = k * .55; if (S.dl) S.dl.intensity = k * 1.5;
      S.motes.o.material.opacity = k * .45;
      if (k > .02) {
        const p = S.motes.o.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          let y = p.getY(i) + dt * (.10 + (i % 5) * .02); if (y > 2.5) y = .1;
          p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t * .7 + S.motes.ph[i]) * dt * .05);
        }
        p.needsUpdate = true;
      }
    });
  }
  function photoFloor(room, key) {                     // رخام مسحوب من نفس البانوراما
    const t = new THREE.TextureLoader().load(TEX(FLOORS[key]), tex => {
      srgb(tex); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(5, 5); tex.anisotropy = 8;
      const fm = room.mats.floorM || room.mats.floor;
      fm.map = tex; fm.color.set(0xffffff); fm.roughness = .28; fm.needsUpdate = true;
    }, undefined, () => console.warn('floor missing', FLOORS[key]));
    return t;
  }
  /* ══════════════════════════════════════════════════════════════════════
     6c. قاعة الألبسة: هندسة حقيقية. لا بانوراما، لا صورة على كورة، لا لوحة
     واقفة مقام حيط. الأرضية، الحيوك، الزليج، الجبس المنقوش، القوس، السقف
     المخرّم (coffers) والعمد كلها geometry، والمواد مولّدة بـ AI.
     ══════════════════════════════════════════════════════════════════════ */
  const GEO_ROOMS = { clothes: true, jewelry: true, manuscripts: true, crafts: true, historic: true, photos: true, my: true };
  const GEOSPEC = {
    clothes: { lanterns: [[-1.15, -1.45], [1.15, 1.45]], rug: [4.3, 5.0], niche: 'w', furnish: 'clothes', expo: .70, li: 1.45, zel: [36, .80, 174, .55, 1] },
    jewelry: { lanterns: [[-1.30, -1.45], [1.30, 1.45]], rug: [3.5, 4.3], niche: 'w', furnish: 'jewelry', expo: .86, li: 2.6, ld: 7.6, zel: [222, .85, 42, .82, 1] },
    manuscripts: { lanterns: [[-1.45, -1.45], [1.45, 1.45]], rug: [3.4, 2.7], niche: 'e', furnish: 'manuscripts', expo: .60, li: 1.30, ld: 6.0, zel: [26, .64, 152, .52, .82] },
    crafts: { lanterns: [[-1.60, -1.80], [1.60, 1.80]], rug: [3.2, 2.6], niche: 'w', furnish: 'crafts', expo: .60, li: 2.20, ld: 9.0, zel: [15, .74, 214, .68, .95] },
    historic: { lanterns: [[-1.50, -1.60], [1.50, 1.60]], rug: [3.4, 2.8], niche: null, furnish: 'historic', expo: .60, li: 2.10, ld: 8.6, zel: [140, .58, 44, .78, .95] },
    photos: { lanterns: [[-1.50, -1.50], [1.50, 1.50]], rug: [3.0, 2.4], niche: null, furnish: 'photos', expo: .62, li: 2.00, ld: 8.2, zel: [218, .20, 40, .38, .88] },
    my: { lanterns: [[-1.40, -1.40], [1.40, 1.40]], rug: [3.2, 2.6], niche: null, furnish: 'my', expo: .62, li: 2.00, ld: 8.0, zel: [342, .60, 176, .52, .95] }
  };
  const GEO_MODEL_TYPES = ['kaftan', 'djellaba', 'haik', 'belt', 'babouches', 'fibula', 'necklace', 'bracelets', 'jbox', 'diadem'];
  const GW = .34;                                  // سُمك الحيط
  const GDADO = 1.04, GFRIEZE = 2.18, GCORN = .50; // علو الزليج / الإفريز / الكورنيش
  const geoM = {};                                 // materials (مرة وحدة)

  function geoTile(url, tile, opt) {               // مادة بمقاس بلاط بالمتر
    const m = new S(Object.assign({ color: 0xffffff, roughness: .88, metalness: .02, envMapIntensity: .32 }, opt || {}));
    m.userData.tile = tile;
    new THREE.TextureLoader().load(TEX(url), t => {
      srgb(t); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = weak ? 4 : 8;
      t.repeat.set(1, 1);
      m.map = t;
      if (m.userData.bump) { m.bumpMap = t; m.bumpScale = .028; }
      m.needsUpdate = true;
      (m.userData.clones || []).forEach(c2 => { c2.map = c2.userData.zelSpec ? zelRecolor(t, c2.userData.zelSpec) : t; if (c2.userData.bump) { c2.bumpMap = t; c2.bumpScale = .028; } c2.needsUpdate = true; });
    }, undefined, () => console.warn('geo texture missing', url));
    return m;
  }
  function geoMats() {
    if (geoM.plaster) return geoM;
    geoM.plaster = geoTile('assets/tex/geo/plaster.jpg', 2.6, { roughness: .96, color: 0xc4b69e });
    geoM.zellige = geoTile('assets/tex/geo/zellige.jpg', 1.05, { roughness: .30, metalness: .04, envMapIntensity: .9, color: 0xf2ece0 });
    geoM.carved  = geoTile('assets/tex/geo/carved.jpg', 1.05, { roughness: .92, color: 0xcabda6 });
    geoM.carved.userData.bump = true; geoM.zellige.userData.bump = true;
    geoM.cedar   = geoTile('assets/tex/geo/cedar.jpg', 1.6, { roughness: .62, envMapIntensity: .45, color: 0xd9c4ac });
    geoM.marble  = geoTile('assets/tex/geo/marble.jpg', 2.4, { roughness: .22, envMapIntensity: .85, color: 0x9a9184 });
    geoM.panel   = geoTile('assets/tex/geo/panel.jpg', 1, { roughness: .70, color: 0xffe9c6, emissive: 0x120d06 });
    geoM.carvedBig = geoTile('assets/tex/geo/carved.jpg', 1.70, { roughness: .93, color: 0xcabda6 });
    geoM.carvedBig.userData.bump = true;
    geoM.stone   = new S({ color: 0x2a241d, roughness: .74, metalness: .06, envMapIntensity: .3 });
    geoM.stoneD  = new S({ color: 0x171310, roughness: .8, metalness: .04 });
    geoM.trim    = new S({ color: 0xa8853f, metalness: .88, roughness: .38, envMapIntensity: 1.1 });
    geoM.plasterPlain = new S({ color: 0xe8dcc4, roughness: .95, metalness: 0, envMapIntensity: .22 });
    return geoM;
  }
  /* زليج لكل قاعة بلون قوي واضح: tint على texture زرقاء ما يكفيش (الضرب
     كيغمّق غير)، donc كنعاودو تلوين texture مرة وحدة فـ canvas 512:
     البلاط الأزرق → لون القاعة، الخردلي → لون ثاني، الكريمي يبقى كريمي
     بلمسة خفيفة. spec = [hue, sat, accentHue, accentSat, lightScale] */
  const zelCache = {};
  function zelRecolor(tex, spec) {
    const key = spec.join(',');
    if (zelCache[key]) return zelCache[key];
    const img = tex.image, N = 512, [c, x] = cv(N, N);
    x.drawImage(img, 0, 0, N, N);
    let d;
    try { d = x.getImageData(0, 0, N, N); } catch (e) { return tex; }
    const px = d.data, hsl = (h, s, l) => {           // h 0-360, s/l 0-1 → [r,g,b]
      const q = l < .5 ? l * (1 + s) : l + s - l * s, p2 = 2 * l - q, hk = h / 360;
      const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p2 + (q - p2) * 6 * t : t < .5 ? q : t < 2 / 3 ? p2 + (q - p2) * (2 / 3 - t) * 6 : p2; };
      return [f(hk + 1 / 3) * 255, f(hk) * 255, f(hk - 1 / 3) * 255];
    };
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i], g = px[i + 1], b = px[i + 2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 510;
      let rgb;
      if (b > r + 18 && b > g + 8)                    // بلاط أزرق → لون القاعة
        rgb = hsl(spec[0], spec[1], Math.min(.52, (.15 + l * .78) * spec[4]));
      else if (r > g && g > b && r - b > 55)          // بلاط خردلي → لون ثاني
        rgb = hsl(spec[2], spec[3], Math.min(.55, (.18 + l * .72) * spec[4]));
      else                                            // كريمي/فواصل: يبقى، بلمسة من لون القاعة
        rgb = hsl(spec[0], Math.min(.30, spec[1] * .32), Math.max(.30, l));
      px[i] = rgb[0]; px[i + 1] = rgb[1]; px[i + 2] = rgb[2];
    }
    x.putImageData(d, 0, 0);
    const t = wrapT(new THREE.CanvasTexture(c));
    return (zelCache[key] = t);
  }
  function geoZel(room) {                           // زليج ملوّن لكل قاعة (dado + floor border + bench inlay)
    if (room.zelM) return room.zelM;
    const base = geoMats().zellige, spec = (GEOSPEC[room.key] || {}).zel;
    if (!spec) return (room.zelM = base);
    const c2 = base.clone(); c2.color = new THREE.Color(0xffffff);
    c2.userData = { tile: base.userData.tile, bump: true, zelSpec: spec };
    if (base.map) { c2.map = zelRecolor(base.map, spec); c2.bumpMap = base.map; c2.bumpScale = .028; }
    else (base.userData.clones = base.userData.clones || []).push(c2);
    return (room.zelM = c2);
  }
  /* UV بالمتر: كل geometry ديال هاد القاعة كتاخد uv = position / tile */
  function uvMeters(geo, tile) {
    const p = geo.attributes.position, uv = geo.attributes.uv;
    if (!uv) return geo;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, p.getY(i) / tile);
    uv.needsUpdate = true; return geo;
  }
  function panelBox(w, h, d, mat, tile) {          // علبة بـ UV بالمتر على الوجه
    const g = new THREE.BoxGeometry(w, h, d), a = g.attributes.uv, T = tile || (mat.userData.tile || 1);
    for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * w / T, a.getY(i) * h / T);
    a.needsUpdate = true; return g;
  }
  function slabBox(w, h, d, mat, tile) {           // نفسها ولكن للحيوك (UV على x/y الحقيقيين)
    const g = new THREE.BoxGeometry(w, h, d), T = tile || 1, a = g.attributes.uv;
    for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * Math.max(w, d) / T, a.getY(i) * h / T);
    a.needsUpdate = true; return g;
  }

  /* ── محور الحيط: نقطة البداية + الاتجاه + الناظم للداخل ── */
  function wallFrame(e) { return { yaw: Math.atan2(-e.dir.z, e.dir.x) }; }
  /* مقاطع الحيط بين الأبواب (بهامش) */
  function wallSegs(e, margin) {
    const out = []; let cur = 0;
    e.doors.forEach(d => { out.push([cur, d.t - DW2G / 2 - (margin || 0)]); cur = d.t + DW2G / 2 + (margin || 0); });
    out.push([cur, e.len]);
    return out.filter(s => s[1] - s[0] > .12);
  }
  const DW2G = 2.05, HD2G = 2.46;                  // فتحة الباب (نفس مقاسات buildDoor)

  /* ── الحيط: extrude بفتحات الأبواب ── */
  function geoWalls(room) {
    const m = geoMats(), H = room.h;
    room.edges.forEach(e => {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0); sh.lineTo(e.len, 0); sh.lineTo(e.len, H); sh.lineTo(0, H); sh.closePath();
      e.doors.forEach(d => {
        const u0 = d.t - DW2G / 2, u1 = d.t + DW2G / 2, hp = new THREE.Path();
        hp.moveTo(u0, 0); hp.lineTo(u1, 0); hp.lineTo(u1, HD2G); hp.lineTo(u0, HD2G); hp.closePath();
        sh.holes.push(hp);
      });
      const geo = new THREE.ExtrudeGeometry(sh, { depth: GW, bevelEnabled: false, curveSegments: 1 });
      uvMeters(geo, m.plaster.userData.tile);
      const mesh0 = new THREE.Mesh(geo, m.plaster);
      mesh0.position.set(e.a.x - e.n.x * GW, 0, e.a.z - e.n.z * GW);
      mesh0.rotation.y = Math.atan2(-e.dir.z, e.dir.x);
      mesh0.receiveShadow = true;
      room.group.add(mesh0);

      /* الطبقات البارزة: سكرتيرة، زليج، إفريز جبسي، كورنيش */
      const put = (o, u, y, off) => {
        o.position.set(e.a.x + e.dir.x * u + e.n.x * off, y, e.a.z + e.dir.z * u + e.n.z * off);
        o.rotation.y = Math.atan2(-e.dir.z, e.dir.x); room.group.add(o); return o;
      };
      wallSegs(e, .55).forEach(s => {
        const w = s[1] - s[0], u = (s[0] + s[1]) / 2;
        const d0 = new THREE.Mesh(slabBox(w, GDADO - .12, .055, geoZel(room)), geoZel(room));
        put(d0, u, .06 + (GDADO - .12) / 2, .0275); d0.receiveShadow = true;
        const cap = new THREE.Mesh(panelBox(w + .02, .07, .10, m.trim), m.trim);
        put(cap, u, GDADO - .03, .05);
        const sk = new THREE.Mesh(panelBox(w, .06, .07, m.stoneD), m.stoneD);
        put(sk, u, .03, .035);
        const hiTop = room.h - GCORN - .01, hiH = hiTop - (GDADO + .04);
        const fr = new THREE.Mesh(panelBox(w, hiH, .035, m.carvedBig), m.carvedBig);
        put(fr, u, GDADO + .04 + hiH / 2, .018); fr.receiveShadow = true;
        const frB = new THREE.Mesh(panelBox(w, .05, .075, m.trim), m.trim);
        put(frB, u, GDADO + .035, .038);
      });
      /* الكورنيش: جوج درجات */
      const c1 = new THREE.Mesh(panelBox(e.len, .16, .11, m.plasterPlain, 1.2), m.plasterPlain);
      put(c1, e.len / 2, H - GCORN + .08, .055);
      const c2 = new THREE.Mesh(panelBox(e.len, .13, .20, m.plasterPlain, 1.2), m.plasterPlain);
      put(c2, e.len / 2, H - .065, .10);
      const c3 = new THREE.Mesh(panelBox(e.len, .035, .235, m.trim), m.trim);
      put(c3, e.len / 2, H - .145, .1175);
    });
  }

  /* ── قوس حدوة الفرس فوق كل باب + عمد + عتبة ── */
  function geoArches(room) {
    const m = geoMats();
    room.edges.forEach(e => {
      e.doors.forEach(d => {
        const yaw = Math.atan2(-e.dir.z, e.dir.x);
        const g = new THREE.Group();
        g.position.set(d.x, 0, d.z); g.rotation.y = yaw; room.group.add(g);
        const CY = 2.50, RM = 1.16, A0 = 196 * Math.PI / 180, A1 = -16 * Math.PI / 180;
        const NV = 15, vs = (A1 - A0) / NV;
        for (let k = 0; k < NV; k++) {
          const a = A0 + (k + .5) * vs;
          const vx = Math.cos(a) * RM, vy = CY + Math.sin(a) * RM;
          const o = new THREE.Mesh(panelBox(.24, .34, .13, m.carved), m.carved);
          o.position.set(vx, vy, .075); o.rotation.z = a - ROT; g.add(o);
        }
        const ring = new THREE.Mesh(new THREE.TorusGeometry(RM - .15, .018, 8, 44, A1 - A0 + Math.PI * .02), m.trim);
        ring.position.set(0, CY, .10); ring.rotation.z = A0; g.add(ring);
        const ros = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .04, 20), m.trim);
        ros.rotation.x = ROT; ros.position.set(0, CY + RM + .22, .10); g.add(ros);
        const key = new THREE.Mesh(panelBox(.22, .30, .15, m.carved), m.carved);
        key.position.set(0, CY + RM, .08); g.add(key);
        const L = (d.to === 'court' ? GW : GW * 2) + .02;
        [-1, 1].forEach(sd => {
          const j = new THREE.Mesh(new THREE.BoxGeometry(.05, HD2G, L), m.plasterPlain);
          j.position.set(sd * (DW2G / 2 + .026), HD2G / 2, -L / 2); g.add(j);
        });
        const hd = new THREE.Mesh(new THREE.BoxGeometry(DW2G + .10, .05, L), m.plasterPlain);
        hd.position.set(0, HD2G + .026, -L / 2); g.add(hd);
        /* العمد: قاعدة + ساق + تاج */
        [-1, 1].forEach(sd => {
          const x = sd * (RM - .02);
          const base = new THREE.Mesh(panelBox(.40, .13, .26, m.stone), m.stone); base.position.set(x, .065, .13); g.add(base);
          const pl = new THREE.Mesh(new THREE.CylinderGeometry(.145, .165, .10, 16), m.stone); pl.position.set(x, .18, .13); g.add(pl);
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.125, .135, 2.06, 18), m.carved); shaft.position.set(x, 1.21, .13); g.add(shaft);
          const neck = new THREE.Mesh(new THREE.CylinderGeometry(.15, .13, .09, 16), m.trim); neck.position.set(x, 2.28, .13); g.add(neck);
          const cap = new THREE.Mesh(panelBox(.34, .13, .30, m.stone), m.stone); cap.position.set(x, 2.39, .13); g.add(cap);
          const ab = new THREE.Mesh(panelBox(.40, .10, .32, m.carved), m.carved); ab.position.set(x, 2.50, .14); g.add(ab);
        });
        /* عتبة حجرية */
        const thr = new THREE.Mesh(panelBox(DW2G + .5, .07, .62, m.stone), m.stone);
        thr.position.set(0, .035, .31); thr.receiveShadow = true; g.add(thr);
        const thr2 = new THREE.Mesh(panelBox(DW2G + .28, .05, .50, m.stoneD), m.stoneD);
        thr2.position.set(0, .008, .30); g.add(thr2);
      });
    });
  }

  /* ── الأرضية: رخام + شريط زليج محيطي ── */
  function geoFloor(room) {
    const m = geoMats(), b = room.bbox, w = b.x1 - b.x0, d = b.z1 - b.z0;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m.marble);
    scaleUV(fl.geometry, w / m.marble.userData.tile, d / m.marble.userData.tile);
    fl.rotation.x = -ROT; fl.position.set(room.center.x, 0, room.center.z); fl.receiveShadow = true;
    room.group.add(fl);
    const bw = 1.10;                                  // شريط الزليج
    const strip = (sx, sz, x, z) => {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), geoZel(room));
      scaleUV(o.geometry, sx / m.zellige.userData.tile, sz / m.zellige.userData.tile);
      o.rotation.x = -ROT; o.position.set(x, .006, z); room.group.add(o);
    };
    strip(w - .1, bw, room.center.x, b.z0 + bw / 2 + .05);
    strip(w - .1, bw, room.center.x, b.z1 - bw / 2 - .05);
    strip(bw, d - .1 - bw * 2, b.x0 + bw / 2 + .05, room.center.z);
    strip(bw, d - .1 - bw * 2, b.x1 - bw / 2 - .05, room.center.z);
  }

  /* ── السقف: أعمدة خشبية + خانات مطليّة (coffers) ── */
  function geoCeil(room) {
    const m = geoMats(), b = room.bbox, H = room.h;
    const w = b.x1 - b.x0, d = b.z1 - b.z0, nx = 2, nz = 3, BW = .24, BD = .26;
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m.cedar);
    scaleUV(ceil.geometry, w / m.cedar.userData.tile, d / m.cedar.userData.tile);
    ceil.rotation.x = ROT; ceil.position.set(room.center.x, H, room.center.z); room.group.add(ceil);
    const beam = (sx, sz, x, z, y) => {
      const o = new THREE.Mesh(slabBox(sx, BD, sz, m.cedar), m.cedar);
      o.position.set(x, y - BD / 2, z); room.group.add(o); return o;
    };
    for (let i = 0; i <= nx; i++) beam(BW, d, b.x0 + i * w / nx, room.center.z, H);
    for (let j = 0; j <= nz; j++) beam(w, BW, room.center.x, b.z0 + j * d / nz, H - .02);
    /* خانات مطليّة: لوحة وحدة فكل خانة */
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const cw = w / nx - BW, cd = d / nz - BW;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(cw, cd), m.panel);
      p.rotation.x = ROT; p.position.set(b.x0 + (i + .5) * w / nx, H - .012, b.z0 + (j + .5) * d / nz);
      room.group.add(p);
      const cx0 = b.x0 + (i + .5) * w / nx, cz0 = b.z0 + (j + .5) * d / nz;
      [[cw + .06, .06, 0, cd / 2 + .01], [cw + .06, .06, 0, -cd / 2 - .01], [.06, cd + .06, cw / 2 + .01, 0], [.06, cd + .06, -cw / 2 - .01, 0]]
        .forEach(q => {
          const fr = new THREE.Mesh(slabBox(q[0], .055, q[1], m.cedar), m.cedar);
          fr.position.set(cx0 + q[2], H - .03, cz0 + q[3]); room.group.add(fr);
        });
    }
  }

  /* ── القطع: مجسمات حقيقية (لا صورة ملصوقة على كارطونة) ── */
  const geoFab = {};                                // مواد الأقمشة
  function fabricMat(url, tile, opt) {
    const k = url + (opt && opt.side || '');
    if (geoFab[k]) return geoFab[k];
    const m = geoTile(url, tile, Object.assign({ roughness: .92, metalness: .04, side: THREE.DoubleSide }, opt || {}));
    return (geoFab[k] = m);
  }
  function drapeGeo(w, h, folds, amp) {              // قماش متهدّل: شبكة + طيّات
    const nx = 24, ny = 18, pos = [], uv = [], idx = [];
    for (let j = 0; j <= ny; j++) {
      const v = j / ny, y = v * h;
      for (let i = 0; i <= nx; i++) {
        const u = i / nx, x = (u - .5) * w * (1 + .10 * v);
        const f = Math.sin(u * Math.PI * folds + .6) * amp * (.35 + v * .9);
        const z = f + Math.sin(u * Math.PI * 2) * .045 * v;
        const Rb = 2.2, xr = Math.sin(x / Rb) * Rb, zr = (Math.cos(x / Rb) - 1) * Rb;
        pos.push(xr, y, z + zr * .55); uv.push(u, v);
      }
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function uvScale(geo, su, sv) { return scaleUV(geo, su, sv); }
  function jewelModel(g, a) {
    const SIL = new S({ color: 0x9ba1a9, metalness: .85, roughness: .30, envMapIntensity: 1.1 });
    const SIL2 = new S({ color: 0x878d95, metalness: .8, roughness: .40, envMapIntensity: 1.0 });
    const CORAL = new S({ color: 0xbe4a2c, roughness: .42, metalness: .04, envMapIntensity: .5 });
    const AMBER = new S({ color: 0xc2882c, roughness: .28, metalness: .05, envMapIntensity: .8 });
    const CEDAR = fabricMat('assets/tex/geo/cedar.jpg', .35);
    const VEL = fabricMat('assets/tex/geo/velvet.jpg', .16);
    const sp = (r, m, x, y, z) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); o.position.set(x, y, z); g.add(o); return o; };
    const t = a.type;
    if (t === 'fibula') {
      const sh = new THREE.Shape(); sh.moveTo(-.19, 0); sh.lineTo(.19, 0); sh.lineTo(0, .30); sh.closePath();
      const pl = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .016, bevelEnabled: true, bevelSize: .004, bevelThickness: .003, bevelSegments: 2 }), SIL2);
      pl.position.set(0, .01, 0); g.add(pl);
      /* نقش محفور على الوجه: حدود مثلثة، زخارف، وماسة وسطية */
      const [fc, fx] = cv(256, 208), fg = fx.createLinearGradient(0, 0, 0, 208);
      fg.addColorStop(0, '#c9ced6'); fg.addColorStop(.55, '#9aa1ab'); fg.addColorStop(1, '#7e868f');
      fx.fillStyle = fg; fx.fillRect(0, 0, 256, 208);
      fx.strokeStyle = 'rgba(38,42,48,.85)'; fx.lineWidth = 3;
      const tri = (i2) => { fx.beginPath(); fx.moveTo(14 + i2, 196 - i2 * .4); fx.lineTo(242 - i2, 196 - i2 * .4); fx.lineTo(128, 12 + i2 * 1.5); fx.closePath(); fx.stroke(); };
      tri(0); tri(16); tri(32);
      fx.lineWidth = 2; fx.beginPath();
      for (let k = 0; k <= 12; k++) { const zx = 34 + k * 15.7, zy = 182 - (k % 2 ? 9 : 0); k ? fx.lineTo(zx, zy) : fx.moveTo(zx, zy); }
      fx.stroke();
      fx.save(); fx.translate(128, 118); fx.rotate(Math.PI / 4); fx.strokeRect(-26, -26, 52, 52); fx.strokeRect(-15, -15, 30, 30); fx.restore();
      fx.fillStyle = '#a83c22'; fx.beginPath(); fx.arc(128, 118, 9, 0, 6.283); fx.fill();
      fx.fillStyle = 'rgba(38,42,48,.8)';
      [[62, 168], [194, 168], [128, 52], [92, 140], [164, 140]].forEach(q => { fx.beginPath(); fx.arc(q[0], q[1], 4, 0, 6.283); fx.fill(); });
      const ftex = srgb(new THREE.CanvasTexture(fc)); ftex.anisotropy = 4;
      ftex.repeat.set(1 / .38, 1 / .30); ftex.offset.set(.5, 0);
      const face = new THREE.Mesh(new THREE.ShapeGeometry(sh), new S({ map: ftex, metalness: .55, roughness: .42, envMapIntensity: .9 }));
      face.position.set(0, .01, .0215); g.add(face);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.030, .006, 8, 20), SIL);
      ring.position.set(0, .325, .012); g.add(ring);
      sp(.020, CORAL, 0, .10, .026);
      const bar = new THREE.Mesh(panelBox(.40, .035, .030, SIL2), SIL2); bar.position.set(0, .018, .012); g.add(bar);
      [[-.13, .045], [.13, .045], [0, .285]].forEach(p2 => sp(.036, CORAL, p2[0], p2[1], .022));
      [[-.17, .028], [.17, .028]].forEach(p2 => sp(.022, SIL, p2[0], p2[1], .020));
      for (let k = 0; k < 5; k++) {
        const x = -.16 + k * .08;
        const ch = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .035, 6), SIL2); ch.position.set(x, -.018, .012); g.add(ch);
        const coin = new THREE.Mesh(new THREE.CylinderGeometry(.019, .019, .004, 14), SIL);
        coin.rotation.x = ROT; coin.position.set(x, -.048, .012); g.add(coin);
        sp(.008, CORAL, x, -.048, .017);
      }
      return { obj: g, w: .42, h: .32, d: .10, setTexture() {}, clear() {} };
    }
    if (t === 'necklace') {
      const n = 26, R = .155;
      for (let k = 0; k < n; k++) {
        const ang = Math.PI * 2 * k / n, x = Math.cos(ang) * R, z = Math.sin(ang) * R * .55;
        const m = k % 3 === 1 ? CORAL : (k % 3 === 2 ? AMBER : SIL2);
        sp(k % 3 === 0 ? .012 : .017, m, x, .012 + Math.sin(ang * 2) * .006, z);
      }
      const pend = new THREE.Mesh(new THREE.ConeGeometry(.03, .085, 8), SIL); pend.position.set(0, -.03, R * .55); pend.rotation.x = Math.PI; g.add(pend);
      sp(.020, CORAL, 0, -.005, R * .55);
      return { obj: g, w: .36, h: .12, d: .22, setTexture() {}, clear() {} };
    }
    if (t === 'bracelets') {
      [-1, 1].forEach(sd => {
        const b = new THREE.Mesh(new THREE.TorusGeometry(.062, .013, 10, 26), SIL);
        b.rotation.x = ROT; b.position.set(sd * .085, .062, 0); g.add(b);
        for (let k = 0; k < 8; k++) { const ang = Math.PI * 2 * k / 8; const d = new THREE.Mesh(panelBox(.012, .006, .012, SIL2), SIL2); d.position.set(sd * .085 + Math.cos(ang) * .062, .062 + Math.sin(ang) * .062, .014); g.add(d); }
      });
      const bd = new THREE.Mesh(panelBox(.28, .012, .16, VEL), VEL); bd.position.y = .006; g.add(bd);
      return { obj: g, w: .30, h: .14, d: .20, setTexture() {}, clear() {} };
    }
    if (t === 'jbox') {
      const body = new THREE.Mesh(panelBox(.30, .10, .20, CEDAR), CEDAR); body.position.y = .05; g.add(body);
      const vel = new THREE.Mesh(panelBox(.26, .015, .16, VEL), VEL); vel.position.y = .105; g.add(vel);
      const lid = new THREE.Mesh(panelBox(.30, .035, .20, CEDAR), CEDAR); lid.position.set(0, .16, -.10); lid.rotation.x = -.95; g.add(lid);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(c2 => {
        const br = new THREE.Mesh(panelBox(.022, .10, .022, geoMats().trim), geoMats().trim);
        br.position.set(c2[0] * .142, .05, c2[1] * .092); g.add(br);
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.018, .004, 8, 16), SIL); ring.rotation.x = ROT; ring.position.set(.03, .118, .01); g.add(ring);
      return { obj: g, w: .32, h: .24, d: .22, setTexture() {}, clear() {} };
    }
    const band = new THREE.Mesh(new THREE.TorusGeometry(.15, .010, 8, 30, Math.PI * 1.15), SIL);
    band.rotation.set(ROT, 0, Math.PI * .925); band.position.y = .10; g.add(band);
    for (let k = 0; k < 7; k++) {
      const ang = Math.PI * .08 + k * (Math.PI * 1.0 / 6), x = Math.cos(ang) * .15, y = .10 + Math.sin(ang) * .15;
      if (k % 2 === 0) sp(.020, CORAL, x, y, .012); else sp(.011, SIL2, x, y, .012);
      const pd = new THREE.Mesh(new THREE.ConeGeometry(.012, .05, 6), SIL); pd.position.set(x, y - .045, .012); pd.rotation.x = Math.PI; g.add(pd);
    }
    return { obj: g, w: .32, h: .26, d: .08, setTexture() {}, clear() {} };
  }
  function garmentModel(g, a) {
    const t = a.type, trimM = geoMats().trim;
    const P2v = (x, y) => new THREE.Vector2(x, y);
    if (t === 'kaftan' || t === 'djellaba') {
      const dj = t === 'djellaba';
      const fab = dj ? fabricMat('assets/tex/geo/wool.jpg', .26, { color: 0xd6c9ae }) : fabricMat('assets/tex/geo/brocade.jpg', .22);
      const tl = fab.userData.tile || .3, ZS = .62;
      const H = dj ? 1.58 : 1.50;
      const skirt = dj
        ? [[.330, 0], [.335, .10], [.320, .36], [.292, .62], [.262, .86]]
        : [[.345, 0], [.350, .10], [.336, .34], [.306, .60], [.272, .84]];
      const torso = dj
        ? [[.258, .82], [.262, .98], [.252, 1.12], [.244, 1.24], [.238, 1.30]]
        : [[.268, .82], [.272, .98], [.262, 1.12], [.252, 1.24], [.246, 1.30]];
      const mkLathe = (prof, seg) => {
        const geo = new THREE.LatheGeometry(prof.map(p => P2v(p[0], p[1])), seg);
        uvScale(geo, 2 * Math.PI * .28 / tl, H / tl);
        const o = new THREE.Mesh(geo, fab); o.scale.z = ZS; o.castShadow = true; g.add(o); return o;
      };
      const irr = (m0, k) => {
        const pa = m0.geometry.attributes.position;
        for (let i = 0; i < pa.count; i++) {
          const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i) / ZS;
          const th = Math.atan2(z, x), r = Math.hypot(x, z);
          if (r < .001) continue;
          const f = 1 + k * Math.sin(th * 8 + .7) * Math.min(1, (1.30 - y) / .9) + k * .45 * Math.sin(th * 3 + .4);
          pa.setXYZ(i, Math.cos(th) * r * f, y, Math.sin(th) * r * f * ZS);
        }
        pa.needsUpdate = true; m0.geometry.computeVertexNormals();
      };
      irr(mkLathe(skirt, 64), .055); irr(mkLathe(torso, 64), .028);
      /* الكتاف: قبة مفلطحة كتعطي خط الكتف */
      const shg = new THREE.SphereGeometry(.272, 36, 18, 0, Math.PI * 2, 0, Math.PI * .55);
      uvScale(shg, 2 * Math.PI * .27 / tl, .18 / tl);
      const sho = new THREE.Mesh(shg, fab);
      if (dj) { sho.scale.set(1.22, .30, ZS); sho.position.y = 1.232; } else { sho.scale.set(1.06, .40, ZS); sho.position.y = 1.262; }
      g.add(sho);
      /* الرقبة */
      const ng = new THREE.CylinderGeometry(.076, .086, .12, 20);
      uvScale(ng, 2 * Math.PI * .08 / tl, .12 / tl);
      const nk = new THREE.Mesh(ng, fab); nk.position.y = 1.37; nk.scale.z = ZS; g.add(nk);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(.070, 20), new S({ color: 0x120d08, roughness: 1 }));
      hole.rotation.x = -ROT; hole.position.y = 1.432; g.add(hole);
      const neck = new THREE.Mesh(new THREE.TorusGeometry(.079, .016, 8, 24), trimM);
      neck.position.y = 1.430; neck.rotation.x = ROT; neck.scale.z = ZS; g.add(neck);
      /* الأكمام: كتخرج على جنب الجسم وكتطيح */
      [-1, 1].forEach(sd => {
        const L = dj ? .68 : .62;
        const ag = new THREE.CylinderGeometry(.084, .112, L, 16);
        uvScale(ag, 2 * Math.PI * .098 / tl, L / tl);
        const arm = new THREE.Mesh(ag, fab);
        arm.position.set(sd * .305, 1.30 - L / 2, .012);
        arm.rotation.z = sd * .21; arm.rotation.x = .04; g.add(arm);
        const cg = new THREE.TorusGeometry(.108, .013, 8, 20);
        const cuff = new THREE.Mesh(cg, trimM);
        cuff.position.set(sd * (.305 + L * .21 * .5), 1.30 - L + .01, .015);
        cuff.rotation.x = ROT; cuff.rotation.z = sd * .21; g.add(cuff);
      });
      /* الفتحة الأمامية المطرزة: كتتبع سطح القماش */
      const rAt = (prof, y) => {
        for (let k = 0; k < prof.length - 1; k++) {
          const a = prof[k], b = prof[k + 1];
          if (y >= a[1] && y <= b[1]) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1] || 1);
        }
        return prof[prof.length - 1][0];
      };
      const pts = [];
      for (let k = 0; k <= 12; k++) {
        const y = .06 + k * (1.26 - .06) / 12;
        const r = y > .84 ? rAt(torso, y) : rAt(skirt, y);
        pts.push(V3(0, y, r * ZS + .008));
      }
      const seam = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 26, .016, 6), trimM);
      g.add(seam);
      /* V عند الرقبة */
      [-1, 1].forEach(sd => {
        const v = new THREE.Mesh(panelBox(.022, .12, .02, trimM), trimM);
        v.position.set(sd * .042, 1.27, .150); v.rotation.z = sd * .40; g.add(v);
      });
      if (dj) {                                     /* طوق مانداري واقف بدل القب */
        const col = new THREE.Mesh(new THREE.CylinderGeometry(.094, .106, .115, 22, 1, true), fab);
        col.position.set(0, 1.330, -.004); col.scale.z = ZS * 1.06; g.add(col);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(.096, .0095, 6, 24), trimM);
        rim.position.y = 1.388; rim.rotation.x = ROT; rim.scale.z = ZS; g.add(rim);
      }
      const hem = new THREE.Mesh(new THREE.TorusGeometry(dj ? .332 : .347, .014, 6, 44), trimM);
      hem.position.y = .012; hem.rotation.x = ROT; hem.scale.z = ZS; g.add(hem);
      return { obj: g, w: .78, h: H, d: .58, setTexture() {}, clear() {} };
    }
    if (t === 'haik') {
      const fab = fabricMat('assets/tex/geo/haik.jpg', .38);
      const tl = fab.userData.tile || .38;
      const g1 = drapeGeo(1.20, 1.62, 6, .145); uvScale(g1, 1.16 / tl, 1.62 / tl);
      const cl = new THREE.Mesh(g1, fab); cl.position.set(0, .18, 0); cl.castShadow = true; g.add(cl);
      const g2 = drapeGeo(.74, 1.30, 5, .105); uvScale(g2, .72 / tl, 1.30 / tl);
      const cl2 = new THREE.Mesh(g2, fab); cl2.position.set(.14, .50, .14); cl2.rotation.y = .42; g.add(cl2);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 1.30, 10), trimM);
      rod.rotation.z = ROT; rod.position.y = 1.86; g.add(rod);
      [-1, 1].forEach(sd => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(.035, .045, 1.90, 10), MAT.wood);
        p.position.set(sd * .58, .95, 0); g.add(p);
      });
      const base = new THREE.Mesh(panelBox(1.30, .07, .46, geoMats().stone), geoMats().stone);
      base.position.y = .035; g.add(base);
      return { obj: g, w: 1.36, h: 1.95, d: .60, setTexture() {}, clear() {} };
    }
    if (t === 'belt') {
      const vel = fabricMat('assets/tex/geo/velvet.jpg', .16);
      [[.26, .02], [.235, .075], [.21, .13]].forEach((r, i) => {
        const o = new THREE.Mesh(new THREE.TorusGeometry(r[0], .038, 10, 34), vel);
        o.rotation.x = ROT; o.position.y = r[1]; g.add(o);
      });
      const bk = new THREE.Mesh(panelBox(.14, .10, .05, trimM), trimM); bk.position.set(0, .075, .245); g.add(bk);
      return { obj: g, w: .60, h: .22, d: .60, setTexture() {}, clear() {} };
    }
    if (t === 'babouches') {
      const lea = fabricMat('assets/tex/geo/leather.jpg', .14);
      [-1, 1].forEach((sd, i) => {
        const p = new THREE.Group(); p.position.set(sd * .17, 0, i * .03); p.rotation.y = sd * .16; g.add(p);
        const hg = new THREE.SphereGeometry(.10, 18, 12); uvScale(hg, 2.2, 2.2);
        const heel = new THREE.Mesh(hg, lea);
        heel.scale.set(1, .62, 1.9); heel.position.set(0, .062, -.02); p.add(heel);
        const tg = new THREE.ConeGeometry(.075, .26, 12); uvScale(tg, 2, 2);
        const toe = new THREE.Mesh(tg, lea);
        toe.rotation.x = ROT + .18; toe.position.set(0, .058, .20); p.add(toe);
        const sole = new THREE.Mesh(panelBox(.20, .018, .40, geoMats().stoneD), geoMats().stoneD);
        sole.position.set(0, .012, .06); p.add(sole);
        const band = new THREE.Mesh(new THREE.TorusGeometry(.098, .012, 6, 16, Math.PI), trimM);
        band.rotation.set(ROT, 0, 0); band.position.set(0, .075, -.01); p.add(band);
      });
      return { obj: g, w: .60, h: .18, d: .48, setTexture() {}, clear() {} };
    }
    return pictureModel(g);
  }

  /* ── قاعدة عرض: بلاطة رخام + عمود نحاس ── */
  function geoPlinth(room, x, z, yaw, w, h, d) {
    const m = geoMats(), g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = yaw; room.group.add(g);
    const body = new THREE.Mesh(panelBox(w, h, d, m.stone, 1.4), m.stone);
    body.position.y = h / 2; body.receiveShadow = true; g.add(body);
    const cap = new THREE.Mesh(panelBox(w + .07, .045, d + .07, m.marble), m.marble);
    cap.position.y = h + .0225; g.add(cap);
    const base = new THREE.Mesh(panelBox(w + .09, .05, d + .09, m.stoneD), m.stoneD);
    base.position.y = .025; g.add(base);
    return g;
  }

  /* ── مصطبة منحوتة: رجلين مزخرفين + وسادة + شريط زليج ── */
  function geoBench(room, x, z, yaw, len, cushCol) {
    const m = geoMats(), g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = yaw; room.group.add(g);
    const seat = new THREE.Mesh(panelBox(len, .09, .46, m.stone, 1.5), m.stone);
    seat.position.y = .40; seat.receiveShadow = true; g.add(seat);
    const cush = mesh(unitBox, new S({ color: cushCol || 0x5a2e22, roughness: .96, metalness: 0, envMapIntensity: .14 }), 0, .482, 0, g);
    cush.scale.set(len - .14, .075, .40); cush.receiveShadow = true;
    mesh(unitBox, m.trim, 0, .448, .232, g).scale.set(len - .06, .014, .012);
    const inl = new THREE.Mesh(panelBox(len - .34, .17, .02, geoZel(room)), geoZel(room));
    inl.position.set(0, .245, .222); g.add(inl);
    [-1, 1].forEach(sd => {
      const leg = new THREE.Mesh(panelBox(.10, .36, .40, m.carved), m.carved);
      leg.position.set(sd * (len / 2 - .15), .18, 0); leg.receiveShadow = true; g.add(leg);
      mesh(unitBox, m.stoneD, sd * (len / 2 - .15), .025, 0, g).scale.set(.16, .05, .46);
    });
    mesh(unitBox, fabricMat('assets/tex/geo/cedar.jpg', .8), 0, .13, 0, g).scale.set(len - .30, .05, .06);
    return g;
  }
  /* ── تأثيث القاعة: القطع، اللافتات، الأضواء ── */
  const litPlaques = [];
  function geoRug(room, w, d) {
    const c = room.center;
    const rugT = new THREE.TextureLoader().load(TEX('assets/tex/geo/rug.jpg'), t => { srgb(t); t.anisotropy = weak ? 4 : 8; });
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new S({ map: rugT, roughness: .97, metalness: 0, envMapIntensity: .18 }));
    rug.rotation.x = -ROT; rug.position.set(c.x, .016, c.z - .1); rug.receiveShadow = true; room.group.add(rug);
  }
  function geoGroupCase(room, x, z, list, yaw) {        // فيترين عريض: 3 قطع مجموعين
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw || 0; room.group.add(g);
    const woodM = fabricMat('assets/tex/geo/cedar.jpg', .55); woodM.color = new THREE.Color(0x5a3a24); woodM.roughness = .52;
    const deckM = new S({ color: 0x14100d, roughness: .5, metalness: .1 });
    const vel = new S({ color: 0x16342a, roughness: .88, metalness: 0, envMapIntensity: .12 });
    const W = 1.95, D = 1.05;
    const body = mesh(unitBox, woodM, 0, .44, 0, g); body.scale.set(W, .88, D);
    [-1, 1].forEach(sx => { mesh(unitBox, MAT.brass, sx * (W / 2 - .02), .44, 0, g).scale.set(.035, .88, D + .01); });
    mesh(unitBox, MAT.brass, 0, .90, 0, g).scale.set(W + .06, .035, D + .06);
    mesh(unitBox, MAT.brass, 0, .05, 0, g).scale.set(W + .05, .04, D + .05);
    const deck = mesh(unitBox, vel, 0, .925, 0, g); deck.scale.set(W - .10, .03, D - .10);
    const glass = mesh(unitBox, MAT.glass, 0, 1.48, 0, g); glass.scale.set(W - .08, .98, D - .08);
    [-1, 1].forEach(sx => [-1, 1].forEach(sz => {
      mesh(cached('cp', () => new THREE.CylinderGeometry(.021, .021, 1.04, 8)), MAT.brass, sx * (W / 2 - .05), 1.47, sz * (D / 2 - .05), g);
    }));
    mesh(unitBox, deckM, 0, 1.99, 0, g).scale.set(W + .04, .05, D + .04);
    const lampM = new THREE.MeshBasicMaterial({ color: 0xffcf94 });
    mesh(unitBox, lampM, 0, 1.945, 0, g).scale.set(W * .54, .012, D * .40);
    mesh(unitBox, woodM, 0, 1.978, 0, g).scale.set(W * .58, .03, D * .44);
    const l1 = new THREE.PointLight(0xffd9a6, .85, 2.6, 2); l1.position.set(-W * .22, 1.84, 0); g.add(l1);
    const l2 = new THREE.PointLight(0xffd9a6, .85, 2.6, 2); l2.position.set(W * .22, 1.84, 0); g.add(l2);
    list.forEach((it, i) => {
      const px = (i - (list.length - 1) / 2) * (W / (list.length + .2));
      if (it.type === 'necklace') {
        const bustM = fabricMat('assets/tex/geo/velvet.jpg', .14); bustM.color = new THREE.Color(0x6e1b1e);
        const bust = new THREE.Mesh(new THREE.CylinderGeometry(.082, .115, .26, 20), bustM);
        bust.position.set(px, 1.08, 0); bust.scale.z = .72; g.add(bust);
        const nk = new THREE.Mesh(new THREE.SphereGeometry(.084, 18, 12), bustM);
        nk.position.set(px, 1.215, 0); nk.scale.set(1, .5, .72); g.add(nk);
        const pa = placeArtifact(room, it, g, V3(px, 1.26, 0), 0, 1.85, { hero: true });
        if (pa) pa.labelWorldY = 2.30;
      } else {
        const pa = placeArtifact(room, it, g, V3(px, .950, 0), 0, 1.90, {});
        if (pa) pa.labelWorldY = 2.30;
      }
      const pq = plaque(it, g, px, .60, D / 2 + .006, 0, 0, .42);
      pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x, z });
    });
    addObstacle(room, x - W / 2 - .18, x + W / 2 + .18, z - D / 2 - .18, z + D / 2 + .18);
  }
  function geoFurnishJewelry(room) {
    const m = geoMats(), c = room.center, b = room.bbox, items = room.items.slice();
    const take = t => { const a = items.find(q => q.type === t && !q.__used); if (a) a.__used = true; return a; };
    const grp = [take('fibula'), take('necklace'), take('bracelets')].filter(Boolean);
    if (grp.length) geoGroupCase(room, c.x, c.z - 1.85, grp, 0);
    const dm = take('diadem');
    if (dm) {
      const pa = placeArtifact(room, dm, room.group, V3(b.x0 + .20, 1.24, c.z + .55), ROT, 1.75, { hero: true });
      if (pa) pa.labelWorldY = 2.55;
      const pq = plaque(dm, room.group, b.x0 + .14, .95, c.z + 1.64, 0, 0, .42);
      pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x: b.x0 + .3, z: c.z + .55 });
    }
    const bx = take('jbox');
    if (bx) {
      const ph0 = .84, pl = geoPlinth(room, b.x0 + .50, c.z + 2.10, 0, .54, ph0, .54);
      const pa = placeArtifact(room, bx, pl, V3(0, ph0 + .01, 0), ROT * .5, 1.80, {});
      if (pa) pa.labelWorldY = ph0 + .90;
      const pq = plaque(bx, pl, 0, ph0 * .55, .276, 0, 0, .40);
      pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x: b.x0 + .50, z: c.z + 2.10 });
      addObstacle(room, b.x0 + .10, b.x0 + .90, c.z + 1.70, c.z + 2.50);
    }
    items.forEach(a => { delete a.__used; });
    geoBench(room, b.x1 - .26, c.z - .9, -ROT, 1.7, 0x1e4034);
    addObstacle(room, b.x1 - .48, b.x1, c.z - 1.75, c.z - .05);
  }
  /* ── المخطوطات: كرسي القراءة، المحبرة، والمجلّد ── */
  function msModel(g, a) {
    const CEDAR = fabricMat('assets/tex/geo/cedar.jpg', .42);
    const LEATHER = new S({ color: 0x4a1a14, roughness: .58, metalness: .05, envMapIntensity: .35 });
    const LEATHER2 = new S({ color: 0x2b1710, roughness: .64, metalness: .04, envMapIntensity: .3 });
    const PAPER = new S({ color: 0xefe3c4, roughness: .94, metalness: 0, envMapIntensity: .16 });
    const PAGE = new S({ color: 0xf6efdc, roughness: .90, metalness: 0, envMapIntensity: .18 });
    const REED = new S({ color: 0xc2a06a, roughness: .82, metalness: .02, envMapIntensity: .2 });
    const GD = MAT.gold, BR = MAT.brass;
    const t = a.type;
    if (t === 'msopen') {                              // مخطوطة مفتوحة على كرسي القراءة
      [[-.15], [.15]].forEach(zz => {
        [-1, 1].forEach(sd => {
          const b = mesh(unitBox, CEDAR, 0, .135, zz[0], g);
          b.scale.set(.50, .020, .046); b.rotation.z = sd * .58;
        });
      });
      mesh(unitBox, CEDAR, 0, .026, 0, g).scale.set(.46, .022, .34);
      mesh(unitBox, LEATHER, 0, .258, 0, g).scale.set(.42, .014, .32);
      mesh(unitBox, PAPER, 0, .270, 0, g).scale.set(.405, .014, .305);
      [-1, 1].forEach(sd => {
        const pg = new THREE.Group(); pg.position.set(0, .292, 0); pg.rotation.z = -sd * .10; g.add(pg);
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(.202, .272), PAGE);
        pl.rotation.x = -ROT; pl.position.set(sd * .101, 0, 0); pg.add(pl);
        const edge = mesh(unitBox, PAPER, sd * .204, -.009, 0, pg); edge.scale.set(.007, .013, .272);
        const gd = mesh(unitBox, GD, sd * .2075, -.008, 0, pg); gd.scale.set(.003, .015, .272);
      });
      mesh(unitBox, LEATHER2, 0, .274, 0, g).scale.set(.012, .020, .318);
      return { obj: g, w: .44, h: .30, d: .34,
        setTexture(t2) { PAGE.map = t2; PAGE.color.set(0xffffff); PAGE.needsUpdate = true; },
        clear() { PAGE.map = null; PAGE.color.set(0xf6efdc); PAGE.needsUpdate = true; } };
    }
    if (t === 'codex') {                               // مجلّد جلدي مذهّب
      mesh(unitBox, LEATHER, 0, .030, 0, g).scale.set(.245, .058, .335);
      mesh(unitBox, PAPER, .012, .030, 0, g).scale.set(.226, .048, .318);
      const fr = (w, d, x, z) => { const o = mesh(unitBox, GD, x, .0595, z, g); o.scale.set(w, .004, d); };
      fr(.196, .005, 0, .150); fr(.196, .005, 0, -.150); fr(.005, .300, -.098, 0); fr(.005, .300, .098, 0);
      fr(.150, .004, 0, .128); fr(.150, .004, 0, -.128);
      const med = mesh(cached('cdm1', () => new THREE.TorusGeometry(.042, .0045, 6, 22)), GD, 0, .0605, 0, g); med.rotation.x = ROT;
      const med2 = mesh(cached('cdm2', () => new THREE.OctahedronGeometry(.026)), GD, 0, .0615, 0, g); med2.scale.y = .28;
      [-1, 1].forEach(sd => {
        const cr = mesh(cached('cdm3', () => new THREE.TorusGeometry(.016, .003, 5, 14)), GD, sd * .118, .0605, .078, g); cr.rotation.x = ROT;
      });
      for (let k = 0; k < 4; k++) mesh(unitBox, LEATHER2, -.124, .030, -.105 + k * .070, g).scale.set(.006, .062, .012);
      return { obj: g, w: .27, h: .08, d: .35, setTexture() {}, clear() {} };
    }
    /* qalam: محبرة نحاسية + قصبات القلم + قنينة حبر */
    const tray = mesh(cached('qm1', () => new THREE.CylinderGeometry(.170, .158, .014, 34)), BR, 0, .007, 0, g);
    const rim = mesh(cached('qm2', () => new THREE.TorusGeometry(.168, .006, 6, 34)), BR, 0, .014, 0, g); rim.rotation.x = ROT;
    const body = mesh(cached('qm3', () => new THREE.SphereGeometry(.062, 22, 14)), BR, -.062, .058, .012, g); body.scale.y = .74;
    mesh(cached('qm4', () => new THREE.CylinderGeometry(.030, .042, .026, 18)), BR, -.062, .104, .012, g);
    const lid = mesh(cached('qm5', () => new THREE.SphereGeometry(.038, 18, 10, 0, 6.283, 0, ROT)), BR, -.062, .118, .012, g);
    mesh(cached('qm6', () => new THREE.SphereGeometry(.010, 10, 8)), BR, -.062, .140, .012, g);
    mesh(cached('qm7', () => new THREE.CylinderGeometry(.042, .036, .090, 18)), BR, .052, .050, -.030, g);
    for (let k = 0; k < 7; k++) {
      const ang = k * .92, r = .020 + (k % 3) * .005;
      const pn = mesh(cached('qm8', () => new THREE.CylinderGeometry(.0034, .0022, .30, 6)), REED, .052 + Math.cos(ang) * r, .150, -.030 + Math.sin(ang) * r, g);
      pn.rotation.set(Math.sin(ang) * .14, 0, -Math.cos(ang) * .14);
    }
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(.030, .032, .072, 16), MAT.glass); gl.position.set(.118, .050, .075); g.add(gl);
    mesh(cached('qm9', () => new THREE.CylinderGeometry(.026, .028, .040, 16)), new S({ color: 0x1b0f08, roughness: .22, metalness: .1 }), .118, .034, .075, g);
    mesh(cached('qma', () => new THREE.CylinderGeometry(.011, .013, .016, 10)), MAT.brass, .118, .092, .075, g);
    return { obj: g, w: .37, h: .32, d: .37, setTexture() {}, clear() {} };
  }

  /* ── قطعة حقيقية: طبعة ورقية مؤطّرة على الحيط (ما صنعناهاش، كنعرضو تصويرها) ── */
  function geoDocPrint(room, a, x, z, yaw, s) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; room.group.add(g);
    const pa = placeArtifact(room, a, g, V3(0, 1.54, 0), 0, s || 1.15, { hung: true });
    if (pa) pa.labelWorldY = 2.52;
    const pq = plaque(a, g, 0, 1.06, .06, 0, 0, .52);
    pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x, z });
    const arm = mesh(cached('dp1', () => new THREE.CylinderGeometry(.011, .011, .17, 6)), MAT.brass, 0, 2.24, .085, g);
    arm.rotation.x = .52;
    const sh = mesh(cached('dp2', () => new THREE.CylinderGeometry(.052, .072, .052, 14, 1, true)), MAT.brass, 0, 2.16, .165, g);
    const pl = new THREE.PointLight(0xffc98a, .55, 2.7, 2); pl.position.set(0, 2.10, .30); g.add(pl);
    return pa;
  }
  function geoFurnishManuscripts(room) {
    const m = geoMats(), c = room.center, b = room.bbox, items = room.items.slice();
    const used = new Set();
    const take = t => { const a = items.find(q => q.type === t && !used.has(q)); if (a) used.add(a); return a; };

    /* 1) طاولة القراءة فـ الوسط: المخطوطة المفتوحة + المحبرة */
    const tx = c.x - .30, tz = c.z - .70;
    const tbl = new THREE.Group(); tbl.position.set(tx, 0, tz); room.group.add(tbl);
    const cedarD = geoTile('assets/tex/geo/cedar.jpg', 1.5, { color: 0x9a6e44, roughness: .60, metalness: .03, envMapIntensity: .3 });
    mesh(unitBox, cedarD, 0, .775, 0, tbl).scale.set(1.55, .055, .92);
    mesh(unitBox, cedarD, 0, .715, 0, tbl).scale.set(1.40, .075, .80);
    [[-.66, -.34], [.66, -.34], [-.66, .34], [.66, .34]].forEach(p => {
      mesh(unitBox, cedarD, p[0], .37, p[1], tbl).scale.set(.075, .74, .075);
    });
    [-1, 1].forEach(sd => mesh(unitBox, m.trim, sd * .778, .778, 0, tbl).scale.set(.012, .014, .92));
    addObstacle(room, tx - .82, tx + .82, tz - .50, tz + .50);

    const op = take('msopen');
    if (op) {
      const pa = placeArtifact(room, op, tbl, V3(-.14, .808, -.02), .06, 1.12, { hero: true });
      if (pa) pa.labelWorldY = 1.92;
      const pq = plaque(op, tbl, -.20, .808, .335, -ROT, 0, .26);
      pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x: tx, z: tz });
    }
    const qa = take('qalam');
    if (qa) {
      const pa = placeArtifact(room, qa, tbl, V3(.52, .812, .12), -.35, 1, {});
      if (pa) pa.labelWorldY = 1.62;
      const pq = plaque(qa, tbl, .52, .808, .375, -ROT, 0, .23);
      pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x: tx, z: tz });
    }

    /* مصطبة حجرية قبالة الطاولة */
    geoBench(room, tx, c.z + .78, Math.PI, 1.30, 0x4a2430);
    addObstacle(room, tx - .70, tx + .70, c.z + .54, c.z + 1.02);

    /* 2) رفوف الأرز على الحيط الشمالي: مجلدات مرصوفة */
    const shx = c.x + .10, shz = b.z0 + .20, SW = 4.35, SD = .40;
    const sh = new THREE.Group(); sh.position.set(shx, 0, shz); room.group.add(sh);
    const cedarD2 = geoTile('assets/tex/geo/cedar.jpg', 1.5, { color: 0x8a6040, roughness: .62, metalness: .03, envMapIntensity: .28 });
    const backM = new S({ color: 0x201a14, roughness: .94, metalness: .02, envMapIntensity: .08 });
    mesh(unitBox, backM, 0, .72, 0, sh).scale.set(SW, 1.44, .035);
    [-1, 1].forEach(sd => mesh(unitBox, cedarD2, sd * (SW / 2 - .026), .72, SD / 2, sh).scale.set(.052, 1.44, SD));
    [0, 1, 2].forEach(l => mesh(unitBox, cedarD2, 0, .05 + l * .58, SD / 2, sh).scale.set(SW, .042, SD));
    mesh(unitBox, cedarD2, 0, 1.42, SD / 2, sh).scale.set(SW, .05, SD + .03);
    /* مكتبة عالم: كتب متفاوتة، مائلة، أكوام أفقية، لفائف — instanced باش ما يثقلش */
    [-1.45, 0, 1.45].forEach(dx => mesh(unitBox, cedarD2, dx, .72, SD / 2, sh).scale.set(.04, 1.44, SD - .04));
    mesh(unitBox, m.trim, 0, 1.452, SD / 2 + .02, sh).scale.set(SW - .1, .016, .02);
    const BK = [], BD2 = [], SC = [];
    const spineCols = [0x5a2418, 0x6e3a1e, 0x2e4034, 0x24344e, 0x7a5a24, 0x4a1e2e, 0x8a6a3a, 0x3a2a1a, 0x64281e, 0x1e3438];
    for (let l = 0; l < 2; l++) {
      const y0 = .071 + l * .58;
      let x = -SW / 2 + .10;
      while (x < SW / 2 - .18) {
        const r = rnd();
        if (Math.abs(x + 1.45) < .09 || Math.abs(x) < .09 || Math.abs(x - 1.45) < .09) { x += .10; continue; }
        if (r > .93) {                                   // كوم أفقي
          const n2 = 2 + Math.floor(rnd() * 3); let sy = y0;
          for (let q = 0; q < n2; q++) {
            const th = .032 + rnd() * .018;
            BK.push({ x: x + .15, y: sy + th / 2, z: .20, sx: .29 - q * .02, sy: th, sz: .23, rz: 0, ry: (rnd() - .5) * .12, col: spineCols[Math.floor(rnd() * spineCols.length)] });
            sy += th + .002;
          }
          x += .36; continue;
        }
        if (r > .885) { x += .07 + rnd() * .08; continue; }   // فراغ
        const bw = .034 + rnd() * .05, bh = .27 + rnd() * .17, bd = .23 + rnd() * .09;
        const lean = rnd() > .88 ? (rnd() > .5 ? 1 : -1) * (.08 + rnd() * .07) : 0;
        const col = spineCols[Math.floor(rnd() * spineCols.length)];
        BK.push({ x: x + bw / 2, y: y0 + bh / 2 - Math.abs(lean) * .04, z: .385 - bd / 2, sx: bw, sy: bh, sz: bd, rz: lean, ry: 0, col });
        if (rnd() > .35) [.78, .52, .26].forEach(f => {
          if (f < .4 && rnd() > .5) return;
          BD2.push({ x: x + bw / 2 - Math.sin(lean) * bh * (f - .5), y: y0 + bh * f, z: .387, sx: bw * .84, sy: .006, sz: .004, rz: lean });
        });
        x += bw + .006 + Math.abs(lean) * .10;
      }
    }
    /* الرف العلوي: لفائف مخطوطات + كتب صغيرة */
    for (let x = -SW / 2 + .28; x < SW / 2 - .3; x += .78) {
      if (rnd() > .82) continue;
      [[0, 0], [.085, 0], [.042, .072]].forEach(o => SC.push({ x: x + o[0], y: 1.262 + o[1], z: .20 }));
      const bw = .04 + rnd() * .03, bh = .15 + rnd() * .035;
      BK.push({ x: x + .30, y: 1.231 + bh / 2, z: .27, sx: bw, sy: bh, sz: .20, rz: 0, ry: 0, col: spineCols[Math.floor(rnd() * spineCols.length)] });
      BK.push({ x: x + .30 + bw + .008, y: 1.231 + bh / 2 - .008, z: .27, sx: bw * .85, sy: bh - .016, sz: .20, rz: .05, ry: 0, col: spineCols[Math.floor(rnd() * spineCols.length)] });
    }
    const dummy = new THREE.Object3D(), tmpC = new THREE.Color();
    const bookIM = new THREE.InstancedMesh(unitBox, new S({ roughness: .64, metalness: .03, envMapIntensity: .25 }), BK.length);
    BK.forEach((q, i) => {
      dummy.position.set(q.x, q.y, q.z); dummy.rotation.set(0, q.ry || 0, q.rz || 0); dummy.scale.set(q.sx, q.sy, q.sz);
      dummy.updateMatrix(); bookIM.setMatrixAt(i, dummy.matrix); bookIM.setColorAt(i, tmpC.setHex(q.col));
    });
    bookIM.receiveShadow = true; sh.add(bookIM);
    const bandIM = new THREE.InstancedMesh(unitBox, MAT.gold, BD2.length);
    BD2.forEach((q, i) => {
      dummy.position.set(q.x, q.y, q.z); dummy.rotation.set(0, 0, q.rz || 0); dummy.scale.set(q.sx, q.sy, q.sz);
      dummy.updateMatrix(); bandIM.setMatrixAt(i, dummy.matrix);
    });
    sh.add(bandIM);
    const scrollIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(.034, .034, .42, 12),
      new S({ color: 0xe6d7b4, roughness: .92, metalness: 0, envMapIntensity: .15 }), SC.length);
    SC.forEach((q, i) => {
      dummy.position.set(q.x, q.y, q.z); dummy.rotation.set(0, 0, ROT); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); scrollIM.setMatrixAt(i, dummy.matrix);
    });
    sh.add(scrollIM);
    for (let s2 = 0; s2 < 4; s2++) {
      const mt = new S({ color: [0x5a2418, 0x2e4034, 0x7a5a24, 0x24344e][s2], roughness: .68, metalness: .03 });
      const st = mesh(unitBox, mt, -SW / 2 + .62 + (s2 % 2) * .02, 1.482 + s2 * .038, SD / 2 + .02, sh);
      st.scale.set(.30 - s2 * .022, .036, .24); st.rotation.y = (s2 - 1.5) * .03;
    }
    /* سلم مكتبة مائل على اليمين */
    const lad = new THREE.Group(); lad.position.set(1.78, 0, SD + .30); lad.rotation.x = -.16; sh.add(lad);
    [-1, 1].forEach(sd => mesh(unitBox, cedarD2, sd * .21, .78, 0, lad).scale.set(.045, 1.56, .03));
    for (let q = 0; q < 5; q++) mesh(unitBox, cedarD2, 0, .24 + q * .29, 0, lad).scale.set(.42, .035, .028);
    /* مجلد مذهّب مفتوح على حامل صغير فوق الرف */
    addObstacle(room, shx - SW / 2, shx + SW / 2, shz - .05, shz + SD + .10);

    /* 3) المجلّد فـ المحراب الشرقي */
    const cx = take('codex');
    if (cx) {
      const cd = new THREE.Group(); cd.position.set(b.x1 - .135, 1.10, c.z + .55); cd.rotation.set(-.22, -ROT, 0); room.group.add(cd);
      const pa = placeArtifact(room, cx, cd, V3(0, 0, 0), 0, 1.38, { hero: true });
      const cl = new THREE.PointLight(0xffc27a, .62, 1.7, 2); cl.position.set(b.x1 - .30, 1.52, c.z + .55); room.group.add(cl);
      if (pa) pa.labelWorldY = 1.95;
      const pq = plaque(cx, room.group, b.x1 - .075, .92, c.z + 1.72, 0, -ROT, .40);
      pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x: b.x1 - .2, z: c.z + .55 });
    }

    /* 4) القطع الحقيقية: طبوع مؤطّرة على الحيط الجنوبي */
    const rest = items.filter(q => !used.has(q) && q.type === 'picture');
    rest.slice(0, 2).forEach((a, i) => geoDocPrint(room, a, i ? c.x + 1.9 : c.x - 1.9, b.z1 - .03, Math.PI, 1.15));

    /* ضو: قنديل معلّق فوق الطاولة + القناديل */
    const cord = mesh(cached('pd1', () => new THREE.CylinderGeometry(.006, .006, 1.9, 6)), MAT.brass, tx, 3.30, tz, room.group);
    const shd = mesh(cached('pd2', () => new THREE.ConeGeometry(.235, .19, 18, 1, true)), MAT.brass, tx, 2.24, tz, room.group);
    mesh(cached('pd3', () => new THREE.SphereGeometry(.030, 10, 8)), MAT.brass, tx, 2.12, tz, room.group);
    const pl = new THREE.PointLight(0xffb877, .42, 4.6, 2); pl.position.set(tx, 2.02, tz); room.group.add(pl);
    if (!weak) { pl.castShadow = true; pl.shadow.mapSize.set(512, 512); pl.shadow.bias = -.004; pl.shadow.camera.far = 7; }
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0), new THREE.MeshBasicMaterial({ map: poolTex, color: 0xffb877, transparent: true, opacity: .26, depthWrite: false, blending: THREE.AdditiveBlending }));
    pool.rotation.x = -ROT; pool.position.set(tx, .022, tz); room.group.add(pool);

    room.lanterns.forEach((L, i) => {
      const p2 = new THREE.PointLight(0xffa756, (GEOSPEC[room.key] && GEOSPEC[room.key].li) || 1.45, (GEOSPEC[room.key] && GEOSPEC[room.key].ld) || 6.2, 2);
      p2.position.set(L.pos.x, L.pos.y - .05, L.pos.z);
      if (i < 1 && !weak) { p2.castShadow = true; p2.shadow.mapSize.set(512, 512); p2.shadow.bias = -.004; p2.shadow.camera.far = 9; }
      room.group.add(p2);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: poolTex, color: 0xff9d4a, transparent: true, opacity: .20, depthWrite: false, blending: THREE.AdditiveBlending }));
      gl.position.set(L.pos.x, L.pos.y, L.pos.z); gl.userData.billboard = true; room.group.add(gl);
      (room.haze = room.haze || []).push(gl);
      const p3 = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 4.0), new THREE.MeshBasicMaterial({ map: poolTex, color: 0xffb877, transparent: true, opacity: .26, depthWrite: false, blending: THREE.AdditiveBlending }));
      p3.rotation.x = -ROT; p3.position.set(L.pos.x, .02, L.pos.z); room.group.add(p3);
    });
  }
  /* ── الصناعة التقليدية: منسج، دولاب الفخار، وسندان النحاس ── */
  function clothGeo(w, h, nx, ny, amp) {
    const g = new THREE.PlaneGeometry(w, h, nx, ny), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), u = x / w + .5, v = y / h + .5;
      p.setZ(i, Math.sin(u * Math.PI * 7) * amp * (.35 + v * .65) + Math.sin(v * 3.1) * amp * .18);
    }
    g.computeVertexNormals(); return g;
  }
  function craftModel(g, a) {
    const CEDAR = fabricMat('assets/tex/geo/cedar.jpg', .45);
    const TERRA = new S({ color: 0xa9603c, roughness: .92, metalness: .02, envMapIntensity: .16 });
    const COPPER = new S({ color: 0x9e4f2c, metalness: .88, roughness: .34, envMapIntensity: 1.15 });
    const t = a.type;
    if (t === 'handira') {                             // منسج خشبي + حنديرة منسوجة
      const W = 1.86, H = 2.02;
      [-1, 1].forEach(sd => {
        mesh(unitBox, CEDAR, sd * W / 2, H / 2, 0, g).scale.set(.095, H, .095);
        mesh(unitBox, CEDAR, sd * W / 2, .05, 0, g).scale.set(.20, .10, .30);
      });
      mesh(unitBox, CEDAR, 0, H - .06, 0, g).scale.set(W + .10, .11, .11);
      mesh(unitBox, CEDAR, 0, .16, 0, g).scale.set(W - .06, .09, .10);
      const cloth = new S({ color: 0xf3ead8, roughness: .94, metalness: 0, envMapIntensity: .14, side: THREE.DoubleSide });
      const cg = clothGeo(W - .22, 1.44, 26, 18, .022);
      const front = new THREE.Mesh(cg, cloth); front.position.set(0, H - .78, .035); g.add(front);
      const back = new THREE.Mesh(clothGeo(W - .22, .58, 22, 8, .018), cloth); back.position.set(0, H - .36, -.035); back.rotation.y = Math.PI; g.add(back);
      const rod = mesh(cached('cr1', () => new THREE.CylinderGeometry(.022, .022, W - .10, 10)), CEDAR, 0, H - .07, .035, g);
      rod.rotation.z = ROT;
      return { obj: g, w: W + .12, h: H, d: .30,
        setTexture(t2) { cloth.map = t2; cloth.color.set(0xffffff); cloth.needsUpdate = true; },
        clear() { cloth.map = null; cloth.color.set(0xf3ead8); cloth.needsUpdate = true; } };
    }
    if (t === 'jar') {                                 // جرّة فخارية
      const prof = [P2(0, 0), P2(.115, 0), P2(.150, .035), P2(.196, .135), P2(.212, .255), P2(.196, .375), P2(.156, .455), P2(.116, .505), P2(.104, .555), P2(.122, .585), P2(.116, .605), P2(.100, .605)];
      const jar = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), TERRA);
      jar.castShadow = true; g.add(jar);
      const bandM = new S({ color: 0x6b2a1c, roughness: .88, metalness: .02 });
      [.30, .36, .42].forEach((y, i) => {
        const r = .208 - i * .004;
        const bd = new THREE.Mesh(new THREE.CylinderGeometry(r, r + .002, .018, 40, 1, true), bandM);
        bd.position.y = y; g.add(bd);
      });
      [-1, 1].forEach(sd => {
        const hd = new THREE.Mesh(new THREE.TorusGeometry(.062, .014, 6, 14, Math.PI * 1.1), TERRA);
        hd.position.set(sd * .165, .47, 0); hd.rotation.set(0, sd * ROT * .5, sd * -.5); g.add(hd);
      });
      return { obj: g, w: .44, h: .61, d: .44, setTexture() {}, clear() {} };
    }
    /* basin: طاسة نحاسية مطروقة + مطرقة */
    const prof = [P2(0, 0), P2(.10, 0), P2(.145, .012), P2(.198, .052), P2(.245, .115), P2(.262, .158), P2(.252, .168)];
    const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 44), COPPER);
    bowl.castShadow = true; g.add(bowl);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.257, .012, 8, 44), COPPER);
    rim.rotation.x = ROT; rim.position.y = .163; g.add(rim);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(.235, 30, 14, 0, 6.283, ROT, ROT * .9), COPPER);
    inner.position.y = .152; inner.scale.y = .55; g.add(inner);
    const handle = mesh(cached('cr2', () => new THREE.CylinderGeometry(.014, .017, .30, 8)), CEDAR, .06, .17, -.02, g);
    handle.rotation.set(.25, 0, ROT * .92);
    const head = mesh(unitBox, new S({ color: 0x6e6a63, metalness: .85, roughness: .42 }), -.075, .135, -.055, g);
    head.scale.set(.105, .042, .042); head.rotation.z = .22;
    return { obj: g, w: .54, h: .20, d: .54, setTexture() {}, clear() {} };
  }

  function geoFurnishCrafts(room) {
    const m = geoMats(), c = room.center, b = room.bbox, items = room.items.slice();
    const used = new Set();
    const take = t => { const a = items.find(q => q.type === t && !used.has(q)); if (a) used.add(a); return a; };

    /* 1) المنسج فـ الحيط الجنوبي */
    const hd = take('handira');
    if (hd) {
      const pa = placeArtifact(room, hd, room.group, V3(c.x - .10, 0, b.z1 - .42), Math.PI, 1, { hero: true });
      if (pa) pa.labelWorldY = 2.28;
      const pq = plaque(hd, room.group, c.x - .10, .42, b.z1 - .70, 0, Math.PI, .50);
      pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x: c.x - .10, z: b.z1 - .42 });
      addObstacle(room, c.x - 1.12, c.x + .92, b.z1 - .72, b.z1);
      const cl = new THREE.PointLight(0xffb877, .70, 3.4, 2); cl.position.set(c.x - .10, 2.55, b.z1 - 1.30); room.group.add(cl);
    }

    /* 2) إبريق الشاي (قطعة حقيقية) على بلاطة */
    const tp = take('teapot');
    if (tp) {
      const pl = geoPlinth(room, b.x0 + 1.55, c.z - 1.55, 0, .62, .92, .62);
      const pa = placeArtifact(room, tp, pl, V3(0, .945, 0), -.35, .72, { hero: true });
      if (pa) pa.labelWorldY = 1.86;
      const pq = plaque(tp, pl, 0, .52, .318, 0, 0, .34);
      pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x: b.x0 + 1.55, z: c.z - 1.55 });
      addObstacle(room, b.x0 + 1.15, b.x0 + 1.95, c.z - 1.95, c.z - 1.15);
      const sl = new THREE.SpotLight(0xffd0a0, .85, 3.2, .55, .6, 2);
      sl.position.set(b.x0 + 1.55, 3.3, c.z - 1.55); sl.target.position.set(b.x0 + 1.55, 1.0, c.z - 1.55);
      room.group.add(sl); room.group.add(sl.target);
    }

    /* 3) الجرّة فـ المحراب الغربي */
    const jr = take('jar');
    if (jr) {
      const pa = placeArtifact(room, jr, room.group, V3(b.x0 + .16, 1.11, c.z + .55), ROT, 1, { hero: true });
      if (pa) pa.labelWorldY = 1.92;
      const pq = plaque(jr, room.group, b.x0 + .10, .95, c.z + 1.70, 0, ROT, .38);
      pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x: b.x0 + .2, z: c.z + .55 });
    }

    /* 4) طاولة النحاس فـ الحيط الشرقي: الطاسة + الصينية */
    const bnch = new THREE.Group(); bnch.position.set(b.x1 - .48, 0, c.z - 2.35); room.group.add(bnch);
    const cedarB = geoTile('assets/tex/geo/cedar.jpg', 1.4, { color: 0x8a6040, roughness: .62, metalness: .03, envMapIntensity: .28 });
    mesh(unitBox, cedarB, 0, .855, 0, bnch).scale.set(.62, .075, 1.55);
    mesh(unitBox, cedarB, 0, .42, 0, bnch).scale.set(.52, .80, 1.42);
    mesh(unitBox, cedarB, 0, .06, 0, bnch).scale.set(.58, .09, 1.50);
    addObstacle(room, b.x1 - .84, b.x1, c.z - 3.20, c.z - 1.50);
    const bs = take('basin');
    if (bs) {
      const pa = placeArtifact(room, bs, bnch, V3(0, .895, -.40), .5, 1, { hero: true });
      if (pa) pa.labelWorldY = 1.62;
      const pq = plaque(bs, bnch, 0, .70, .44, 0, 0, .30);
      pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x: b.x1 - .48, z: c.z - 2.75 });
    }
    /* الصينية النحاسية (قطعة حقيقية) على نفس الطاولة */
    const ty = take('tray');
    if (ty) {
      const pa = placeArtifact(room, ty, bnch, V3(0, .895, .42), Math.PI, .52, { hero: false });
      if (pa) pa.labelWorldY = 1.70;
      const pq = plaque(ty, bnch, 0, .70, .44, 0, 0, .30);
      pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x: b.x1 - .48, z: c.z - 1.93 });
    }

    /* 5) قصعة نحاسية كبيرة فـ الأرض + زربية صغيرة */
    const CUP = new S({ color: 0x9a4a24, metalness: .92, roughness: .30, envMapIntensity: 1.25 });
    const cauld = new THREE.Mesh(new THREE.LatheGeometry([P2(0, 0), P2(.26, 0), P2(.335, .09), P2(.395, .24), P2(.418, .38), P2(.408, .43)], 40), CUP);
    cauld.position.set(c.x + 1.35, 0, c.z + 1.55); cauld.castShadow = true; room.group.add(cauld);
    const crim = new THREE.Mesh(new THREE.TorusGeometry(.412, .022, 8, 44), CUP);
    crim.rotation.x = ROT; crim.position.set(c.x + 1.35, .43, c.z + 1.55); room.group.add(crim);
    const cin = new THREE.Mesh(new THREE.CircleGeometry(.395, 40), new S({ color: 0x2a1409, metalness: .5, roughness: .55 }));
    cin.rotation.x = -ROT; cin.position.set(c.x + 1.35, .405, c.z + 1.55); room.group.add(cin);
    [-1, 1].forEach(sd => {
      const hd = new THREE.Mesh(new THREE.TorusGeometry(.075, .016, 8, 18, Math.PI), CUP);
      hd.position.set(c.x + 1.35 + sd * .415, .33, c.z + 1.55);
      hd.rotation.set(0, sd * ROT, sd * -.35); room.group.add(hd);
    });
    [.13, .24].forEach((y, i) => {
      const r = .345 + i * .04;
      const band = new THREE.Mesh(new THREE.TorusGeometry(r, .007, 6, 40), CUP);
      band.rotation.x = ROT; band.position.set(c.x + 1.35, y, c.z + 1.55); room.group.add(band);
    });
    addObstacle(room, c.x + .90, c.x + 1.80, c.z + 1.10, c.z + 2.00);

    /* دولاب الفخار فـ الركن الغربي الجنوبي */
    const WX = b.x0 + 1.15, WZ = c.z + 1.62;
    const wg = new THREE.Group(); wg.position.set(WX, 0, WZ); room.group.add(wg);
    const CED2 = geoTile('assets/tex/geo/cedar.jpg', 1.2, { color: 0x6a4526, roughness: .62, metalness: .03, envMapIntensity: .28 });
    mesh(cached('wh1', () => new THREE.CylinderGeometry(.34, .38, .16, 22)), CED2, 0, .08, 0, wg);
    mesh(cached('wh2', () => new THREE.CylinderGeometry(.075, .095, .30, 16)), CED2, 0, .31, 0, wg);
    mesh(cached('wh3', () => new THREE.CylinderGeometry(.26, .26, .045, 28)), m.stoneD, 0, .48, 0, wg);
    const CLAY = new S({ color: 0x8d5236, roughness: .96, metalness: 0, envMapIntensity: .12 });
    const pot = new THREE.Mesh(new THREE.LatheGeometry([P2(0, .0), P2(.085, .0), P2(.115, .035), P2(.125, .09), P2(.105, .15), P2(.078, .175), P2(.082, .19), P2(.070, .192)], 26), CLAY);
    pot.position.y = .50; wg.add(pot);
    const wet = new THREE.Mesh(new THREE.CylinderGeometry(.126, .126, .02, 26), CLAY); wet.position.y = .508; wg.add(wet);
    addObstacle(room, WX - .42, WX + .42, WZ - .42, WZ + .42);

    /* رفوف فخار على الحيط الغربي الشمالي: جرار وصحون مزججة */
    const psh = new THREE.Group(); psh.position.set(b.x0 + .27, 0, c.z - 2.25); psh.rotation.y = ROT; room.group.add(psh);
    const cedarP = geoTile('assets/tex/geo/cedar.jpg', 1.3, { color: 0x7a5230, roughness: .62, metalness: .03, envMapIntensity: .28 });
    mesh(unitBox, new S({ color: 0x241a12, roughness: .94 }), 0, .80, -.02, psh).scale.set(1.80, 1.60, .035);
    [-1, 1].forEach(sd => mesh(unitBox, cedarP, sd * .87, .80, .15, psh).scale.set(.05, 1.60, .36));
    [0, 1, 2, 3].forEach(l => mesh(unitBox, cedarP, 0, .06 + l * .50, .15, psh).scale.set(1.80, .04, .36));
    mesh(unitBox, m.trim, 0, 1.625, .16, psh).scale.set(1.84, .03, .40);
    const glaze = [0x9a5636, 0x1e4478, 0x1d4230, 0xc9b489, 0x6e3420, 0x23444e].map(col =>
      new S({ color: col, roughness: .42, metalness: .04, envMapIntensity: .45 }));
    const jarGeo = cached('pj1', () => new THREE.LatheGeometry([P2(0, 0), P2(.075, 0), P2(.105, .05), P2(.115, .13), P2(.085, .21), P2(.06, .24), P2(.068, .27)], 20));
    const bowlGeo = cached('pj2', () => new THREE.LatheGeometry([P2(0, 0), P2(.06, 0), P2(.11, .035), P2(.135, .09), P2(.128, .10)], 20));
    const plateGeo = cached('pj3', () => new THREE.CylinderGeometry(.125, .085, .022, 22));
    for (let l = 0; l < 3; l++) {
      const y0 = .08 + l * .50;
      for (let q = 0; q < 5; q++) {
        const px = -.68 + q * .34 + (l % 2 ? .07 : 0), kind = (q + l * 2) % 3, gm = glaze[(q * 2 + l * 3) % glaze.length];
        if (kind === 0) { const o = new THREE.Mesh(jarGeo, gm); o.position.set(px, y0, .16); o.scale.setScalar(.92 + ((q + l) % 3) * .14); psh.add(o); }
        else if (kind === 1) { const o = new THREE.Mesh(bowlGeo, gm); o.position.set(px, y0, .16); psh.add(o);
          const o2 = new THREE.Mesh(bowlGeo, glaze[(q + l + 2) % glaze.length]); o2.position.set(px, y0 + .075, .16); o2.scale.setScalar(.82); psh.add(o2); }
        else { const o = new THREE.Mesh(plateGeo, glaze[[0, 1, 3][q % 3]]); o.position.set(px, y0 + .115, .09); o.rotation.x = ROT - .38; o.scale.setScalar(.88); psh.add(o); }
      }
    }
    addObstacle(room, b.x0, b.x0 + .55, c.z - 3.20, c.z - 1.30);
    /* كرسي ودلاء حدا دولاب الفخار */
    const stool = new THREE.Group(); stool.position.set(WX + .62, 0, WZ + .18); room.group.add(stool);
    mesh(cached('st1', () => new THREE.CylinderGeometry(.17, .15, .045, 16)), CED2, 0, .34, 0, stool);
    for (let q = 0; q < 3; q++) { const a2 = q * 2.094; mesh(unitBox, CED2, Math.cos(a2) * .11, .16, Math.sin(a2) * .11, stool).scale.set(.04, .33, .04); }
    const bucket = new THREE.Mesh(new THREE.LatheGeometry([P2(0, 0), P2(.13, 0), P2(.16, .20), P2(.17, .24)], 18),
      new S({ color: 0x5a4a3a, roughness: .8, metalness: .1 }));
    bucket.position.set(WX - .52, 0, WZ + .30); room.group.add(bucket);
    const water = new THREE.Mesh(new THREE.CircleGeometry(.15, 18), new S({ color: 0x2a4a5a, roughness: .15, metalness: .2, envMapIntensity: 1 }));
    water.rotation.x = -ROT; water.position.set(WX - .52, .215, WZ + .30); room.group.add(water);
    [[.45, -.38], [.58, -.24]].forEach(o => {
      const lump = new THREE.Mesh(new THREE.SphereGeometry(.085, 12, 9), CLAY);
      lump.scale.y = .72; lump.position.set(WX + o[0], .06, WZ + o[1]); room.group.add(lump);
    });

    /* 6) ضو: قنديل معلّق فوق المنسج */
    const cord = mesh(cached('cr3', () => new THREE.CylinderGeometry(.006, .006, 1.7, 6)), MAT.brass, c.x - .10, 3.1, b.z1 - 1.15, room.group);
    const shd = mesh(cached('cr4', () => new THREE.ConeGeometry(.20, .16, 18, 1, true)), MAT.brass, c.x - .10, 2.24, b.z1 - 1.15, room.group);
    const pl2 = new THREE.PointLight(0xffb877, .40, 3.6, 2); pl2.position.set(c.x - .10, 2.05, b.z1 - 1.15); room.group.add(pl2);

    room.lanterns.forEach((L, i) => {
      const p2 = new THREE.PointLight(0xffa756, (GEOSPEC[room.key] && GEOSPEC[room.key].li) || 1.45, (GEOSPEC[room.key] && GEOSPEC[room.key].ld) || 6.2, 2);
      p2.position.set(L.pos.x, L.pos.y - .05, L.pos.z);
      room.group.add(p2);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: poolTex, color: 0xff9d4a, transparent: true, opacity: .20, depthWrite: false, blending: THREE.AdditiveBlending }));
      gl.position.set(L.pos.x, L.pos.y, L.pos.z); gl.userData.billboard = true; room.group.add(gl);
      (room.haze = room.haze || []).push(gl);
      const p3 = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 4.0), new THREE.MeshBasicMaterial({ map: poolTex, color: 0xffb877, transparent: true, opacity: .26, depthWrite: false, blending: THREE.AdditiveBlending }));
      p3.rotation.x = -ROT; p3.position.set(L.pos.x, .02, L.pos.z); room.group.add(p3);
    });
  }
  /* ── القطع التاريخية: كرة فلكية، صندوق أرز، لوح منقوش ── */
  function histModel(g, a) {
    const BR = MAT.brass;
    const CEDAR = geoTile('assets/tex/geo/cedar.jpg', .55, { color: 0x9c7042, roughness: .62, metalness: .03, envMapIntensity: .3 });
    const CARV = geoTile('assets/tex/geo/carved.jpg', .42, { color: 0xb08a5c, roughness: .80, metalness: .02, envMapIntensity: .22 });
    const t = a.type;
    if (t === 'armillary') {                           // كرة فلكية نحاسية
      const stand = [P2(0, 0), P2(.13, 0), P2(.135, .022), P2(.075, .045), P2(.062, .07), P2(.05, .12), P2(.052, .16), P2(.07, .19), P2(.045, .215), P2(.028, .24), P2(.028, .30), P2(0, .30)];
      const st = new THREE.Mesh(new THREE.LatheGeometry(stand, 28), geoTile('assets/tex/geo/cedar.jpg', .30, { color: 0x5c3c22, roughness: .55, metalness: .06, envMapIntensity: .35 }));
      st.castShadow = true; g.add(st);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(.045, .010, 6, 18), BR); collar.position.y = .225; collar.rotation.x = ROT; g.add(collar);
      const R = .175;
      const ring = (r, rx, ry, rz) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r, .0085, 8, 44), BR); o.position.y = .46; o.rotation.set(rx, ry, rz); g.add(o); return o; };
      ring(R, 0, 0, 0);
      ring(R * .99, ROT, 0, 0);
      ring(R * .80, 0, 0, ROT);
      ring(R * .62, ROT * .5, 0, .35);
      const core = new THREE.Mesh(new THREE.SphereGeometry(.028, 16, 12), BR); core.position.y = .46; g.add(core);
      const axis = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .42, 8), BR); axis.position.y = .46; axis.rotation.z = .35; g.add(axis);
      [-1, 1].forEach(sd => { const cap = new THREE.Mesh(new THREE.SphereGeometry(.013, 10, 8), BR); cap.position.set(-Math.sin(.35) * .21 * sd, .46 + Math.cos(.35) * .21 * sd, 0); g.add(cap); });
      const horizon = new THREE.Mesh(new THREE.TorusGeometry(R * 1.12, .012, 8, 48), BR);
      horizon.position.y = .46; horizon.rotation.x = ROT; g.add(horizon);
      return { obj: g, w: .52, h: .68, d: .52, setTexture() {}, clear() {} };
    }
    if (t === 'chest') {                               // صندوق أرز منقوش
      const W = .96, H = .40, D = .50;
      mesh(unitBox, CEDAR, 0, .19, 0, g).scale.set(W, H - .06, D);
      mesh(unitBox, CEDAR, 0, H + .015, 0, g).scale.set(W + .035, .07, D + .035);
      mesh(unitBox, CARV, 0, .19, D / 2 + .002, g).scale.set(W - .10, H - .16, .012);
      const bp = (x, y, z, sx, sy, sz) => mesh(unitBox, BR, x, y, z, g).scale.set(sx, sy, sz);
      [-1, 1].forEach(sd => {
        bp(sd * (W / 2 - .01), .19, D / 2 - .01, .022, H - .10, .022);
        bp(sd * (W / 2 - .01), .19, -D / 2 + .01, .022, H - .10, .022);
        bp(sd * (W / 2 - .01), H + .015, D / 2 - .02, .026, .05, .026);
        bp(sd * (W / 2 - .01), H + .015, -D / 2 + .02, .026, .05, .026);
        const hd = mesh(cached('hs1', () => new THREE.TorusGeometry(.032, .006, 6, 14, Math.PI)), BR, sd * (W / 2 - .16), .30, D / 2 + .01, g);
        hd.rotation.set(0, 0, 0);
      });
      mesh(unitBox, BR, 0, .30, D / 2 + .012, g).scale.set(.085, .13, .014);
      const key = mesh(cached('hs2', () => new THREE.CylinderGeometry(.014, .014, .008, 12)), BR, 0, .295, D / 2 + .022, g); key.rotation.x = ROT;
      const feet = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
      feet.forEach(f => mesh(unitBox, CEDAR, f[0] * (W / 2 - .06), .03, f[1] * (D / 2 - .06), g).scale.set(.07, .06, .07));
      return { obj: g, w: W + .05, h: H + .09, d: D + .05, setTexture() {}, clear() {} };
    }
    /* inscription: لوح خشبي منقوش معلّق */
    const panelM = new S({ color: 0xffffff, roughness: .74, metalness: .02, envMapIntensity: .26 });
    const W = .74, H = .46;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), panelM); face.position.z = .022; g.add(face);
    const frameM = geoTile('assets/tex/geo/cedar.jpg', .30, { color: 0x8a6034, roughness: .66, metalness: .03, envMapIntensity: .3 });
    mesh(unitBox, frameM, 0, H / 2 + .022, .012, g).scale.set(W + .09, .045, .045);
    mesh(unitBox, frameM, 0, -H / 2 - .022, .012, g).scale.set(W + .09, .045, .045);
    [-1, 1].forEach(sd => mesh(unitBox, frameM, sd * (W / 2 + .022), 0, .012, g).scale.set(.045, H + .09, .045));
    mesh(unitBox, frameM, 0, 0, -.005, g).scale.set(W + .06, H + .06, .016);
    return { obj: g, w: W + .12, h: H + .10, d: .08,
      setTexture(t2) { panelM.map = t2; panelM.bumpMap = t2; panelM.bumpScale = .022; panelM.needsUpdate = true; },
      clear() { panelM.map = null; panelM.bumpMap = null; panelM.needsUpdate = true; } };
  }

  function geoFurnishHistoric(room) {
    const m = geoMats(), c = room.center, b = room.bbox, items = room.items.slice();
    const used = new Set();
    const take = t => { const a = items.find(q => q.type === t && !used.has(q)); if (a) used.add(a); return a; };

    /* 1) الكرة الفلكية على بلاطة فـ وسط القاعة */
    const ar = take('armillary');
    if (ar) {
      const pl = geoPlinth(room, c.x + .75, c.z - .15, .35, .44, .95, .44);
      pl.children.forEach(o => { if (o.isMesh) o.material = o.position.y > .8 ? MAT_PLINTH_TOP : geoTile('assets/tex/geo/cedar.jpg', .30, { color: 0x6e4324, roughness: .45, metalness: .05, envMapIntensity: .5 }); });   // same family as the plate pedestal
      const pa = placeArtifact(room, ar, pl, V3(0, .995, 0), 0, 1.55, { hero: true });
      if (pa) pa.labelWorldY = 2.10;
      const pq = plaque(ar, pl, 0, .58, .30, 0, 0, .34);
      pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x: c.x + .75, z: c.z - .15 });
      addObstacle(room, c.x + .40, c.x + 1.10, c.z - .50, c.z + .20);
      const cord = mesh(cached('hp1', () => new THREE.CylinderGeometry(.006, .006, 1.5, 6)), MAT.brass, c.x + .75, 3.35, c.z - .15, room.group);
      const shd = mesh(cached('hp2', () => new THREE.ConeGeometry(.185, .15, 18, 1, true)), MAT.brass, c.x + .75, 2.55, c.z - .15, room.group);
      const pl2 = new THREE.PointLight(0xffb877, .85, 3.6, 2); pl2.position.set(c.x + .75, 2.40, c.z - .15); room.group.add(pl2);
    }

    /* 2) الصندوق المنقوش على الحيط الجنوبي */
    const ch = take('chest');
    if (ch) {
      const pa = placeArtifact(room, ch, room.group, V3(c.x - .30, 0, b.z1 - .52), Math.PI, 1.18, { hero: true });
      if (pa) pa.labelWorldY = 1.10;
      const pq = plaque(ch, room.group, c.x - .30, .58, b.z1 - .76, 0, Math.PI, .42);
      pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x: c.x - .30, z: b.z1 - .48 });
      addObstacle(room, c.x - .90, c.x + .30, b.z1 - .80, b.z1);
    }

    /* 3) اللوح المنقوش على الحيط الشرقي */
    const ins = take('inscription');
    if (ins) {
      const pa = placeArtifact(room, ins, room.group, V3(b.x1 - .09, 1.42, c.z - 1.55), -ROT, 1, { hung: true });
      if (pa) pa.labelWorldY = 2.20;
      const pq = plaque(ins, room.group, b.x1 - .07, 1.02, c.z - 1.55, 0, -ROT, .40);
      pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x: b.x1 - .2, z: c.z - 1.55 });
      const il = new THREE.PointLight(0xffc27a, .45, 1.9, 2); il.position.set(b.x1 - .40, 2.05, c.z - 1.55); room.group.add(il);
    }

    /* 4) الطبق الأزرق (قطعة حقيقية) على بلاطة */
    const dsc = take('disc');
    if (dsc) {
      const pl = geoPlinth(room, b.x0 + 1.35, c.z + 2.05, 0, .48, .90, .48);
      pl.children.forEach(o => { if (o.isMesh) o.material = o.position.y > .8 ? MAT.brass : geoTile('assets/tex/geo/cedar.jpg', .30, { color: 0x6e4324, roughness: .45, metalness: .05, envMapIntensity: .5 }); });   // cedar body + brass cap, not bare stone
      const pa = placeArtifact(room, dsc, pl, V3(0, .945, 0), Math.PI + .30, .34, { hero: true });   // face the visitor, not the wall
      if (pa) pa.labelWorldY = 1.62;
      const pq = plaque(dsc, pl, 0, .52, .25, 0, 0, .28);
      pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x: b.x0 + 1.35, z: c.z + 2.05 });
      addObstacle(room, b.x0 + 1.00, b.x0 + 1.70, c.z + 1.70, c.z + 2.40);
    }

    /* 5) صورة الأسطرلاب (قطعة حقيقية) على الحيط الغربي */
    const rest = items.filter(q => !used.has(q) && q.type === 'picture');
    rest.slice(0, 1).forEach(a2 => geoDocPrint(room, a2, b.x0 + .03, c.z - 2.05, ROT, 1.1));

    /* مصطبة حجرية فـ الوسط */
    geoBench(room, c.x - .85, c.z + .55, 0, 1.20, 0x2e4034);
    addObstacle(room, c.x - 1.45, c.x - .25, c.z + .35, c.z + .75);

    room.lanterns.forEach((L, i) => {
      const p2 = new THREE.PointLight(0xffa756, (GEOSPEC[room.key] && GEOSPEC[room.key].li) || 1.45, (GEOSPEC[room.key] && GEOSPEC[room.key].ld) || 6.2, 2);
      p2.position.set(L.pos.x, L.pos.y - .05, L.pos.z);
      room.group.add(p2);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: poolTex, color: 0xff9d4a, transparent: true, opacity: .20, depthWrite: false, blending: THREE.AdditiveBlending }));
      gl.position.set(L.pos.x, L.pos.y, L.pos.z); gl.userData.billboard = true; room.group.add(gl);
      (room.haze = room.haze || []).push(gl);
      const p3 = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 4.0), new THREE.MeshBasicMaterial({ map: poolTex, color: 0xffb877, transparent: true, opacity: .26, depthWrite: false, blending: THREE.AdditiveBlending }));
      p3.rotation.x = -ROT; p3.position.set(L.pos.x, .02, L.pos.z); room.group.add(p3);
    });
  }
  /* ── الصور القديمة: آلة تصوير خشبية + ألبوم مفتوح ── */
  function rod(g, ax, ay, az, bx, by, bz, r, mat) {
    const A = new THREE.Vector3(ax, ay, az), B = new THREE.Vector3(bx, by, bz);
    const d = B.clone().sub(A), len = d.length();
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.12, len, 10), mat);
    o.position.copy(A).add(B).multiplyScalar(.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    g.add(o); return o;
  }
  function photoModel(g, a) {
    const WOOD = geoTile('assets/tex/geo/cedar.jpg', .30, { color: 0x6e4324, roughness: .45, metalness: .05, envMapIntensity: .5 });
    const BR = MAT.brass;
    const DARK = new S({ color: 0x1b1714, roughness: .82, metalness: .05, envMapIntensity: .2 });
    const CLOTH = new S({ color: 0x14110f, roughness: .96, metalness: 0, envMapIntensity: .1, side: THREE.DoubleSide });
    const t = a.type;
    if (t === 'camera') {                              // آلة تصوير على حامل ثلاثي
      for (let k = 0; k < 3; k++) {
        const ang = k * 2.0944 + .5, dx = Math.cos(ang) * .40, dz = Math.sin(ang) * .40;
        rod(g, 0, 1.16, 0, dx, .015, dz, .016, WOOD);
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(.022, .028, .03, 8), BR); foot.position.set(dx, .015, dz); g.add(foot);
      }
      const brace = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .012, 16), BR); brace.position.y = .78; g.add(brace);
      mesh(unitBox, BR, 0, 1.17, 0, g).scale.set(.11, .028, .11);
      mesh(unitBox, WOOD, 0, 1.20, 0, g).scale.set(.20, .035, .24);
      mesh(unitBox, WOOD, 0, 1.35, .02, g).scale.set(.30, .26, .19);
      mesh(unitBox, DARK, 0, 1.35, -.17, g).scale.set(.25, .215, .20);
      for (let k = 0; k < 4; k++) mesh(unitBox, DARK, 0, 1.35, -.09 - k * .055, g).scale.set(.255, .218, .008);
      mesh(cached('pm1', () => new THREE.CylinderGeometry(.048, .052, .11, 18)), BR, 0, 1.35, -.29, g).rotation.x = ROT;
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(.042, .042, .012, 18), new S({ color: 0x2a2b30, metalness: .5, roughness: .12, envMapIntensity: 1.4 }));
      lens.rotation.x = ROT; lens.position.set(0, 1.35, -.35); g.add(lens);
      mesh(unitBox, WOOD, 0, 1.35, .13, g).scale.set(.17, .20, .022);
      const cloth = new THREE.Mesh(clothGeo(.26, .44, 10, 10, .014), CLOTH);
      cloth.position.set(0, 1.24, .22); cloth.rotation.x = .16; g.add(cloth);
      mesh(unitBox, BR, 0, 1.49, .02, g).scale.set(.32, .022, .21);
      return { obj: g, w: .62, h: 1.62, d: .62, setTexture() {}, clear() {} };
    }
    /* album: ألبوم مفتوح على الطاولة */
    const PAGE = new S({ color: 0xf0e6cf, roughness: .92, metalness: 0, envMapIntensity: .16 });
    const LEATHER = new S({ color: 0x3a1c14, roughness: .62, metalness: .05, envMapIntensity: .3 });
    mesh(unitBox, LEATHER, 0, .014, 0, g).scale.set(.66, .028, .26);
    mesh(unitBox, LEATHER, 0, .030, 0, g).scale.set(.64, .012, .245);
    [-1, 1].forEach(sd => {
      const pg = new THREE.Group(); pg.position.set(0, .040, 0); pg.rotation.z = -sd * .06; g.add(pg);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(.305, .225), PAGE);
      pl.rotation.x = -ROT; pl.position.set(sd * .153, 0, 0); pg.add(pl);
    });
    mesh(unitBox, LEATHER, 0, .038, 0, g).scale.set(.012, .016, .235);
    return { obj: g, w: .68, h: .07, d: .28,
      setTexture(t2) { PAGE.map = t2; PAGE.color.set(0xffffff); PAGE.needsUpdate = true; },
      clear() { PAGE.map = null; PAGE.color.set(0xf0e6cf); PAGE.needsUpdate = true; } };
  }

  function geoFurnishPhotos(room) {
    const m = geoMats(), c = room.center, b = room.bbox, items = room.items.slice();
    const used = new Set();
    const take = t => { const a = items.find(q => q.type === t && !used.has(q)); if (a) used.add(a); return a; };

    /* 1) آلة التصوير فـ الوسط تحت قنديل */
    const cm = take('camera');
    if (cm) {
      const pa = placeArtifact(room, cm, room.group, V3(c.x + .55, 0, c.z - .25), .55, 1, { hero: true });
      if (pa) pa.labelWorldY = 1.90;
      const pq = plaque(cm, room.group, c.x + .55, .34, c.z + .40, 0, 0, .34);
      pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x: c.x + .55, z: c.z - .25 });
      addObstacle(room, c.x + .10, c.x + 1.00, c.z - .70, c.z + .20);
      const cord = mesh(cached('pp1', () => new THREE.CylinderGeometry(.006, .006, 1.7, 6)), MAT.brass, c.x + .55, 3.15, c.z - .25, room.group);
      const shd = mesh(cached('pp2', () => new THREE.ConeGeometry(.175, .14, 18, 1, true)), MAT.brass, c.x + .55, 2.24, c.z - .25, room.group);
      const pl2 = new THREE.PointLight(0xffb877, .70, 3.4, 2); pl2.position.set(c.x + .55, 2.10, c.z - .25); room.group.add(pl2);
    }

    /* 2) طاولة العرض على الحيط الجنوبي: الألبوم مفتوح */
    const tb = new THREE.Group(); tb.position.set(c.x - .55, 0, b.z1 - .62); room.group.add(tb);
    const cedarT = geoTile('assets/tex/geo/cedar.jpg', 1.3, { color: 0x8a6040, roughness: .58, metalness: .03, envMapIntensity: .3 });
    mesh(unitBox, cedarT, 0, .80, 0, tb).scale.set(1.55, .06, .72);
    mesh(unitBox, cedarT, 0, .74, 0, tb).scale.set(1.42, .07, .62);
    [[-.66, -.24], [.66, -.24], [-.66, .24], [.66, .24]].forEach(q => mesh(unitBox, cedarT, q[0], .37, q[1], tb).scale.set(.07, .74, .07));
    addObstacle(room, c.x - 1.35, c.x + .25, b.z1 - 1.00, b.z1);
    const al = take('album');
    if (al) {
      const pa = placeArtifact(room, al, tb, V3(0, .832, 0), .04, 1, { hero: true });
      if (pa) pa.labelWorldY = 1.55;
      const pq = plaque(al, tb, 0, .62, .38, 0, 0, .30);
      pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x: c.x - .55, z: b.z1 - .62 });
    }

    /* 3) الصور الحقيقية مؤطّرة على الحيوط */
    const rest = items.filter(q => !used.has(q) && q.type === 'picture');
    const spots = [[c.x - 1.85, b.z0 + .04, 0, 1.15], [c.x + 1.55, b.z0 + .04, 0, 1.15], [b.x1 - .05, c.z - 1.7, -ROT, 1.0]];
    rest.slice(0, 3).forEach((a2, i) => {
      const sp = spots[i];
      geoDocPrint(room, a2, sp[0], sp[1], sp[2], sp[3]);
    });

    /* مصطبة فـ الوسط */
    geoBench(room, c.x - .75, c.z + 1.10, Math.PI, 1.15, 0x333a44);
    /* حبل تنشيف الصور على الحيط الغربي */
    rod(room.group, b.x0 + .38, 2.08, c.z - 1.95, b.x0 + .38, 2.02, c.z + 1.65, .006, MAT.brass);
    const printCols = [0xe8dcc2, 0xd8c8a8, 0xcfc4b2, 0xe2d4ba, 0xd4c2a0, 0xe8dcc2];
    for (let q = 0; q < 6; q++) {
      const pz = c.z - 1.62 + q * .58, py = 2.06 - q * .01;
      const pr = new THREE.Mesh(new THREE.PlaneGeometry(.36, .46),
        new S({ color: printCols[q], roughness: .92, metalness: 0, envMapIntensity: .14, side: THREE.DoubleSide }));
      pr.position.set(b.x0 + .38, py - .25, pz); pr.rotation.y = ROT; pr.rotation.z = (q % 2 ? 1 : -1) * .03;
      room.group.add(pr);
      const inner = new THREE.Mesh(new THREE.PlaneGeometry(.28, .36),
        new S({ color: [0x8a7a62, 0x6e6252, 0x7d6c54][q % 3], roughness: .95, side: THREE.DoubleSide }));
      inner.position.set(b.x0 + .386, py - .25, pz); inner.rotation.y = ROT; room.group.add(inner);
      [-1, 1].forEach(sd => mesh(unitBox, MAT.wood, b.x0 + .38, py - .015, pz + sd * .13, room.group).scale.set(.025, .05, .03));
    }
    addObstacle(room, b.x0, b.x0 + .58, c.z - 2.05, c.z + 1.75);
    /* صواني التحميض وقنينات على طرف الطاولة */
    [[.52, -.14], [.52, .16]].forEach((o, i) => {
      mesh(unitBox, new S({ color: 0x2a2a2e, roughness: .6, metalness: .1 }), o[0], .845, o[1], tb).scale.set(.34, .03, .26);
      const liq = new THREE.Mesh(new THREE.PlaneGeometry(.30, .22),
        new S({ color: i ? 0x4a3a22 : 0x2e4038, roughness: .12, metalness: .2, envMapIntensity: 1 }));
      liq.rotation.x = -ROT; liq.position.set(o[0], .861, o[1]); tb.add(liq);
    });
    [[.74, -.24, 0x6e4a1e], [.74, -.08, 0x3a4a3a], [.74, .08, 0x5a2e22]].forEach(o => {
      mesh(cached('bt1', () => new THREE.CylinderGeometry(.032, .036, .15, 12)),
        new S({ color: o[2], roughness: .25, metalness: .05, envMapIntensity: .8 }), o[0], .905, o[1], tb);
      mesh(cached('bt2', () => new THREE.CylinderGeometry(.012, .02, .045, 10)), MAT.brass, o[0], .998, o[1], tb);
    });
    /* علب صور مكدسة حدا المصطبة */
    [[0, 0, 0xe0d6c0], [.02, .13, 0xcac0aa], [-.01, .26, 0xb8ac94]].forEach(o => {
      mesh(unitBox, new S({ color: o[2], roughness: .9 }), c.x - 1.95 + o[0], .065 + o[1], c.z + 1.12, room.group).scale.set(.44, .13, .34);
      mesh(unitBox, MAT.wood, c.x - 1.95 + o[0], .132 + o[1], c.z + 1.12, room.group).scale.set(.46, .018, .36);
    });
    addObstacle(room, c.x - 1.35, c.x - .15, c.z + .90, c.z + 1.30);

    room.lanterns.forEach((L, i) => {
      const p2 = new THREE.PointLight(0xffa756, (GEOSPEC[room.key] && GEOSPEC[room.key].li) || 1.45, (GEOSPEC[room.key] && GEOSPEC[room.key].ld) || 6.2, 2);
      p2.position.set(L.pos.x, L.pos.y - .05, L.pos.z);
      room.group.add(p2);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: poolTex, color: 0xff9d4a, transparent: true, opacity: .20, depthWrite: false, blending: THREE.AdditiveBlending }));
      gl.position.set(L.pos.x, L.pos.y, L.pos.z); gl.userData.billboard = true; room.group.add(gl);
      (room.haze = room.haze || []).push(gl);
      const p3 = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 4.0), new THREE.MeshBasicMaterial({ map: poolTex, color: 0xffb877, transparent: true, opacity: .26, depthWrite: false, blending: THREE.AdditiveBlending }));
      p3.rotation.x = -ROT; p3.position.set(L.pos.x, .02, L.pos.z); room.group.add(p3);
    });
  }
  /* ── متحفي: قطع الزائر مؤطّرة على الحيوط ── */
  function geoFurnishMy(room) {
    const m = geoMats(), c = room.center, b = room.bbox, items = room.items.slice();
    const slots = [];
    for (let i = 0; i < 4; i++) slots.push([c.x - 2.4 + i * 1.6, b.z1 - .04, Math.PI]);
    for (let i = 0; i < 3; i++) slots.push([b.x1 - .04, c.z - 1.5 + i * 1.5, -ROT]);
    for (let i = 0; i < 3; i++) slots.push([b.x0 + .04, c.z - 1.5 + i * 1.5, ROT]);
    items.slice(0, slots.length).forEach((a2, i) => {
      const sp = slots[i];
      geoDocPrint(room, a2, sp[0], sp[1], sp[2], 1.05);
    });
    if (!items.length) addBoard(room);

    /* مصطبة خشبية فـ الوسط */
    geoBench(room, c.x, c.z + .30, 0, 1.30, 0x5a2e22);
    addObstacle(room, c.x - .70, c.x + .70, c.z + .06, c.z + .54);

    /* قنديل صغير فـ الوسط */
    const cord = mesh(cached('mp1', () => new THREE.CylinderGeometry(.006, .006, 1.6, 6)), MAT.brass, c.x, 3.2, c.z, room.group);
    const shd = mesh(cached('mp2', () => new THREE.ConeGeometry(.185, .15, 18, 1, true)), MAT.brass, c.x, 2.30, c.z, room.group);
    const pl = new THREE.PointLight(0xffb877, .55, 3.6, 2); pl.position.set(c.x, 2.15, c.z); room.group.add(pl);

    room.lanterns.forEach((L, i) => {
      const p2 = new THREE.PointLight(0xffa756, (GEOSPEC[room.key] && GEOSPEC[room.key].li) || 1.45, (GEOSPEC[room.key] && GEOSPEC[room.key].ld) || 6.2, 2);
      p2.position.set(L.pos.x, L.pos.y - .05, L.pos.z);
      room.group.add(p2);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: poolTex, color: 0xff9d4a, transparent: true, opacity: .20, depthWrite: false, blending: THREE.AdditiveBlending }));
      gl.position.set(L.pos.x, L.pos.y, L.pos.z); gl.userData.billboard = true; room.group.add(gl);
      (room.haze = room.haze || []).push(gl);
      const p3 = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 4.0), new THREE.MeshBasicMaterial({ map: poolTex, color: 0xffb877, transparent: true, opacity: .26, depthWrite: false, blending: THREE.AdditiveBlending }));
      p3.rotation.x = -ROT; p3.position.set(L.pos.x, .02, L.pos.z); room.group.add(p3);
    });
  }
  function geoFurnishClothes(room) {
    const m = geoMats(), c = room.center, items = room.items.slice();
    const take = t => { const a = items.find(q => q.type === t && !q.__used); if (a) a.__used = true; return a; };
    const onPlinth = (a, x, z, yaw, pw, ph) => {
      if (!a) return;
      const pl = geoPlinth(room, x, z, 0, pw || .82, ph || .34, pw || .82);
      const pa = placeArtifact(room, a, pl, V3(0, (ph || .32) + .01, 0), yaw, 1, { hero: !!a.hero });
      if (pa) pa.labelWorldY = (ph || .32) + 1.92;
      const pq = plaque(a, pl, 0, (ph || .32) * .55, (pw || 1.0) / 2 + .006, 0, 0, .56);
      pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x, z });
      addObstacle(room, x - .78, x + .78, z - .78, z + .78);
    };
    const faceEntry = (x, z) => Math.atan2(c.x - x, room.bbox.z1 - z);
    /* القطعتين الرئيسيتين: على جنب المدخل */
    onPlinth(take('kaftan'), c.x - 1.35, c.z - .05, .22);
    onPlinth(take('djellaba'), c.x + 1.45, c.z - .05, -.22);
    /* الحايك على حامل خشبي */
    const hk = take('haik');
    if (hk) {
      const x = c.x, z = room.bbox.z0 + 1.02;
      placeArtifact(room, hk, room.group, V3(x, 0, z), 0, 1, {});
      const hl = new THREE.PointLight(0xffc98a, .85, 3.4, 2);
      hl.position.set(x, 2.35, z + .85); room.group.add(hl);
      const hgl = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map: poolTex, color: 0xffc07a, transparent: true, opacity: .16, depthWrite: false, blending: THREE.AdditiveBlending }));
      hgl.rotation.x = -ROT; hgl.position.set(x, 1.7, z - .35); room.group.add(hgl);
      const pq = plaque(hk, room.group, x, .30, z + .62, -.12, 0, .56);
      pq.material.transparent = true; litPlaques.push({ room, mesh: pq, x, z });
      addObstacle(room, x - .72, x + .72, z - .62, z + .62);
    }
    /* المضمة والبلغة: فيترين */
    const bl = take('belt'); if (bl) buildCase(room, c.x - 1.75, c.z - 2.5, bl, 0);
    const bch = take('babouches'); if (bch) buildCase(room, c.x + 1.75, c.z - 2.55, bch, 0);
    items.forEach(a => { delete a.__used; });



    /* مصطبة حجرية على الحيط الغربي + رف أقمشة على الحيط الجنوبي */
    geoBench(room, room.bbox.x0 + .26, c.z + 1.9, ROT, 2.2, 0x6e1b1e);
    addObstacle(room, room.bbox.x0, room.bbox.x0 + .52, c.z + .7, c.z + 3.1);
    const clothM = fabricMat('assets/tex/geo/haik.jpg', .38);
    for (let k = 0; k < 4; k++) {
      const w = new THREE.Mesh(panelBox(.46, .07, .52 - k * .02, clothM), clothM);
      w.position.set(room.bbox.x0 + .26, .555 + k * .072, c.z + 2.2); w.rotation.y = .04 * (k % 2 ? 1 : -1); room.group.add(w);
    }

    /* ضو: كل قنديل عندو ضو دافي حقيقي، والباقي كيطيح للعتمة */
    room.lanterns.forEach((L, i) => {
      const pl = new THREE.PointLight(0xffa756, (GEOSPEC[room.key] && GEOSPEC[room.key].li) || 1.45, (GEOSPEC[room.key] && GEOSPEC[room.key].ld) || 6.2, 2);
      pl.position.set(L.pos.x, L.pos.y - .05, L.pos.z);
      if (i < 2 && !weak) { pl.castShadow = true; pl.shadow.mapSize.set(512, 512); pl.shadow.bias = -.004; pl.shadow.camera.far = 9; }
      room.group.add(pl);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: poolTex, color: 0xff9d4a, transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending }));
      gl.position.set(L.pos.x, L.pos.y, L.pos.z); gl.userData.billboard = true; room.group.add(gl);
      (room.haze = room.haze || []).push(gl);
    });
    room.lanterns.forEach(L => {
      const p2 = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), new THREE.MeshBasicMaterial({ map: poolTex, color: 0xffb877, transparent: true, opacity: .30, depthWrite: false, blending: THREE.AdditiveBlending }));
      p2.rotation.x = -ROT; p2.position.set(L.pos.x, .02, L.pos.z); room.group.add(p2);
    });
  }
  function geoNiche(room, side) {                      // محراب أعمى: كيقطع تكرار النقش
    const m = geoMats(), c = room.center, z = .062, b = room.bbox;
    const W = .74, HS = 1.06, B = 1.22;
    const base = new THREE.Group();
    const S2 = side || 'w';
    if (S2 === 'w') { base.position.set(b.x0 + .012, 0, c.z + .55); base.rotation.y = Math.PI / 2; }
    else if (S2 === 'e') { base.position.set(b.x1 - .012, 0, c.z + .55); base.rotation.y = -Math.PI / 2; }
    else if (S2 === 'n') { base.position.set(c.x - .9, 0, b.z0 + .012); base.rotation.y = 0; }
    else { base.position.set(c.x - .9, 0, b.z1 - .012); base.rotation.y = Math.PI; }
    room.group.add(base);
    const shape = new THREE.Shape();
    shape.moveTo(-W, B); shape.lineTo(-W, HS);
    shape.absarc(0, HS, W, Math.PI, 0, true);
    shape.lineTo(W, B); shape.lineTo(-W, B);
    const nicheM = new S({ color: 0xd8c9ad, roughness: .96, metalness: 0, envMapIntensity: .14, side: THREE.DoubleSide });
    const rec = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), nicheM);
    rec.position.set(0, 0, z + .004); base.add(rec);
    const ring = new THREE.Shape();
    const OW = W + .13, OH = HS + .13;
    ring.moveTo(-OW, B - .10); ring.lineTo(-OW, OH);
    ring.absarc(0, OH, OW, Math.PI, 0, true);
    ring.lineTo(OW, B - .10); ring.lineTo(W, B - .10); ring.lineTo(W, HS);
    ring.absarc(0, HS, W, 0, Math.PI, false);
    ring.lineTo(-W, B - .10); ring.lineTo(-OW, B - .10);
    const fr = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: .085, bevelEnabled: false, curveSegments: 24 }), m.plaster);
    fr.position.set(0, 0, z + .004); base.add(fr);
    const sill = new THREE.Mesh(panelBox(2 * OW + .10, .09, .16, m.stoneD), m.stoneD);
    sill.position.set(0, B - .14, z + .07); base.add(sill);
    const gl = new THREE.PointLight(0xffb877, .42, 2.4, 2);
    gl.position.set(0, HS + .1, z + .30); base.add(gl);
    return { x: room.bbox.x0, z: c.z + .55, w: 2 * OW, h: OH + .1 };
  }
  function geoRoomBuild(cfg) {
    const room = makeRoom(cfg), c = room.center;
    geoMats();
    const sp = GEOSPEC[cfg.key] || GEOSPEC.clothes;
    geoFloor(room); geoWalls(room); geoCeil(room); geoArches(room);
    if (sp.niche) geoNiche(room, sp.niche);
    room.items = itemsFor(cfg);
    sp.lanterns.forEach(d => addLantern(room, c.x + d[0], c.z + d[1], room.h - 1.05));
    const amber = new S({ color: 0x8d6a3a, roughness: .38, metalness: .05, transparent: true, opacity: .82, emissive: 0x5a3410, emissiveIntensity: .55, side: THREE.DoubleSide });
    room.group.traverse(o => { if (o.isMesh && o.material === MAT.lantern) o.material = amber; });
    geoRug(room, sp.rug[0], sp.rug[1]);
    const FILL = { clothes: .08, jewelry: .06, manuscripts: .08, crafts: .09, historic: .09, photos: .09, my: .09 };
    const hl = new THREE.HemisphereLight(0xffd9b0, 0x2a1c12, FILL[cfg.key] || .12);
    hl.position.set(c.x, room.h, c.z); room.group.add(hl);
    const FURN = { clothes: geoFurnishClothes, jewelry: geoFurnishJewelry, manuscripts: geoFurnishManuscripts, crafts: geoFurnishCrafts, historic: geoFurnishHistoric, photos: geoFurnishPhotos, my: geoFurnishMy };
    (FURN[sp.furnish] || geoFurnishClothes)(room);
    room.group.traverse(o => { o.userData = o.userData || {}; o.userData.geoRoom = true; });
    return room;
  }
  function updateLitPlaques(dt) {
    const cur = state.inspect ? state.inspect.room : state.room;
    litPlaques.forEach(p => {
      let want = .40;
      if (p.room === cur) {
        const d = Math.hypot(cam.x - p.x, cam.z - p.z);
        want = d < 5.6 ? 1 : .42;
      }
      p.mesh.material.opacity += (want - p.mesh.material.opacity) * Math.min(1, dt * 3.2);
    });
  }

  window.__VH = window.__VH || { clothes: 0.454 };
  const PHOTO_ROOMS = ['jewelry', 'clothes', 'manuscripts', 'crafts', 'historic', 'photos'];
  function stripWalls(room) {                          // كنحيدو الحيوط النموذجية ونخليو غير الأبواب والأثاث
    room.group.children.slice().forEach(o => {
      if (!o.isMesh || !o.geometry) return;
      const gt = o.geometry.type;
      if (gt === 'ShapeGeometry' || gt === 'TorusGeometry') { room.group.remove(o); return; }   // قوس الباب النموذجي
      if (gt === 'PlaneGeometry' && o.scale.x === 1 && o.scale.y === 1 && o.scale.z === 1 && o.position.y > .6) room.group.remove(o);
      else if (gt === 'BoxGeometry' && o.scale.y < .2 && o.scale.x > .4 && o.position.y > .6 && o.position.y < room.h - .35) room.group.remove(o);
    });
  }
  function hideProps(room) {                            // كلشي نموذجي كيتحيد: غير الصورة + اللافتات + مناطق النقر
    room.group.children.slice().forEach(o => {
      if (o.userData.entrance || o.userData.entranceSign) { o.visible = true; return; }   // مدخل الفناء الحقيقي فوق البانوراما
      if (!o.isMesh) { o.visible = false; return; }
      const m = o.material;
      if (m === MAT.hit) return;                                       // منطقة نقر
      o.visible = false;
    });
  }
  function buildPhotoWalls() {
    clearPanoWalls();
    const put = (room, key, tint) => loadPano(key, t => { const o = photoSphere(room, t, key, tint); o.userData.room = room; panoWalls.push(o); });
    clearPhotoPieces();
    /* الفناء هندسي بالكامل (طلب خديجة: المدخل بحال الصورة): نافورة وأشجار
       وقناديل وبنكات وطابي حقيقيين، بلا بانوراما كتضاعف النافورة والأثاث.
       القاعات كيبقاو بالبانوراما. */
    if (court) { court.group.traverse(o => { o.visible = true; }); }
    PHOTO_ROOMS.forEach(k => { const r = byKey[k]; if (!r || GEO_ROOMS[k]) return; hideProps(r); put(r, k, 0xf2eee6); });
    [court].concat(PHOTO_ROOMS.map(k => byKey[k])).forEach(r => { if (r && !GEO_ROOMS[r.key]) placePhotoPieces(r); });
    PHOTO_ROOMS.forEach(k => { const r = byKey[k]; if (r && !GEO_ROOMS[k]) hideStray(r); });
    buildDoors();
  }
  /* كنحيدو أي بقايا ديكور نموذجي باقية واقفة فوسط القاعة (حيط زليج، كرسي...) */
  function hideStray(room) {                            // كنحيدو أي بقايا ديكور/حيوط نموذجية واقفة وسط القاعة
    const keep = new Set();
    photoPieces.forEach(p => { [p.m, p.sh, p.gl, p.pl, p.cs].forEach(o => { if (o && o.traverse) o.traverse(x => keep.add(x)); }); });
    let scene = null; room.group && room.group.parent && (scene = room.group.parent);
    if (!scene || !room.bbox) return;
    const isCourt = o => { let x = o; while (x) { if (court && x === court.group) return true; x = x.parent; } return false; };
    const b = room.bbox, ex = .45, top = (room.h || 6) + .6;
    const vol = new THREE.Box3(), mb = new THREE.Box3();
    vol.min.set(b.x0 - ex, -1.2, b.z0 - ex); vol.max.set(b.x1 + ex, top, b.z1 + ex);
    let n = 0;
    scene.traverse(o => {
      if (!o.isMesh) return;
      if (keep.has(o)) return;
      if (o.geometry && o.geometry.type === 'SphereGeometry') return;
      if (o.userData && o.userData.pick) return;
      if (o.userData && o.userData.geoRoom) return;
      if (KEEP_EXTRA.has(o)) return;
      if (isCourt(o)) return;
      mb.setFromObject(o);
      if (!isFinite(mb.min.x)) return;
      if (mb.intersectsBox(vol)) { o.visible = false; n++; }
    });
    room.hiddenStray = n;
  }

  /* ───────── 6b. القطع الفوتوغرافية: صور مقصوصة + إطارات حقيقية فوق الحيوط ───────── */
  const CUTS = { a1:{ f:'assets/pieces/a1.png', h:.56, ph:.94 }, a2:{ f:'assets/pieces/a2.png', h:.44, ph:.90 }, m1:{ f:'assets/pieces/m1.png', h:.58, ph:.96 } };
  const photoPieces = [];
  const pieceLoader = new THREE.TextureLoader();
  const shadowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), rg = g.createRadialGradient(64, 64, 3, 64, 64, 62);
    rg.addColorStop(0, 'rgba(0,0,0,.62)'); rg.addColorStop(.45, 'rgba(0,0,0,.30)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); return t;
  })();
  const poolTex = (() => {                                 // بقعة ضو دافية تحت الشمع
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), rg = g.createRadialGradient(64, 40, 2, 64, 64, 62);
    rg.addColorStop(0, 'rgba(255,236,196,.85)'); rg.addColorStop(.55, 'rgba(255,226,176,.30)'); rg.addColorStop(1, 'rgba(255,220,170,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); return t;
  })();
  function clearPhotoPieces() {
    photoPieces.forEach(p => { [p.m, p.sh, p.gl, p.pl, p.cs].forEach(o => { if (o) { o.parent && o.parent.remove(o); o.geometry && o.geometry.dispose(); } }); });
    photoPieces.length = 0;
  }
  function stoneTex(base, tint) {                        // حجر مصقول: بقع + عروق خفيفة
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 240; i++) {
      const x = Math.random() * 256, y = Math.random() * 256, r = 5 + Math.random() * 38;
      const v = Math.random() < .5 ? tint : 'rgba(12,10,9,.26)';
      const rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, v); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    g.strokeStyle = 'rgba(126,116,100,.10)'; g.lineWidth = 1.1;
    for (let i = 0; i < 6; i++) {
      g.beginPath(); let y = Math.random() * 256; g.moveTo(0, y);
      for (let x = 0; x <= 256; x += 16) { y += (Math.random() - .5) * 11; g.lineTo(x, y); }
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  const MAT_PLINTH = new THREE.MeshStandardMaterial({ map: stoneTex('#26221d', 'rgba(58,52,44,.32)'), color: 0xffffff, roughness: .93, metalness: .02, envMapIntensity: .25 });
  const MAT_PLINTH_TOP = new THREE.MeshStandardMaterial({ map: stoneTex('#332d26', 'rgba(74,66,56,.30)'), color: 0xffffff, roughness: .88, metalness: .02, envMapIntensity: .28 });
  const MAT_FRAME = new THREE.MeshStandardMaterial({ color: 0x1d1712, roughness: .55, metalness: .18, envMapIntensity: .5 });
  const MAT_PANEL = new THREE.MeshStandardMaterial({ map: stoneTex('#3a3126', 'rgba(96,80,58,.34)'), color: 0xffffff, roughness: .9, metalness: .02, envMapIntensity: .3 });
  function plinthMesh(w, h, d, x, z) {                    // بلوك حجري بسيط: قاعدة + جسم + طابق مشطوف
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), MAT_PLINTH);
    body.position.y = h / 2;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 1.10, .055, d * 1.10), MAT_PLINTH_TOP);
    cap.position.y = h + .027;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w * 1.10, .07, d * 1.10), MAT_PLINTH);
    base.position.y = .035;
    g.add(base, body, cap);
    g.position.set(x, 0, z);
    return g;
  }
  const usedSlots = {};                                   // ما نزيدش نستعمل نفس البلاصة جوج مرات
  function pickWall(room, wp) {                           // موقع حر على حيط حقيقي، بعيد على وسط الحيط (الوسط غالباً قوس)
    const sl = wallSlots(room, 1.5, .45);
    if (!sl.length) return null;
    const used = usedSlots[room.key] || (usedSlots[room.key] = []);
    const c = room.center;
    let best = null, bs = -1e9;
    sl.forEach(s => {
      let score = Math.hypot(s.x - c.x, s.z - c.z);
      used.forEach(u => {
        const gap = Math.hypot(s.x - u.x, s.z - u.z);
        const dot = s.n.x * u.n.x + s.n.z * u.n.z;
        if (gap < 4.5) score -= 300;
        if (dot > -.5) score -= 120;                                     // بغينا حيط مقابلة
      });
      if (score > bs) { bs = score; best = s; }
    });
    used.push({ x: best.x, z: best.z, n: best.n });
    return best;
  }
  function placePhotoPieces(room) {
    room.arts.forEach(art => {
      const id = art.a.id, cut = CUTS[id];
      const wp = new THREE.Vector3(); art.hit.getWorldPosition(wp);
      if (cut) {                                              // قطعة واقفة على بلوك حجري
        const tex = pieceLoader.load(TEX(cut.f)); tex.encoding = THREE.sRGBEncoding;
        const H = cut.h, W = H * (cut.ar || 1);
        const ph = cut.ph || .92;
        const pl = plinthMesh(Math.max(.42, W * 1.32), ph, .46, wp.x, wp.z);
        scene.add(pl);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H),
          new THREE.MeshBasicMaterial({ map: tex, color: 0xb8ac99, transparent: true, depthWrite: false, alphaTest: .02 }));
        const fit = () => { if (!tex.image) return; m.scale.set(tex.image.width / tex.image.height, 1, 1); };
        tex.onUpdate = fit; fit();
        m.position.set(wp.x, ph + .055 + H / 2, wp.z); m.renderOrder = 3;
        m.userData.pick = { type: 'art', art }; pickables.push(m);
        scene.add(m);
        const sh = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(.42, W * 1.32) * 2.1, .46 * 2.6),
          new THREE.MeshBasicMaterial({ map: shadowTex, color: 0x000000, transparent: true, depthWrite: false, opacity: .9 }));
        sh.rotation.x = -Math.PI / 2; sh.position.set(wp.x, .015, wp.z); sh.renderOrder = 2;
        scene.add(sh);
        const cs = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(.42, W * 1.32) * 1.5, .46 * 1.7),
          new THREE.MeshBasicMaterial({ map: shadowTex, color: 0x000000, transparent: true, depthWrite: false, opacity: .72 }));
        cs.rotation.x = -Math.PI / 2; cs.position.set(wp.x, ph + .058, wp.z); cs.renderOrder = 3;
        scene.add(cs);
        photoPieces.push({ art, room, m, sh, pl, cs, billboard: true });
        art.labelWorldY = ph + .055 + H + .16;
      } else {                                                // صورة مؤطرة على بلاطة عرض متحفية
        const sl = pickWall(room, wp);
        if (!sl) { art.labelWorldY = 1.9; return; }
        const n = sl.n, yaw = Math.atan2(n.x, n.z), y = 1.24, H = .95;
        const tex = pieceLoader.load(TEX('assets/frames/' + id + '.jpg')); tex.encoding = THREE.sRGBEncoding;
        const g = new THREE.Group();
        g.position.set(sl.x + n.x * .01, 0, sl.z + n.z * .01); g.rotation.y = yaw;
        room.group.add(g);
        const pw = 1.90, ph = 1.86, bt = .14;                // بلاطة العرض: رجل + جسم + حواف نحاس
        const mMat = (room.mats && room.mats.floor) ? (() => {            // رخام القاعة نفسها
          const mm = room.mats.floor.clone(); mm.map = room.mats.floor.map.clone(); mm.map.needsUpdate = true;
          mm.map.repeat.set(.85, .85); mm.map.offset.set(.04, .08); mm.roughness = .5; mm.side = THREE.FrontSide; mm.color.setHex(0x1a1714); mm.envMapIntensity = .05; return mm;
        })() : MAT_PANEL;
        const foot = new THREE.Mesh(unitBox, mMat); foot.scale.set(pw + .16, bt, .50); foot.position.set(0, bt / 2, .16); g.add(foot);
        const fsh = new THREE.Mesh(unitPlane, new THREE.MeshBasicMaterial({ map: shadowTex, color: 0x000000, transparent: true, depthWrite: false, opacity: .75 }));
        fsh.rotation.x = -Math.PI / 2; fsh.position.set(0, .012, .16); fsh.scale.set((pw + .16) * 1.5, .50 * 2.1, 1); fsh.renderOrder = 2; g.add(fsh);
        const body = new THREE.Mesh(unitBox, mMat); body.scale.set(pw, ph, .10); body.position.set(0, bt + ph / 2, .05); g.add(body);
        [-1, 1].forEach(sx => {
          const t = new THREE.Mesh(unitBox, MAT.brass); t.scale.set(.03, ph, .022); t.position.set(sx * (pw / 2 - .015), bt + ph / 2, .101); g.add(t);
        });
        const cap = new THREE.Mesh(unitBox, MAT.brass); cap.scale.set(pw, .03, .022); cap.position.set(0, bt + ph - .015, .101); g.add(cap);
        const kick = new THREE.Mesh(unitBox, MAT.brass); kick.scale.set(pw + .16, .035, .02); kick.position.set(0, bt - .018, .411); g.add(kick);
        const pq = plaque(art.a, g, 0, .72, .108, 0, 0, .60);
        // شمع الجدار: دراع + غطاء + بقعة ضو
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .34, 8), MAT.brass);
        arm.rotation.x = Math.PI / 2; arm.position.set(0, bt + ph + .02, .17); g.add(arm);
        const shade = new THREE.Mesh(new THREE.CylinderGeometry(.155, .115, .13, 18, 1, true), MAT.brass);
        shade.material.side = THREE.DoubleSide; shade.position.set(0, bt + ph - .015, .34); g.add(shade);
        const bulb = new THREE.Mesh(new THREE.CircleGeometry(.105, 18), new THREE.MeshBasicMaterial({ color: 0xfff4dc }));
        bulb.rotation.x = Math.PI / 2; bulb.position.set(0, bt + ph - .082, .34); g.add(bulb);
        const glow = new THREE.Mesh(new THREE.PlaneGeometry(.30, .30),
          new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .30 }));
        glow.position.set(0, bt + ph - .105, .33); g.add(glow);
        const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.62),
          new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .22 }));
        pool.position.set(0, y + .06, .104); g.add(pool);
        // الإطار + الصورة
        const back = new THREE.Mesh(unitBox, MAT_FRAME); back.position.set(0, y, .112); g.add(back);
        const lip = new THREE.Mesh(unitBox, MAT.brass); lip.position.set(0, y, .142); g.add(lip);
        const m = new THREE.Mesh(unitPlane, new THREE.MeshBasicMaterial({ map: tex, color: 0xc4b195 }));
        m.position.set(0, y, .155); m.renderOrder = 3; g.add(m);
        const fit = () => {
          const ar = tex.image ? tex.image.width / tex.image.height : .78;
          m.scale.set(H * ar, H, 1);
          back.scale.set(H * ar + .10, H + .10, .055);
          lip.scale.set(H * ar + .05, H + .05, .022);
        };
        tex.onUpdate = fit; fit();
        m.userData.pick = { type: 'art', art }; pickables.push(m);
        const sh = new THREE.Mesh(unitPlane, new THREE.MeshBasicMaterial({ map: shadowTex, color: 0x000000, transparent: true, depthWrite: false, opacity: .6 }));
        sh.position.set(0, y, .106); sh.renderOrder = 2; sh.scale.set(H * 1.2, H * 1.25, 1); g.add(sh);
        photoPieces.push({ art, room, m, sh, gl: g, pq, billboard: false });
        art.labelWorldY = y + H * .5 + .26;
      }
    });
  }

  /* Environment map (reflets réalistes sur l'argent / le cuivre / le verre) */
  function buildEnv() {
    const env = new THREE.Scene();
    env.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ color: 0x1b140d, side: THREE.BackSide })));
    [[0, 16, 0, 0xfff0d0, 5], [-12, 6, 8, 0xffb870, 2.2], [12, 6, -8, 0xffc88a, 2.2], [0, 5, -14, 0xffd9a8, 1.6], [0, 5, 14, 0xffd9a8, 1.6]].forEach(q => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(7, 1.2, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(q[3]).multiplyScalar(q[4]) }));
      m.position.set(q[0], q[1], q[2]); env.add(m);
    });
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, .04).texture; pm.dispose();
  }

  /* ───────── 6. Registres + géométrie ───────── */
  const CFG = { court: COURT }; ROOMS.forEach(r => (CFG[r.key] = r));
  const rooms = [], byKey = {}, arts = [], pickables = [], occluders = [], labels = [], obstacles = [], passes = [];
  const geoCache = {}; const cached = (k, f) => geoCache[k] || (geoCache[k] = f());
  const unitBox = new THREE.BoxGeometry(1, 1, 1), unitPlane = new THREE.PlaneGeometry(1, 1);
  function scaleUV(g, su, sv) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * su, a.getY(i) * sv); a.needsUpdate = true; return g; }
  function mesh(g, m, x, y, z, parent) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (parent) parent.add(o); return o; }

  function nameOf(key, l) {
    l = l || lang; const c = CFG[key];
    if (key === 'court') return I18N[l].court; if (key === 'my') return I18N[l].my;
    const s = M.SECTIONS[c.sec]; return l === 'fr' ? (s.fr || s.name) : s.name;
  }
  function makeLabel(w, h, draw) {                   // نص على canvas كيتعاود رسمو فـ تبديل اللغة (RTL-safe)
    const [c, x] = cv(w, h), tex = srgb(new THREE.CanvasTexture(c)); tex.anisotropy = 4;
    const l = { tex, redraw() { x.clearRect(0, 0, w, h); x.direction = lang === 'ar' ? 'rtl' : 'ltr'; draw(x, w, h); tex.needsUpdate = true; } };
    l.redraw(); labels.push(l); return l;
  }
  const FONT = (px, bold) => (bold ? 'bold ' : '') + px + 'px ' + (lang === 'ar' ? 'Amiri,Cairo,serif' : 'Cairo,sans-serif');

  /* ───────── 7. Salles: polygone, murs, portes en arc ───────── */
  function polyOf(c) {
    if (c.shape === 'oct') { const R = c.ap / Math.cos(Math.PI / 8), p = []; for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; p.push({ x: c.cx + R * Math.cos(a), z: c.cz + R * Math.sin(a) }); } return p; }
    return [{ x: c.x0, z: c.z0 }, { x: c.x1, z: c.z0 }, { x: c.x1, z: c.z1 }, { x: c.x0, z: c.z1 }];
  }
  function makeRoom(cfg) {
    const poly = polyOf(cfg), ctr = cfg.shape === 'oct' ? { x: cfg.cx, z: cfg.cz } : { x: (cfg.x0 + cfg.x1) / 2, z: (cfg.z0 + cfg.z1) / 2 };
    const edges = poly.map((a, i) => {
      const b = poly[(i + 1) % poly.length], dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz), d = { x: dx / len, z: dz / len };
      let n = { x: -d.z, z: d.x }; if (n.x * (ctr.x - a.x) + n.z * (ctr.z - a.z) < 0) n = { x: -n.x, z: -n.z };
      return { a, b, len, dir: d, n, doors: [] };
    });
    const xs = poly.map(p => p.x), zs = poly.map(p => p.z);
    const room = { cfg, key: cfg.key, poly, edges, center: V3(ctr.x, 0, ctr.z), h: cfg.h, group: new THREE.Group(), mats: matsFor(cfg.pal), pal: PAL[cfg.pal],
      bbox: { x0: Math.min.apply(null, xs), x1: Math.max.apply(null, xs), z0: Math.min.apply(null, zs), z1: Math.max.apply(null, zs) },
      doors: [], arts: [], lanterns: [], nbrs: [], items: [], state: 'cold', lastActive: 0,
      inside: (x, z, r) => edges.every(e => (x - e.a.x) * e.n.x + (z - e.a.z) * e.n.z >= (r || 0)) };
    scene.add(room.group); rooms.push(room); byKey[cfg.key] = room;
    cfg.doors.forEach(d => {                          // ربط الأبواب بالحيط المناسب
      const e = edges.find(e => { const dx = d.x - e.a.x, dz = d.z - e.a.z, t = dx * e.dir.x + dz * e.dir.z; return Math.abs(dx * e.n.x + dz * e.n.z) < .06 && t >= 0 && t <= e.len; });
      if (!e) { console.warn('door off wall', cfg.key, d); return; }
      e.doors.push({ t: (d.x - e.a.x) * e.dir.x + (d.z - e.a.z) * e.dir.z, x: d.x, z: d.z, to: d.to });
      room.doors.push({ x: d.x, z: d.z, n: e.n, to: d.to });
      if (!passes.some(p => Math.abs(p.x - d.x) < .1 && Math.abs(p.z - d.z) < .1)) passes.push({ x: d.x, z: d.z, n: e.n });
    });
    edges.forEach(e => e.doors.sort((a, b) => a.t - b.t));
    return room;
  }
  function addObstacle(room, x0, x1, z0, z1) { const o = { x0, x1, z0, z1 }; obstacles.push(o); room.obst = (room.obst || []).concat(o); }

  function polyMesh(room, mat, y, ceil) {            // أرضية / سقف من polygon (مربع أو مثمن)
    const sh = new THREE.Shape(); room.poly.forEach((p, i) => { const sy = ceil ? p.z : -p.z; i ? sh.lineTo(p.x, sy) : sh.moveTo(p.x, sy); });
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat); m.rotation.x = ceil ? ROT : -ROT; m.position.y = y; m.receiveShadow = !ceil; room.group.add(m); return m;
  }

  function buildWalls(room) {
    const m = room.mats, H = room.h, yS = DH - DW / 2;
    room.edges.forEach(e => {
      const yaw = Math.atan2(e.n.x, e.n.z), u = { x: e.n.z, z: -e.n.x };          // u = اتجاه x المحلي ديال plane
      const put = (o, cx, cz, y) => { o.position.set(cx + e.n.x * .02, y, cz + e.n.z * .02); o.rotation.y = yaw; room.group.add(o); return o; };
      const strip = (t0, t1, y0, y1, mat, tile) => {
        const w = t1 - t0, h = y1 - y0; if (w < .02) return;
        const o = new THREE.Mesh(scaleUV(new THREE.PlaneGeometry(w, h), w / tile[0], h / tile[1]), mat);
        put(o, e.a.x + e.dir.x * (t0 + t1) / 2, e.a.z + e.dir.z * (t0 + t1) / 2, (y0 + y1) / 2); occluders.push(o);
      };
      const ledge = (t0, t1, y, h, d, mat) => {          // plinthe / corniche: علبة رقيقة ملصوقة فـ الحيط
        const w = t1 - t0; if (w < .02) return;
        const o = new THREE.Mesh(unitBox, mat); o.scale.set(w, h, d);
        put(o, e.a.x + e.dir.x * (t0 + t1) / 2, e.a.z + e.dir.z * (t0 + t1) / 2, y); o.translateZ(d / 2); return o;
      };
      let cur = 0; const spans = [];
      e.doors.forEach(d => { spans.push([cur, d.t - DW / 2]); cur = d.t + DW / 2; }); spans.push([cur, e.len]);
      spans.forEach(s => { strip(s[0], s[1], 0, 2.4, m.zwall, [1.2, 1.2]); strip(s[0], s[1], 2.4, 2.47, MAT.gold, [1, 1]); strip(s[0], s[1], 2.47, DH, m.plaster, [2, 2]); ledge(s[0], s[1], .06, .12, .04, MAT.gold); });
      strip(0, e.len, DH, H, m.plaster, [2, 2]);
      ledge(0, e.len, H - .06, .12, .05, MAT.white);

      e.doors.forEach(d => {                          // قوس الباب: spandrels + trim + jambs + sign + hit
        const L = new THREE.Shape(); L.moveTo(0, DH); L.lineTo(0, yS); L.absarc(DW / 2, yS, DW / 2, Math.PI, ROT, true); L.lineTo(0, DH);
        const R = new THREE.Shape(); R.moveTo(DW, DH); R.lineTo(DW, yS); R.absarc(DW / 2, yS, DW / 2, 0, ROT, false); R.lineTo(DW, DH);
        const dm = m.plaster.clone(); dm.side = THREE.DoubleSide;
        [L, R].forEach(sh => put(new THREE.Mesh(new THREE.ShapeGeometry(sh), dm), d.x - u.x * DW / 2, d.z - u.z * DW / 2, 0));
        const trim = put(new THREE.Mesh(cached('trim', () => new THREE.TorusGeometry(DW / 2, .05, 8, 32, Math.PI)), MAT.gold), d.x, d.z, yS); trim.translateZ(.015);
        [-1, 1].forEach(sd => { const j = put(new THREE.Mesh(unitBox, MAT.wood), d.x + u.x * sd * (DW / 2 + .03), d.z + u.z * sd * (DW / 2 + .03), DH / 2); j.scale.set(.12, DH, .16); });
        const lab = makeLabel(1024, 230, (x, w, h) => {
          const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b2926'); g.addColorStop(1, '#1b1a18'); x.fillStyle = g; x.fillRect(0, 0, w, h);
          x.strokeStyle = '#D4AF37'; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = '#E8C766'; x.textAlign = 'center'; x.textBaseline = 'middle';
          x.font = FONT(lang === 'ar' ? 96 : 76, true); x.fillText(nameOf(d.to), w / 2, h * .45);
          const o = lang === 'ar' ? 'fr' : 'ar'; x.fillStyle = '#b5a38a'; x.direction = o === 'ar' ? 'rtl' : 'ltr'; x.font = (o === 'ar' ? '36px Amiri,serif' : '34px Cairo,sans-serif'); x.fillText(nameOf(d.to, o), w / 2, h * .82);
        });
        const sign = put(new THREE.Mesh(unitPlane, new THREE.MeshBasicMaterial({ map: lab.tex })), d.x, d.z, DH + .42); sign.scale.set(2.2, .5, 1); sign.translateZ(.03);
        if (room.key === 'court') sign.userData.entranceSign = true;   // لافتات الفناء كتبقى فوق الأبواب
        const hit = put(new THREE.Mesh(unitPlane, MAT.hit), d.x, d.z, DH / 2 - .1); hit.scale.set(DW - .2, DH - .2, 1);
        sign.userData.pick = hit.userData.pick = { type: 'door', to: d.to, room };
        pickables.push(sign, hit);
      });
    });
  }

  function addLantern(room, x, z, yy) {              // قنديل معلق (+ ضو من pool)
    const y = yy == null ? room.h - 1.5 : yy, g = new THREE.Group();
    mesh(cached('lch', () => new THREE.CylinderGeometry(.012, .012, .9, 4)), MAT.brass, 0, .75, 0, g);
    mesh(cached('lcp', () => new THREE.ConeGeometry(.25, .22, 8)), MAT.brass, 0, .3, 0, g);
    mesh(cached('lcb', () => new THREE.CylinderGeometry(.2, .16, .5, 8)), MAT.lantern, 0, 0, 0, g);
    mesh(cached('lcg', () => new THREE.CylinderGeometry(.12, .05, .14, 8)), MAT.brass, 0, -.3, 0, g);
    g.position.set(x, y, z); room.group.add(g); room.lanterns.push({ pos: V3(x, y, z) });
    const fl = mesh(cached('lcf', () => new THREE.SphereGeometry(.042, 16, 12)),
      new THREE.MeshBasicMaterial({ color: 0xffd9a2, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending }), 0, .02, 0, g);
    fl.scale.set(1, 1.6, 1);
    const gl = mesh(unitPlane, new THREE.MeshBasicMaterial({ map: poolTex, color: 0xffb877, transparent: true, opacity: .16, depthWrite: false, blending: THREE.AdditiveBlending }), 0, .02, .13, g);
    gl.scale.set(.5, .5, 1);
    (room.flames = room.flames || []).push({ fl, gl, ph: Math.random() * 6.28, pos: V3(x, y, z) });
  }

  function ledStrips(room) {                          // شرائط ضو LED فـ السقف (تصميم عصري)
    const b = room.bbox, w = b.x1 - b.x0, d = b.z1 - b.z0, alongX = w >= d, len = (alongX ? w : d) * .62, n = 2, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
    for (let i = 0; i < n; i++) {
      const off = ((i + 1) / (n + 1) - .5) * (alongX ? d : w), o = mesh(unitBox, LED, alongX ? cx : cx + off, room.h - .05, alongX ? cz + off : cz, room.group);
      o.scale.set(alongX ? len : .12, .03, alongX ? .12 : len);
    }
  }
  function buildShell(room, noCeil) {
    polyMesh(room, room.mats.floor, 0, false);
    if (!noCeil) { polyMesh(room, room.mats.ceil, room.h - .02, true); ledStrips(room); }
    buildWalls(room);
  }

  /* ───────── 8. Cour centrale (riad) ───────── */
  function buildCourtyard() {
    const room = makeRoom(COURT);
    room.mats.plaster.color.set(0xc2b08e); room.mats.plaster.bumpMap = null;   // جص دافئ + أخف على الهاتف
    [room.mats.plaster, room.mats.floor, room.mats.zwall].forEach(m => m.envMapIntensity = .12);
    room.mats.floor.color.set(0x877a64); room.mats.floor.userData.tint = 0x877a64;
    buildShell(room, true); const g = room.group;
    g.children.slice().forEach(o => { if (o.isMesh && o.material === room.mats.ceil) g.remove(o); });   // الفناء مفتوح على السماء
    /* الفناء هندسي: زليج 0–2.4م + جص دافئ فوقو + أرضية رخام + سماء غروب */
    const sky = mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ map: skyTex(), fog: false, toneMapped: false }), 0, 15, 0, g); sky.rotation.x = ROT; skyPlane = sky;
    const sun = new THREE.DirectionalLight(0xc2cfe8, .26); sun.position.set(3, 15, 4); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
    
    /* ── مدخل الفناء الحقيقي فوق البانوراما (طلب خديجة: بحال الصورة تقريباً) ──
       نافورة مثمنة بالزليج فالوسط، أشجار مقصوصة فالأركان، قناديل نحاسية،
       بنكات على الحيوط، وطابي أحمر من المدخل حتى النافورة. مجموعة وحدة
       userData.entrance باش hideProps ما يخفيهاش؛ الحيوط/الأرضية كيبقاو صورة. */
    const eg = new THREE.Group(); eg.userData.entrance = true; g.add(eg); room.entrance = eg;
    const stoneM = new S({ color: 0xa59476, roughness: .5, metalness: .03, envMapIntensity: .55 });
    const RIM = 2.95, IN = 2.42, TOP = .74, WALL = .58;
    mesh(scaleUV(new THREE.CylinderGeometry(RIM, RIM + .04, WALL, 8, 1, true), 16, 1.6), room.mats.zwall, 0, WALL / 2, 0, eg);
    mesh(scaleUV(new THREE.CylinderGeometry(IN, IN, WALL, 8, 1, true), 14, 1.6), room.mats.zwall, 0, WALL / 2, 0, eg);
    const rim = mesh(new THREE.RingGeometry(IN, RIM, 8, 1), stoneM, 0, TOP, 0, eg); rim.rotation.x = -ROT; rim.rotation.z = Math.PI / 8;
    const trimRing = mesh(new THREE.TorusGeometry(RIM - .02, .028, 8, 8), MAT.brass, 0, TOP - .02, 0, eg);
    trimRing.rotation.x = ROT; trimRing.rotation.z = Math.PI / 8;
    mesh(new THREE.CylinderGeometry(RIM + .09, RIM + .13, .09, 8), stoneM, 0, .045, 0, eg);
    room.water = mesh(new THREE.CircleGeometry(IN - .03, 48),
      new S({ color: 0x083a47, emissive: 0x0a3d47, emissiveIntensity: .38, roughness: .08, metalness: .55, envMapIntensity: 1.6, transparent: true, opacity: .96 }),
      0, TOP - .15, 0, eg); room.water.rotation.x = -ROT;
    room.ripples = [.55, 1.05].map((r, i) => {        // تموجات خفيفة على الماء
      const rp = mesh(new THREE.TorusGeometry(r, .012, 6, 40),
        new THREE.MeshBasicMaterial({ color: 0x9fd8e8, transparent: true, opacity: .35, depthWrite: false }), 0, TOP - .135, 0, eg);
      rp.rotation.x = ROT; rp.userData.ph = i * .5; return rp;
    });
    /* عمود النافورة: حجر + حوض صغير + رأس نحاسي مضيء */
    const prof = [[.0,0],[.32,0],[.27,.10],[.18,.28],[.135,.60],[.135,.80],[.24,.88],[.30,.94],[.28,1.0],[.14,1.04],[.10,1.12],[.0,1.14]]
      .map(q => new THREE.Vector2(q[0], q[1]));
    mesh(new THREE.LatheGeometry(prof, 24), stoneM, 0, TOP - .15, 0, eg);
    mesh(new THREE.CylinderGeometry(.10, .145, .07, 14), MAT.brass, 0, TOP + 1.0, 0, eg);
    mesh(new THREE.SphereGeometry(.062, 14, 10), new S({ color: 0xe4f4fb, emissive: 0x74cfe6, emissiveIntensity: 1.3 }), 0, TOP + 1.07, 0, eg);
    addObstacle(room, -3.1, 3.1, -3.1, 3.1);
    /* بنكات على الحيوط الجانبية */
    [[-8.35, -4.6, ROT], [-8.35, 4.6, ROT], [8.35, -4.6, -ROT], [8.35, 4.6, -ROT]].forEach(b => bench(room, b[0], b[1], b[2], eg));
    /* أشجار برتقال مقصوصة فالأركان: أصيص طيني + جذع + كرتين خضر + برتقال */
    const potM = new S({ color: 0x96502e, roughness: .85 }), leafM = new S({ color: 0x26511f, roughness: .92, flatShading: true }),
          leaf2M = new S({ color: 0x32682a, roughness: .92, flatShading: true }), orangeM = new S({ color: 0xd97a1e, roughness: .55 });
    const potGeo = new THREE.LatheGeometry([[.30,0],[.42,.06],[.46,.42],[.52,.52],[.50,.60],[.42,.60]].map(q => new THREE.Vector2(q[0], q[1])), 14);
    [[-7, -7], [7, -7], [-7, 7], [7, 7]].forEach((p, ti) => {
      mesh(potGeo, potM, p[0], 0, p[1], eg);
      mesh(cached('trunk', () => new THREE.CylinderGeometry(.055, .085, 1.05, 7)), MAT.wood, p[0], 1.05, p[1], eg);
      mesh(cached('topiary', () => new THREE.IcosahedronGeometry(.82, 1)), leafM, p[0], 2.15, p[1], eg);
      const f2 = mesh(cached('topiary2', () => new THREE.IcosahedronGeometry(.54, 1)), leaf2M, p[0] + (ti % 2 ? .34 : -.34), 2.62, p[1] + (ti < 2 ? .2 : -.2), eg);
      f2.rotation.y = ti * 1.3;
      for (let i = 0; i < 3; i++) { const a = ti * 1.7 + i * 2.1;
        mesh(cached('orange', () => new THREE.SphereGeometry(.085, 9, 7)), orangeM, p[0] + Math.cos(a) * .72, 1.95 + (i % 2) * .45, p[1] + Math.sin(a) * .72, eg); }
      addObstacle(room, p[0] - .62, p[0] + .62, p[1] - .62, p[1] + .62);
    });
    /* أعمدة قناديل نحاسية حول النافورة: توهج emissive بلا أضواء جديدة */
    [[-3.7, -3.7], [3.7, -3.7], [-3.7, 3.7], [3.7, 3.7]].forEach((p, li) => {
      mesh(cached('lampbase', () => new THREE.CylinderGeometry(.16, .20, .10, 10)), MAT.brass, p[0], .05, p[1], eg);
      mesh(cached('lamppole', () => new THREE.CylinderGeometry(.032, .045, 2.15, 8)), MAT.brass, p[0], 1.12, p[1], eg);
      mesh(cached('lampcap', () => new THREE.ConeGeometry(.27, .24, 8)), MAT.brass, p[0], 2.48, p[1], eg);
      mesh(cached('lampglow', () => new THREE.CylinderGeometry(.155, .125, .42, 8)), MAT.lantern, p[0], 2.20, p[1], eg);
      mesh(cached('lampfin', () => new THREE.SphereGeometry(.05, 9, 7)), MAT.brass, p[0], 1.94, p[1], eg);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: poolTex, color: 0xffb877, transparent: true, opacity: .32, depthWrite: false, blending: THREE.AdditiveBlending }));
      halo.scale.set(1.15, 1.15, 1); halo.position.set(p[0], 2.22, p[1]); eg.add(halo);
      if (li % 2 === 0) room.lanterns.push({ pos: new THREE.Vector3(p[0], 2.22, p[1]) });   // جوج قناديل كيغذيو pool الأضواء، بلا أضواء جديدة
      addObstacle(room, p[0] - .22, p[0] + .22, p[1] - .22, p[1] + .22);
    });
    /* غبار ضوئي فـ الشعاع */
    const N = 48, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pos[i * 3] = (rnd() - .5) * 8; pos[i * 3 + 1] = rnd() * 8 + .5; pos[i * 3 + 2] = (rnd() - .5) * 8; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    room.dust = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffe2a8, size: .06, transparent: true, opacity: .55, depthWrite: false })); eg.add(room.dust);
    /* مدخل المتحف: طابي أحمر مزخرف من الباب حتى النافورة + قوس وباب خشبي ورا الزائر */
    const trimM = new S({ color: 0xd4af37, metalness: .65, roughness: .42 });
    const cp = (w, d, x, z, y, m) => { const c = mesh(new THREE.PlaneGeometry(w, d), m, x, y, z, eg); c.rotation.x = -ROT; return c; };
    cp(2.45, 5.65, 0, 6.05, .018, trimM); cp(2.2, 5.4, 0, 6.05, .026, room.mats.rug);
    [-1.5, 1.5].forEach(x => mesh(new THREE.BoxGeometry(.5, 3.6, .5), MAT.stone, x, 1.8, 8.75, eg));
    mesh(new THREE.BoxGeometry(3.5, .5, .5), MAT.stone, 0, 3.85, 8.75, eg);
    mesh(new THREE.TorusGeometry(1.25, .1, 8, 28, Math.PI), MAT.brass, 0, 3.6, 8.82, eg);
    [-.62, .62].forEach(x => mesh(new THREE.BoxGeometry(1.18, 3.3, .12), MAT.wood, x, 1.65, 8.92, eg));
    for (let i = 0; i < 4; i++) [-.62, .62].forEach(x => mesh(new THREE.SphereGeometry(.05, 6, 4), MAT.brass, x + (i % 2 ? .25 : -.25), .6 + i * .72, 8.84, eg));
    if (!weak) {                                                          // الشمس كتعطي ظلال حقيقية: نافورة، أشجار، بنكات، قوس المدخل
      sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = sc.bottom = -12; sc.right = sc.top = 12; sc.near = 1; sc.far = 40;
      sun.shadow.bias = -.0008; sun.shadow.normalBias = .03; sc.updateProjectionMatrix();
      /* الظل غير من أثاث المدخل (نافورة/شجر/قناديل/بنكات) — الحيوط والأرضية كيستقبلو بلا ما يرسمو فـ shadow map */
      g.traverse(o => { if (o.isMesh && !o.material.transparent) o.receiveShadow = true; });
      eg.traverse(o => { if (!o.isMesh || o.material.transparent || o.isSprite) return; const t = o.geometry.type; if (t !== 'PlaneGeometry' && t !== 'ShapeGeometry') o.castShadow = true; });
      renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;   // ظل ثابت: كيترسم مرة وحدة
    }
    room.state = 'loaded'; room.start = { x: 0, z: 5.5, yaw: 0 };
    return room;
  }
  function bench(room, x, z, rot, parent) {          // bench (خشب + وسادة)
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; (parent || room.group).add(g);
    mesh(unitBox, MAT.wood, 0, .42, 0, g).scale.set(2.2, .08, .55);
    mesh(unitBox, MAT.cushion, 0, .49, 0, g).scale.set(2.1, .08, .5);
    [-1, 1].forEach(s => mesh(unitBox, MAT.wood, s * .95, .2, 0, g).scale.set(.1, .4, .5));
    const c = Math.cos(rot), s2 = Math.sin(rot), hw = 1.2 * Math.abs(c) + .35 * Math.abs(s2), hd = 1.2 * Math.abs(s2) + .35 * Math.abs(c);
    addObstacle(room, x - hw, x + hw, z - hd, z + hd);
  }

  /* ───────── 9. Modèles d'artefacts (théière / plat / plateau / cadre) ───────── */
  const CROP = { a2: [630 / 1200, 630 / 896], m1: [.66, .66] };         // مركز الطبق/الصينية فـ الصورة
  const P2 = (x, y) => new THREE.Vector2(x, y);
  function makeModel(a) {
    const g = new THREE.Group();
    if (a.type === 'teapot') return teapotModel(g);
    if (a.type === 'disc' || a.type === 'tray') return discModel(g, a);
    if (['fibula', 'necklace', 'bracelets', 'jbox', 'diadem'].indexOf(a.type) >= 0) return jewelModel(g, a);
    if (['msopen', 'codex', 'qalam'].indexOf(a.type) >= 0) return msModel(g, a);
    if (['handira', 'jar', 'basin'].indexOf(a.type) >= 0) return craftModel(g, a);
    if (['armillary', 'chest', 'inscription'].indexOf(a.type) >= 0) return histModel(g, a);
    if (['camera', 'album'].indexOf(a.type) >= 0) return photoModel(g, a);
    if (GEO_MODEL_TYPES.indexOf(a.type) >= 0) return garmentModel(g, a);
    return pictureModel(g);
  }
  function teapotModel(g) {
    const SILVER = new S({ color: 0xdadde4, metalness: 1, roughness: .17, envMapIntensity: 1.5 });
    const TRIM = new S({ color: 0xb08a3a, metalness: .95, roughness: .3, envMapIntensity: 1.3 });
    const body = [P2(0,0),P2(.225,0),P2(.262,.014),P2(.298,.072),P2(.332,.186),P2(.34,.30),P2(.326,.40),P2(.286,.482),P2(.226,.545),P2(.168,.578),P2(.142,.60),P2(.142,.626)];
    mesh(cached('tp1', () => new THREE.LatheGeometry(body, 64)), SILVER, 0, 0, 0, g);
    const lid = [P2(0,.626),P2(.147,.626),P2(.153,.638),P2(.126,.672),P2(.072,.696),P2(.026,.708),P2(0,.712)];
    mesh(cached('tp2', () => new THREE.LatheGeometry(lid, 48)), SILVER, 0, 0, 0, g);
    mesh(cached('tp3', () => new THREE.CylinderGeometry(.011,.016,.028,10)), TRIM, 0, .722, 0, g);
    mesh(cached('tp4', () => new THREE.SphereGeometry(.029, 16, 12)), TRIM, 0, .744, 0, g);
    const r1 = mesh(cached('tp5', () => new THREE.TorusGeometry(.246,.011,8,48)), TRIM, 0, .022, 0, g); r1.rotation.x = ROT;
    const r2 = mesh(cached('tp6', () => new THREE.TorusGeometry(.331,.009,8,64)), TRIM, 0, .40, 0, g); r2.rotation.x = ROT;
    const r3 = mesh(cached('tp7', () => new THREE.TorusGeometry(.152,.007,8,48)), TRIM, 0, .628, 0, g); r3.rotation.x = ROT;
    mesh(cached('tp8', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(.30,.13,0),V3(.43,.19,0),V3(.515,.315,0),V3(.558,.46,0),V3(.572,.552,0)]), 40, .044, 12)), SILVER, 0, 0, 0, g);
    const tip = mesh(cached('tp9', () => new THREE.CylinderGeometry(.038,.048,.075,14)), SILVER, .578, .588, 0, g); tip.rotation.z = -.22;
    mesh(cached('tp10', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-.302,.43,0),V3(-.44,.492,0),V3(-.487,.30,0),V3(-.418,.15,0),V3(-.302,.108,0)]), 44, .029, 12)), SILVER, 0, 0, 0, g);
    return { obj: g, w: 1.12, h: .78, d: .72, setTexture() {}, clear() {} };
  }
  function discModel(g, a) {
    const tray = a.type === 'tray', mat = new S({ color: 0x6b4a2a, roughness: tray ? .3 : .45, metalness: tray ? .7 : .05 });
    mesh(cached('dc1', () => new THREE.CircleGeometry(.55, 64)), mat, 0, .64, .03, g);
    mesh(cached('dc2', () => new THREE.TorusGeometry(.55, .035, 8, 64)), tray ? MAT.gold : new S({ color: 0x1c3a8a, roughness: .35 }), 0, .64, .03, g);
    mesh(cached('dc3', () => new THREE.CylinderGeometry(.55, .5, .05, 64)), new S({ color: 0x25406f, roughness: .5, metalness: .05 }), 0, .64, 0, g).rotation.x = ROT;   // ceramic body, not a brass dome
    mesh(cached('dc4', () => new THREE.CylinderGeometry(.2, .26, .05, 24)), MAT.gold, 0, .025, 0, g);
    mesh(cached('dc5', () => new THREE.CylinderGeometry(.025, .025, .62, 8)), MAT.gold, 0, .33, -.02, g);
    return { obj: g, w: 1.15, h: 1.22, d: .3,
      setTexture(t) {
        const d = CROP[a.id] || [.7, .7], c = t.clone(); c.repeat.set(d[0], d[1]); c.offset.set((1 - d[0]) / 2, (1 - d[1]) / 2); c.needsUpdate = true;
        if (mat.map) mat.map.dispose(); mat.map = c; mat.color.set(0xffffff); mat.needsUpdate = true;
      },
      clear() { if (mat.map) { mat.map.dispose(); mat.map = null; } mat.color.set(0x6b4a2a); mat.needsUpdate = true; } };
  }
  function pictureModel(g) {
    const mat = new S({ color: 0x6b4a2a, roughness: .7 });
    const frame = mesh(unitBox, MAT.gold, 0, 0, 0, g), pic = mesh(unitPlane, mat, 0, 0, .04, g), stand = mesh(unitBox, MAT.gold, 0, .03, -.05, g);
    stand.scale.set(.5, .06, .3);
    const mdl = { obj: g, w: 1, h: 1.2, d: .3, stand, onFit: null };
    function fit(w, h) {
      const k = Math.min(1 / w, 1.15 / h), pw = w * k, ph = h * k;
      pic.scale.set(pw, ph, 1); frame.scale.set(pw + .1, ph + .1, .06);
      pic.position.set(0, .17 + ph / 2, .04); frame.position.set(0, .17 + ph / 2, 0);
      mdl.h = ph + .22; mdl.w = pw + .1; if (mdl.onFit) mdl.onFit();
    }
    fit(.82, 1);
    mdl.setTexture = t => { mat.map = t; mat.emissiveMap = t; mat.emissive.set(0xffffff); mat.emissiveIntensity = .32; mat.color.set(0xffffff); mat.needsUpdate = true; fit(t.image.width, t.image.height); };
    mdl.clear = () => { mat.map = null; mat.emissiveMap = null; mat.emissive.set(0); mat.color.set(0x6b4a2a); mat.needsUpdate = true; fit(.82, 1); };
    return mdl;
  }

  /* placeArtifact: كيحط قطعة (model + ظل + hit box) فـ أي parent */
  /* GLB (models.js or a.model): loaded with the room, disposed with it; the picture stays if it fails */
  const modelUrl = a => a.model || (window.MATHAFI_MODELS || {})[a.id];
  const glbNote = m => { const n = $('glbState'); n.textContent = m; n.hidden = !m; clearTimeout(glbNote.t); if (m) glbNote.t = setTimeout(() => { n.hidden = true; }, 5000); };
  function freeGlb(o) { o.traverse(c => { if (c.geometry) c.geometry.dispose(); if (c.material) [].concat(c.material).forEach(m => { Object.values(m).forEach(v => v && v.isTexture && v.dispose()); m.dispose(); }); }); }
  function loadGlb(art) {
    const url = modelUrl(art.a); if (!url || art.glbReq || !THREE.GLTFLoader) return;
    const req = art.glbReq = {}, fail = () => glbNote(lang === 'fr' ? 'Modèle 3D indisponible : image affichée' : 'تعذر تحميل المجسم، كنعرضو الصورة');
    new THREE.GLTFLoader().load(url, gl => {
      const o = gl.scene; if (art.glbReq !== req) return freeGlb(o);
      const box = new THREE.Box3().setFromObject(o), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), k = art.s / (Math.max(size.x, size.y, size.z) || 1);
      const wrap = new THREE.Group(); o.position.set(o.position.x - c.x, o.position.y - box.min.y, o.position.z - c.z); wrap.scale.setScalar(k); wrap.add(o);
      art.g.add(wrap); art.glb = wrap; art.mdl.obj.visible = false; glbNote('');
    }, e => { if (art.glbReq === req && e.lengthComputable) glbNote((lang === 'fr' ? 'Chargement 3D ' : 'تحميل المجسم ') + Math.round(e.loaded / e.total * 100) + '%'); }, fail);
  }
  function dropGlb(art) { art.glbReq = null; if (art.glb) { art.g.remove(art.glb); freeGlb(art.glb); art.glb = null; art.mdl.obj.visible = true; } }

  function placeArtifact(room, a, parent, pos, rotY, s, opt) {
    opt = opt || {};
    const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = rotY || 0; parent.add(g);
    const mdl = makeModel(a); mdl.obj.scale.setScalar(s); g.add(mdl.obj);
    if (!weak) mdl.obj.traverse(o => { if (o.isMesh) o.castShadow = true; });
    if (opt.hung && mdl.stand) mdl.stand.visible = false;
    if (!opt.hung) { const sh = mesh(unitPlane, MAT.shadow, 0, .006, 0, g); sh.rotation.x = -ROT; sh.scale.set(Math.max(mdl.w, .8) * s * 1.35, Math.max(mdl.w, .8) * s * .85, 1); }
    const hit = mesh(unitBox, MAT.hit, 0, 0, 0, g);
    const fit = () => { hit.scale.set((mdl.w + .2) * s, (mdl.h + .1) * s, Math.max(mdl.d, .4) * s); hit.position.set(0, mdl.h * s / 2, 0); }; fit(); mdl.onFit = fit;
    const art = { a, room, g, mdl, hit, s, hero: !!opt.hero, hung: !!opt.hung, tex: null, url: a.img };
    hit.userData.pick = { type: 'art', art }; room.arts.push(art); arts.push(art); pickables.push(hit);
    art.mark = mesh(cached('mark', () => new THREE.OctahedronGeometry(.040)),
      new THREE.MeshBasicMaterial({ color: 0xd8b36a, transparent: true, opacity: .88 }), 0, mdl.h * s + .20, 0, g);
    art.markPhase = arts.length * 1.37;
    const mring = mesh(cached('markring', () => new THREE.TorusGeometry(.068, .005, 6, 24)),
      new THREE.MeshBasicMaterial({ color: 0xc9a24d, transparent: true, opacity: .45 }), 0, 0, 0, art.mark);
    mring.rotation.x = ROT;
    art.mark.userData.pick = hit.userData.pick; pickables.push(art.mark);
    return art;
  }

  const clip = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
  function plaque(a, parent, x, y, z, rotX, rotY, w) {   // لوحة صغيرة: العنوان + الفترة (AR/FR)
    const lab = makeLabel(512, 128, (c, W, H) => {
      c.fillStyle = '#3b2a14'; c.fillRect(0, 0, W, H); c.strokeStyle = '#D4AF37'; c.lineWidth = 4; c.strokeRect(4, 4, W - 8, H - 8);
      c.fillStyle = '#F1E7D6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(40, true); c.fillText(clip(tx(a, 'title'), 24), W / 2, H * .4);
      c.fillStyle = '#D4AF37'; c.font = FONT(30, false); c.fillText(tx(a, 'era'), W / 2, H * .77);
    });
    const p = mesh(unitPlane, new THREE.MeshBasicMaterial({ map: lab.tex, transparent: true, opacity: 1 }), x, y, z, parent); p.scale.set(w, w / 4, 1); p.rotation.set(rotX || 0, rotY || 0, 0); return p;
  }

  /* ───────── 10. Rofof (étagères en cèdre sculpté) + vitrines + props ───────── */
  function filler(g, x, y, z, i) {                    // زينة (ماشي قطع متحفية) باش الرفوف تبان عامرة
    const k = i % 4, tone = [0x1c3a8a, 0xb8643a, 0xe8dcc0, 0x2f6b4e][(i >> 1) % 4], m = new S({ color: tone, roughness: .4, metalness: k === 1 ? .8 : .05, side: THREE.DoubleSide });
    if (k === 0) mesh(cached('fj', () => new THREE.LatheGeometry([P2(0, 0), P2(.1, 0), P2(.17, .12), P2(.15, .26), P2(.08, .32), P2(.1, .38), P2(0, .38)], 16)), m, x, y, z, g);
    else if (k === 1) mesh(cached('fb', () => new THREE.SphereGeometry(.2, 16, 8, 0, 2 * Math.PI, ROT, ROT)), m, x, y + .2, z, g);
    else if (k === 2) { for (let b = 0; b < 3; b++) { const o = mesh(unitBox, new S({ color: [0x5a2a1a, 0x2a3a2a, 0x7a5a2a][b], roughness: .8 }), x, y + .04 + b * .08, z, g); o.scale.set(.3 - b * .02, .075, .2); o.rotation.y = (b - 1) * .15; } }
    else { mesh(cached('fc', () => new THREE.CylinderGeometry(.03, .06, .3, 8)), MAT.brass, x, y + .15, z, g); mesh(cached('ff', () => new THREE.SphereGeometry(.035, 8, 6)), new THREE.MeshBasicMaterial({ color: 0xffd28a }), x, y + .33, z, g); }
  }

  function buildShelf(room, sp) {                      // sp: {x,z,n,u,levels,per,slots:[art|null],mat}
    const g = new THREE.Group(), W = sp.per * .85 + .2, D = .5, gap = .78, mat = sp.mat || MAT.wood;
    g.position.set(sp.x + sp.n.x * .02, 0, sp.z + sp.n.z * .02); g.rotation.y = Math.atan2(sp.n.x, sp.n.z); room.group.add(g);
    const top = .3 + sp.levels * gap;
    mesh(unitBox, mat, 0, top / 2, .03, g).scale.set(W, top, .06);                                   // ظهر
    [-1, 1].forEach(sd => mesh(unitBox, mat, sd * (W / 2 - .03), top / 2, D / 2, g).scale.set(.06, top, D));   // جوانب
    for (let l = 0; l <= sp.levels; l++) mesh(unitBox, mat, 0, .27 + l * gap, D / 2, g).scale.set(W, .05, D);   // ألواح
    const hh = .7, hs = new THREE.Shape(); hs.moveTo(0, 0); hs.lineTo(0, hh); hs.lineTo(W, hh); hs.lineTo(W, 0); hs.absellipse(W / 2, 0, W / 2, hh * .8, 0, Math.PI, false, 0);
    const hd = new THREE.ExtrudeGeometry(hs, { depth: .08, bevelEnabled: false, curveSegments: 20 });  // قوس منحوت فوق الرف
    const head = mesh(hd, mat, -W / 2, top, D - .04, g);
    const trim = mesh(cached('sh-trim', () => new THREE.TorusGeometry(1, .022, 6, 28, Math.PI)), MAT.gold, 0, top, D + .05, g); trim.scale.set(W / 2, hh * .8, 1);
    let ai = 0;
    for (let l = 0; l < sp.levels; l++) for (let s = 0; s < sp.per; s++) {
      const a = sp.slots[l * sp.per + s], x = (s - (sp.per - 1) / 2) * .85, y = .3 + l * gap;
      if (a) { placeArtifact(room, a, g, V3(x, y, .22), 0, a.type === 'picture' ? .55 : .5, {}); plaque(a, g, x, y + .05, D - .02, -1.0, 0, .5); }
      else filler(g, x, y, .25, ai++ + l * 3 + s);
    }
    const hw = sp.u.x * W / 2, hz = sp.u.z * W / 2, ax = [sp.x - hw, sp.x + hw, sp.x - hw + sp.n.x * D, sp.x + hw + sp.n.x * D], az = [sp.z - hz, sp.z + hz, sp.z - hz + sp.n.z * D, sp.z + hz + sp.n.z * D];
    addObstacle(room, Math.min.apply(null, ax), Math.max.apply(null, ax), Math.min.apply(null, az), Math.max.apply(null, az));
  }

  function wallSlots(room, width, margin) {            // مواقع حرة على الحيطان بين الأبواب
    const out = [];
    room.edges.forEach(e => {
      let cur = .5; const iv = [];
      e.doors.forEach(d => { iv.push([cur, d.t - DW / 2 - .9]); cur = d.t + DW / 2 + .9; }); iv.push([cur, e.len - .5]);
      iv.forEach(v => { const L = v[1] - v[0], k = Math.floor(L / (width + margin)); for (let i = 0; i < k; i++) { const t = v[0] + L * (i + .5) / k; out.push({ x: e.a.x + e.dir.x * t, z: e.a.z + e.dir.z * t, n: e.n, u: e.dir, span: L }); } });
    });
    return out.sort((p, q) => q.span - p.span);
  }

  const ROPE = new S({ color: 0x5e0f16, roughness: .96 });
  function stanchions(room, x, z, R) {                 // حواجز متحفية: عمدان نحاس + حبل مخمل أحمر (axis-aligned)
    const P = [[-R, -R], [0, -R], [R, -R], [R, 0], [R, R], [0, R], [-R, R], [-R, 0]], g = room.group;
    const base = cached('spb', () => new THREE.CylinderGeometry(.17, .19, .04, 16)), pole = cached('spp', () => new THREE.CylinderGeometry(.022, .028, .92, 8)), ball = cached('spk', () => new THREE.SphereGeometry(.05, 10, 8));
    P.forEach(p => { const px = x + p[0], pz = z + p[1];
      mesh(base, MAT.brass, px, .02, pz, g); mesh(pole, MAT.brass, px, .5, pz, g); mesh(ball, MAT.brass, px, .98, pz, g); });
    const L = R, rope = cached('spr', () => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V3(-L / 2, 0, 0), V3(0, -.15, 0), V3(L / 2, 0, 0)), 12, .017, 6));
    P.forEach((a, i) => { const b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1];
      const m = mesh(rope, ROPE, x + (a[0] + b[0]) / 2, .86, z + (a[1] + b[1]) / 2, g); m.rotation.y = -Math.atan2(dz, dx); });
  }
  function buildCase(room, x, z, a, yaw) {             // vitrine centrale + spot
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; room.group.add(g);
    const stone = new S({ color: 0x2b2420, roughness: .68, metalness: .08 });
    const deckM = new S({ color: 0x1a1512, roughness: .48, metalness: .12 });
    const plinth = mesh(unitBox, stone, 0, .475, 0, g); plinth.scale.set(1.38, .95, 1.38);
    const trim = mesh(unitBox, MAT.brass, 0, .95, 0, g); trim.scale.set(1.44, .035, 1.44);
    const deck = mesh(unitBox, deckM, 0, .975, 0, g); deck.scale.set(1.32, .05, 1.32);
    const glass = mesh(unitBox, MAT.glass, 0, 1.5, 0, g); glass.scale.set(1.3, 1.0, 1.3);
    const ed = new THREE.LineSegments(cached('ce', () => new THREE.EdgesGeometry(new THREE.BoxGeometry(1.3, 1.0, 1.3))), new THREE.LineBasicMaterial({ color: 0xc9a45c, transparent: true, opacity: .55 })); ed.position.y = 1.5; g.add(ed);
    [-1, 1].forEach(sx => [-1, 1].forEach(sz => {
      const po = mesh(cached('cp', () => new THREE.CylinderGeometry(.021, .021, 1.06, 8)), MAT.brass, sx * .625, 1.5, sz * .625, g);
      po.castShadow = false;
    }));
    mesh(unitBox, deckM, 0, 2.0, 0, g).scale.set(1.36, .05, 1.36);
    mesh(unitBox, new THREE.MeshBasicMaterial({ color: 0xffcf94 }), 0, 1.96, 0, g).scale.set(.56, .014, .56);
    const cl = new THREE.PointLight(0xffe2b8, .55, 2.2, 2); cl.position.set(0, 1.86, 0); g.add(cl);
    if (!weak) { plinth.castShadow = plinth.receiveShadow = true; deck.receiveShadow = true; }
    const art = placeArtifact(room, a, g, V3(0, 1.002, 0), 0, a.type === 'picture' ? 1.05 : 1, { hero: true }); art.isCase = true;
    plaque(a, g, 0, .58, .71, 0, 0, .78);
    if (!GEO_ROOMS[room.key]) stanchions(room, x, z, 1.55);
    addObstacle(room, x - .80, x + .80, z - .80, z + .80);
    (room.cases = room.cases || []).push({ pos: V3(x, 3.1, z), target: V3(x, 1.35, z) });
  }
  function pedestal(room, x, z, a) {                   // overflow: إلا القاعة مزدحمة
    const g = new THREE.Group(); g.position.set(x, 0, z); room.group.add(g);
    mesh(unitBox, MAT.wood, 0, .45, 0, g).scale.set(.9, .9, .9); mesh(unitBox, MAT.gold, 0, .92, 0, g).scale.set(1, .04, 1);
    placeArtifact(room, a, g, V3(0, .94, 0), Math.atan2(room.center.x - x, room.center.z - z), a.type === 'picture' ? .8 : .75, {}); plaque(a, g, 0, .5, .46, 0, 0, .6);
    addObstacle(room, x - .6, x + .6, z - .6, z + .6);
  }
  function hangPicture(room, a, sl) {                  // صورة معلقة على الحيط + لوحة + ضو
    const n = sl.n, yaw = Math.atan2(n.x, n.z);
    placeArtifact(room, a, room.group, V3(sl.x + n.x * .07, 1.25, sl.z + n.z * .07), yaw, 1.2, { hung: true });
    plaque(a, room.group, sl.x + n.x * .07, 1.1, sl.z + n.z * .07, 0, yaw, .6);
    const arm = mesh(cached('al', () => new THREE.CylinderGeometry(.02, .02, .45, 6)), MAT.brass, sl.x + n.x * .22, 2.95, sl.z + n.z * .22, room.group); arm.rotation.set(ROT * .6 * n.z, 0, -ROT * .6 * n.x);
    mesh(cached('as', () => new THREE.SphereGeometry(.05, 8, 6)), MAT.lantern, sl.x + n.x * .4, 2.95, sl.z + n.z * .4, room.group);
  }

  function rugAt(room, x, z, sx, sz) { const r = mesh(new THREE.PlaneGeometry(sx, sz), room.mats.rug, x, .014, z, room.group); r.rotation.x = -ROT; }
  function textileRack(room, x, z, rot) {              // رف أقمشة معلقة (الألبسة)
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; room.group.add(g);
    [-1.4, 1.4].forEach(s => mesh(cached('tr1', () => new THREE.CylinderGeometry(.05, .06, 2.7, 8)), MAT.wood, s, 1.35, 0, g));
    mesh(cached('tr2', () => new THREE.CylinderGeometry(.04, .04, 3, 8)), MAT.brass, 0, 2.6, 0, g).rotation.z = ROT;
    [10, 40, 350, 200].forEach((h, i) => { const m = new S({ map: cached('emb' + h, () => embroideryTex(h)), roughness: .9, side: THREE.DoubleSide }), c = mesh(cached('trc', () => new THREE.PlaneGeometry(.62, 1.9)), m, -1.05 + i * .7, 1.6, 0, g); c.rotation.y = (i % 2 ? .12 : -.12); });
    addObstacle(room, x - 1.6 * Math.abs(Math.cos(rot)) - .3, x + 1.6 * Math.abs(Math.cos(rot)) + .3, z - 1.6 * Math.abs(Math.sin(rot)) - .3, z + 1.6 * Math.abs(Math.sin(rot)) + .3);
  }
  function readingDesk(room, x, z, rot) {              // مكتب قراءة (المخطوطات)
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; room.group.add(g);
    const top = mesh(unitBox, MAT.wood, 0, .75, 0, g); top.scale.set(1.5, .08, .9); top.rotation.x = -.18;
    [-1, 1].forEach(s => mesh(unitBox, MAT.wood, s * .65, .38, 0, g).scale.set(.08, .76, .7));
    const [c, cx] = cv(256, 256); cx.fillStyle = '#e8dcc0'; cx.fillRect(0, 0, 256, 256); cx.strokeStyle = '#6a4a1a'; cx.lineWidth = 2; for (let i = 0; i < 14; i++) { cx.beginPath(); cx.moveTo(20, 24 + i * 15); cx.lineTo(236 - rnd() * 40, 24 + i * 15); cx.stroke(); }
    const pm = new S({ map: srgb(new THREE.CanvasTexture(c)), roughness: .9 });
    [-.36, .36].forEach(s => { const p = mesh(unitPlane, pm, s, .82, 0, g); p.scale.set(.66, .7, 1); p.rotation.set(-ROT + .18, 0, s * .05); });
    const st = mesh(cached('stl', () => new THREE.CylinderGeometry(.22, .18, .45, 10)), MAT.wood, 0, .22, 1.1, g);
    addObstacle(room, x - 1, x + 1, z - 1.3, z + 1.3);
  }
  function column(room, x, z) { mesh(cached('col', () => new THREE.CylinderGeometry(.28, .32, 4.2, 12)), MAT.gold, x, 2.1, z, room.group); mesh(unitBox, MAT.gold, x, .1, z, room.group).scale.set(.9, .2, .9); addObstacle(room, x - .5, x + .5, z - .5, z + .5); }
  function addBoard(room) {                            // لافتة "أضف قطعة" فـ قاعة متحفي
    const c = room.center, lab = makeLabel(1024, 256, (x, w, h) => {
      x.fillStyle = '#1b2a44'; x.fillRect(0, 0, w, h); x.strokeStyle = '#D4AF37'; x.lineWidth = 6; x.strokeRect(10, 10, w - 20, h - 20);
      x.fillStyle = '#E8C766'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = FONT(70, true); x.fillText(tr('add'), w / 2, h * .38);
      x.fillStyle = '#cfe0ff'; x.font = FONT(38, false); x.fillText(tr('empty'), w / 2, h * .72);
    });
    const b = mesh(unitPlane, new THREE.MeshBasicMaterial({ map: lab.tex, side: THREE.DoubleSide }), c.x, 1.7, c.z, room.group); b.scale.set(2.4, .6, 1);
    [-1.00, 1.00].forEach(s => mesh(unitBox, MAT.wood, c.x + s, .71, c.z - .04, room.group).scale.set(.10, 1.42, .09));   // easel legs at the sides, never a post across the text
    mesh(unitBox, MAT.wood, c.x, .12, c.z - .04, room.group).scale.set(2.1, .09, .09); b.rotation.y = Math.PI;
    const hit = mesh(unitBox, MAT.hit, c.x, 1.7, c.z, room.group); hit.scale.set(3, .8, .3); hit.userData.pick = { type: 'add' }; pickables.push(hit);
    addObstacle(room, c.x - 1.6, c.x + 1.6, c.z - .3, c.z + .3);
  }

  /* ───────── 11. buildRoom(type, config) ───────── */
  function itemsFor(cfg) { return cfg.sec != null ? M.SECTIONS[cfg.sec].items.map(M.byId).filter(Boolean) : myItems(); }
  function myItems() { return store.get('museum', []).filter(i => i && i.id && i.img && i.title).map(i => Object.assign({ type: 'picture', category: 'crafts' }, i)); }
  function lanternSpots(room) {
    const b = room.bbox, pts = [];
    for (let x = b.x0 + 2.4; x <= b.x1 - 2; x += 5.5) for (let z = b.z0 + 2.4; z <= b.z1 - 2; z += 5.5) if (room.inside(x, z, 1.5)) pts.push([x, z]);
    return (pts.length ? pts : [[room.center.x, room.center.z]]).slice(0, 6);
  }

  function buildRoom(cfg) {
    if (GEO_ROOMS[cfg.key]) return geoRoomBuild(cfg);
    const room = makeRoom(cfg), c = room.center, bw = room.bbox.x1 - room.bbox.x0, bd = room.bbox.z1 - room.bbox.z0;
    buildShell(room); room.items = itemsFor(cfg);
    lanternSpots(room).forEach(p => addLantern(room, p[0], p[1]));
    rugAt(room, c.x, c.z, cfg.shape === 'oct' ? cfg.ap * 1.3 : bw * .55, cfg.shape === 'oct' ? cfg.ap * 1.3 : bd * .55);

    const hero = room.items.find(a => a.hero) || null, rest = room.items.filter(a => a !== hero), d0 = room.doors[0] || { x: c.x, z: c.z + 1 };
    if (hero) buildCase(room, c.x, c.z, hero, Math.atan2(d0.x - c.x, d0.z - c.z));

    const horiz = bw >= bd;                           /* بلا كراسي حدا الواجهة: غير حواجز بحبل أحمر */

    let overflow = [];
    if (cfg.hang) {                                    // صور معلقة (الصور القديمة)
      const sl = wallSlots(room, 1.2, .7); rest.forEach((a, i) => (sl[i] ? hangPicture(room, a, sl[i]) : overflow.push(a)));
    } else {                                           // رفوف: العدد كيتكيف مع عدد القطع
      const per = 3, n = rest.length; let levels = n <= 6 ? 2 : n <= 12 ? 3 : 4;
      const slots = wallSlots(room, per * .85 + .2, .25); let units = Math.max(2, Math.ceil(n / (levels * per)));
      units = Math.min(units, slots.length); if (n > units * levels * per) levels = 4;
      const cap = units * levels * per, shown = rest.slice(0, cap); overflow = rest.slice(cap);
      const eye = Math.round((levels - 1) / 2), lvOrder = [eye]; for (let k = 1; k < levels; k++) { if (eye + k < levels) lvOrder.push(eye + k); if (eye - k >= 0) lvOrder.push(eye - k); }
      const slOrder = [1, 0, 2], perUnit = []; for (let u = 0; u < units; u++) perUnit.push(new Array(levels * per).fill(null));
      shown.forEach((a, i) => { const u = i % units, k = Math.floor(i / units); perUnit[u][lvOrder[Math.floor(k / per) % levels] * per + slOrder[k % per]] = a; });
      for (let u = 0; u < units; u++) buildShelf(room, { x: slots[u].x, z: slots[u].z, n: slots[u].n, u: slots[u].u, levels, per, slots: perUnit[u], mat: cfg.key === 'crafts' && u === 0 ? MAT.brass : MAT.wood });
    }
    overflow.forEach((a, i) => { const ang = i * 2.399, r = 3.2 + Math.floor(i / 6) * 1.3; pedestal(room, c.x + Math.cos(ang) * r, c.z + Math.sin(ang) * r, a); });

    /* props par type */
    const k = cfg.key;
    if (k === 'clothes') { textileRack(room, c.x, c.z + (bd / 2 - 2.2), 0); }
    if (k === 'manuscripts') { readingDesk(room, c.x - 3.6, c.z + 2.8, .6); readingDesk(room, c.x - 3.6, c.z - 2.8, -.6); }
    if (k === 'crafts') { for (let i = 0; i < 3; i++) { const d = mesh(cached('cd', () => new THREE.CylinderGeometry(.42, .38, .04, 24)), MAT.copper, room.bbox.x0 + .1 + i * .02, 2.6 - i * .02, c.z + (i - 1) * 1.1, room.group); d.rotation.z = ROT; } }
    if (k === 'historic') { column(room, c.x - 3.6, c.z - 3.6); column(room, c.x + 3.6, c.z - 3.6); column(room, c.x - 3.6, c.z + 3.6); column(room, c.x + 3.6, c.z + 3.6); }
    if (k === 'my') { if (!room.items.length) addBoard(room); else { bench(room, c.x, c.z, 0); } }
    return room;
  }

  /* ───────── 12. Chargement paresseux des textures (LoadingManager) + déchargement ───────── */
  const manager = new THREE.LoadingManager(), loader = new THREE.TextureLoader(manager), texCache = {};
  let requested = 0, booted = false;
  manager.onProgress = (u, l, t) => { const b = $('bar'); if (b) b.style.width = (t ? l / t * 100 : 100) + '%'; };
  manager.onLoad = () => finishLoading();
  function finishLoading() { if (booted) return; booted = true; const ld = $('loading'); if (!ld) return; const b = $('bar'); if (b) b.style.width = '100%'; ld.classList.add('off'); setTimeout(() => ld.remove(), 900); }
  function getTex(url, cb) {
    const c = texCache[url]; if (c) { c.refs++; c.tex ? cb(c.tex) : c.cbs.push(cb); return; }
    const e = texCache[url] = { tex: null, refs: 1, cbs: [cb] }; requested++;
    loader.load(TEX((window.MATHAFI_IMG && window.MATHAFI_IMG[url]) || url), t => { srgb(t); t.anisotropy = weak ? 4 : 8; e.tex = t; e.cbs.forEach(f => f(t)); e.cbs = []; }, undefined, () => { e.cbs = []; });
  }
  function loadRoom(room) {
    room.arts.forEach(loadGlb);
    if (room.state !== 'cold') return; room.state = 'loaded';
    room.arts.forEach(art => {
      if (art.a.type === 'teapot' || art.tex || GEO_MODEL_TYPES.indexOf(art.a.type) >= 0) return;
      getTex(art.url, t => { if (room.state !== 'loaded') { releaseTex(art.url); return; } art.tex = t; art.mdl.setTexture(t); });
    });
  }
  function releaseTex(url) { const e = texCache[url]; if (e && --e.refs <= 0) { if (e.tex) e.tex.dispose(); delete texCache[url]; } }
  function unloadRoom(room) {
    if (room.state !== 'loaded') return; room.state = 'cold'; room.arts.forEach(dropGlb);
    room.arts.forEach(art => { if (!art.tex) return; art.mdl.clear(); art.tex = null; releaseTex(art.url); });
  }

  /* ───────── 13. Navigation: collision, graphe de portes, auto-walk ───────── */
  const state = { x: 0, z: 5.5, yaw: 0, pitch: 0, room: null, path: null, onArrive: null, inspect: null, ret: null, view: null };
  const vel = { x: 0, z: 0 };
  /* منظور الكاميرا: ثالث (كتشوف شخصيتك) / أول. الافتراضي: ثالث فـ الجولة
     المشتركة (رابط دعوة أو إنشاء/انضمام)، أول بوحدك؛ اختيار الزائر كيتحفظ. */
  let thirdDist = 3.3, viewFov = 65;   // مسافة كاميرا منظور ثالث (pinch اختياري) + FOV الحالي للتعويض
  /* Bilal: الشخصية خاصها تبان والكاميرا تمشي معاها — الافتراضي دائماً
     منظور ثالث (كنتجاهلو اختيار أول قديم محفوظ)، والتبديل اليدوي كيتحفظ. */
  let viewChosen = ['third', 'first'].indexOf(store.get('view2', '')) >= 0;
  let viewMode = viewChosen ? store.get('view2') : 'third';
  let dragVel = { yaw: 0, pitch: 0 };   // inertia ديال تدوير صبع واحد
  let camCache = null;   // هدف الكاميرا المحسوب (تصادم) — كيتعاود غير ملي كيتبدل الموضع/الاتجاه
  function paintViewBtn() {
    const b = $('viewBtn'); if (!b) return;
    b.textContent = tr(viewMode === 'third' ? 'viewFirst' : 'viewThird');
    b.setAttribute('aria-pressed', viewMode === 'third' ? 'true' : 'false');
  }
  function setView(m, remember) {
    viewMode = m === 'third' ? 'third' : 'first';
    if (remember !== false) { viewChosen = true; store.set('view2', viewMode); }
    paintViewBtn();
    if (typeof shared !== 'undefined' && shared) shared.refreshOwn();
  }
  let court, active = new Set();

  function blocked(x, z) { for (let i = 0; i < obstacles.length; i++) { const o = obstacles[i]; if (x > o.x0 - RAD && x < o.x1 + RAD && z > o.z0 - RAD && z < o.z1 + RAD) return true; } return false; }
  function walkable(x, z) {
    if (blocked(x, z)) return false;
    for (let i = 0; i < rooms.length; i++) if (rooms[i].inside(x, z, RAD)) return true;
    for (let i = 0; i < passes.length; i++) { const p = passes[i], dx = x - p.x, dz = z - p.z; if (Math.abs(dx * p.n.z - dz * p.n.x) < DW / 2 - .45 && Math.abs(dx * p.n.x + dz * p.n.z) < .7) return true; }
    return false;
  }
  function roomAt(x, z, margin) { for (let i = 0; i < rooms.length; i++) if (rooms[i].inside(x, z, margin || 0)) return rooms[i]; return null; }
  function inPass(x, z) { for (let i = 0; i < passes.length; i++) { const p = passes[i], dx = x - p.x, dz = z - p.z; if (Math.abs(dx * p.n.z - dz * p.n.x) < DW / 2 - .45 && Math.abs(dx * p.n.x + dz * p.n.z) < .55) return true; } return false; }
  /* نقطة كاميرا صالحة: داخل قاعة بهامش من الحيوط أو فـ ممر باب، وبعيدة على الأثاث.
     هادي هي الضمانة أن الكاميرا عمرها ما تدخل وسط حيط. */
  function camClear(x, z) { return inPass(x, z) || !!roomAt(x, z, .32); }   // الكاميرا فوق الأثاث (2m+)؛ الحيط هو العائق الحقيقي
  /* حركة الشخصية: خطوات صغيرة (بلا قفز فوق الزوايا) + انزلاق على الحيط
     بانحرافات متناظرة ±30°/±60° باش الشخصية ما تعلقش فـ جنب الباب/الركن.
     كترجع نسبة التقدم (0 = محبوسة تماماً) باش stepInput يخفف السرعة. */
  function tryMove(dx, dz) {
    const dist = Math.hypot(dx, dz); if (!dist) return 1;
    const steps = Math.max(1, Math.ceil(dist / .07)), sx = dx / steps, sz = dz / steps;
    let moved = 0;
    for (let i = 0; i < steps; i++) {
      const ox = state.x, oz = state.z;
      if (walkable(ox + sx, oz + sz)) { state.x += sx; state.z += sz; }
      else if (walkable(ox + sx, oz)) state.x += sx;
      else if (walkable(ox, oz + sz)) state.z += sz;
      else {
        let slid = false;
        for (const a of [.52, -.52, 1.05, -1.05]) {          // ±30° ثم ±60°، متناظر
          const ca = Math.cos(a), sa = Math.sin(a), rx = (sx * ca - sz * sa) * .82, rz = (sx * sa + sz * ca) * .82;
          if (walkable(ox + rx, oz + rz)) { state.x += rx; state.z += rz; slid = true; break; }
        }
        if (!slid) break;
      }
      moved += Math.hypot(state.x - ox, state.z - oz);
    }
    return moved / dist;
  }
  /* فك الحبس: إلا الشخصية واقفة فـ بلاصة غير صالحة (دفعة كاميرا/انتقال)،
     كنرجعوها لأقرب نقطة صالحة حولها — عمرها ما تبقى عالقة. */
  function unstuck() {
    if (walkable(state.x, state.z)) return false;
    for (let r = .12; r <= 1.6; r += .12) for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2, x = state.x + Math.cos(a) * r, z = state.z + Math.sin(a) * r;
      if (walkable(x, z)) { state.x = x; state.z = z; vel.x = vel.z = 0; return true; }
    }
    const a = (state.room || court).arrival; state.x = a.x; state.z = a.z; vel.x = vel.z = 0; return true;
  }
  function arrivalFor(room) {
    if (room === court) return { x: 0, z: 5.5 };
    const d = room.doors[0]; for (let r = 3.4; r >= 1.2; r -= .4) { const x = d.x + d.n.x * r, z = d.z + d.n.z * r; if (walkable(x, z)) return { x, z }; }
    return { x: room.center.x, z: room.center.z };
  }
  function segClear(a, b) { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .3); for (let i = 0; i <= n; i++) { const t = i / n; if (blocked(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false; } return true; }
  function route(a, b, depth) {                       // يدور حول العوائق (vitrines / bancs / rofof)
    if (depth > 4 || segClear(a, b)) return [b];
    let best = null, bd = 1e9;
    obstacles.forEach(o => {
      const m = RAD + .3; [[o.x0 - m, o.z0 - m], [o.x1 + m, o.z0 - m], [o.x0 - m, o.z1 + m], [o.x1 + m, o.z1 + m]].forEach(c => {
        const p = { x: c[0], z: c[1] }; if (blocked(p.x, p.z) || !segClear(a, p)) return;
        const d = Math.hypot(p.x - a.x, p.z - a.z) + Math.hypot(b.x - p.x, b.z - p.z); if (d < bd) { bd = d; best = p; }
      });
    });
    return best ? [best].concat(route(best, b, depth + 1)) : [b];
  }
  function roomPath(target) {                         // BFS على graphe الأبواب → waypoints
    const start = state.room || court; if (start === target) return [target.arrival];
    const prev = new Map([[start, null]]), q = [start];
    while (q.length) { const r = q.shift(); if (r === target) break; r.nbrs.forEach(n => { if (!prev.has(n)) { prev.set(n, r); q.push(n); } }); }
    if (!prev.has(target)) return [target.arrival];
    const chain = []; for (let r = target; r; r = prev.get(r)) chain.unshift(r);
    const pts = []; for (let i = 0; i < chain.length - 1; i++) {
      const d = chain[i].doors.find(d => d.to === chain[i + 1].key); pts.push({ x: d.x + d.n.x * 1.1, z: d.z + d.n.z * 1.1 }, { x: d.x - d.n.x * 1.1, z: d.z - d.n.z * 1.1 });
    }
    pts.push(target.arrival); return pts;
  }
  function autoWalk(pts, cb) {
    let cur = { x: state.x, z: state.z }, out = []; pts.forEach(p => { out = out.concat(route(cur, p, 0)); cur = p; });
    state.path = out; state.onArrive = cb || null; closeInspect();
  }
  function goToRoom(room) { if (room) autoWalk(roomPath(room)); }

  /* ───────── 14. Pièces actives, visibilité, lumières (pool constant = pas de recompilation) ───────── */
  const POOL = weak ? 3 : 5, pool = [], spots = [];
  function initLights() {
    for (let i = 0; i < POOL; i++) { const l = new THREE.PointLight(0xffc77a, 0, 16, 1.6); scene.add(l); pool.push(l); }
    for (let i = 0; i < 2; i++) { const s = new THREE.SpotLight(0xffe6b8, 0, 11, .5, .65, 1.3); scene.add(s, s.target); if (!weak) { s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.camera.near = .6; s.shadow.camera.far = 13; s.shadow.bias = -.0016; s.shadow.normalBias = .02; s.shadow.camera.updateProjectionMatrix(); } spots.push(s); }
  }
  function assignLights() {
    const cand = [], cs = [], px = state.x, pz = state.z;
    active.forEach(r => { if (!GEO_ROOMS[r.key]) r.lanterns.forEach(l => cand.push({ p: l.pos, c: r.pal.light, d: (l.pos.x - px) * (l.pos.x - px) + (l.pos.z - pz) * (l.pos.z - pz) })); (r.cases || []).forEach(c => cs.push({ c, d: (c.pos.x - px) * (c.pos.x - px) + (c.pos.z - pz) * (c.pos.z - pz) })); });
    cand.sort((a, b) => a.d - b.d); cs.sort((a, b) => a.d - b.d);
    pool.forEach((l, i) => { l.userData.t = cand[i] ? cand[i].p : null; l.userData.c = cand[i] ? cand[i].c : 0xffc77a; });
    spots.forEach((s, i) => { s.userData.t = cs[i] ? cs[i].c : null; });
  }
  const _WARM = new THREE.Color(0xffb468);
  function animateLights(dt) {
    const k = 1 - Math.exp(-6 * dt), tt = performance.now() / 1000;
    pool.forEach((l, i) => {
      const t = l.userData.t;
      if (!t) { l.intensity *= .92; return; }
      l.position.lerp(t, k); l.color.setHex(l.userData.c);
      const d = Math.hypot(cam.x - t.x, cam.z - t.z), near = Math.max(0, 1 - d / 5);
      const gut = 1 + Math.sin(tt * 9.1 + i * 2.1) * .055 + Math.sin(tt * 21.7 + i * 1.3) * .035;
      l.intensity += ((.85 * gut + near * .5) - l.intensity) * k;
      l.color.lerp(_WARM, near * .45);
    });
    spots.forEach(s => { const t = s.userData.t; if (t) { s.position.lerp(t.pos, k); s.target.position.lerp(t.target, k); s.intensity += (2.2 - s.intensity) * k; } else s.intensity *= .92; });
  }
  let titleTimer = 0, lastRoomEnter = 0, shadowTimer = 0;
  const idle = cb => (window.requestIdleCallback ? requestIdleCallback(cb, { timeout: 900 }) : setTimeout(cb, 60));
  function onEnterRoom(r, initial) {
    $('roomSel').value = r.key;
    state.room = r; active = new Set([r].concat(r.nbrs)); const now = performance.now(); lastRoomEnter = now;
    const geoR = !!GEO_ROOMS[r.key];
    renderer.toneMappingExposure = geoR ? Math.max(.88, (GEOSPEC[r.key] && GEOSPEC[r.key].expo) || .88) : .95;
    ambLight.intensity = geoR ? .14 : .18; hemiLight.intensity = geoR ? .20 : .26;
    /* الظلال الثابتة: التحديث مؤجل لوقت خامل بعد الانتقال — ماشي فـ نفس
       frame ديال الدخول (كان كيسبب تجميد قصير عند كل باب). */
    clearTimeout(shadowTimer);
    shadowTimer = setTimeout(() => idle(() => { renderer.shadowMap.needsUpdate = true; }), initial ? 0 : 650);
    rooms.forEach(x => { const on = active.has(x); x.group.visible = on || x === court; if (on) x.lastActive = now; });
    loadRoom(r);
    /* الجيران: تحميل + تجميع shaders/textures فـ شرائح خاملة متباعدة، باش
       الدخول للقاعة الجاية يكون بلا تجميد (لا upload لا compile فجأة). */
    r.nbrs.forEach((n, i) => setTimeout(() => { if (!active.has(n)) return; loadRoom(n);
      idle(() => { if (!active.has(n) || !renderer.compile) return;
        const was = n.group.visible; n.group.visible = true;
        try { renderer.compile(scene, camera); } catch (e) {}
        n.group.visible = was || n === court; });
    }, initial ? 250 * (i + 1) : 500 + 450 * i));
    assignLights(); showRoomTitle(r); SFX.roomTone(r.key);
  }
  function showRoomTitle(r) {
    const el = $('roomTitle'); $('rtName').textContent = nameOf(r.key); $('rtSub').textContent = r === court ? '' : (((r.arts && r.arts.length) || r.items.length) + ' ' + tr('pieces'));
    el.classList.add('show'); clearTimeout(titleTimer);
    const hide = () => el.classList.remove('show');
    titleTimer = setTimeout(hide, 2200); setTimeout(hide, 4000);   // fallback: العنوان عمرو ما يبقى عالق فوق الشاشة
  }
  function updateRoom() {
    /* التبديل عند العتبة: ملي الشخصية كتوصل لباب، القاعة الجديدة كتولّي هي
       الحالية قبل ما تدخل بعمق — باش تبان واضحة والكاميرا تدخل معاها. */
    let here = roomAt(state.x, state.z, 0);
    if (!here || here === court) { const near = rooms.find(r => r !== court && r.inside(state.x, state.z, -.45)); if (near) here = near; }
    if (here && here !== state.room) onEnterRoom(here);
    if (frameN % 30 === 0) assignLights();
    if (frameN % 120 === 0) { const now = performance.now(); rooms.forEach(r => { if (!active.has(r) && r.state === 'loaded' && now - r.lastActive > 12000) unloadRoom(r); }); }
  }

  /* ───────── 15. Inspection d'une pièce + HUD ───────── */
  const HUD = { el: $('hud'), t: $('hTitle'), era: $('hEra'), org: $('hOrigin'), reg: $('hRegion'), st: $('hStory'), lk: $('hLink'), fav: $('hFav') };

  /* 15b. artefact markers */
  const MK = { el: document.createElement('div'), items: [] };
  MK.el.id = 'artMarks'; document.body.appendChild(MK.el);
  const _mp = new THREE.Vector3();
  function buildMarks() {
    MK.el.textContent = ''; MK.items = [];
    arts.forEach(art => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'amk';
      b.innerHTML = '<span class="amk__d"></span><span class="amk__t"></span>';
      b.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); selectArt(art); });
      MK.el.appendChild(b);
      MK.items.push({ art, b, t: b.querySelector('.amk__t') });
    });
  }
  function updateMarks() {
    const W = innerWidth, H = innerHeight, show = !state.inspect && !HUD.el.classList.contains('on');
    for (const it of MK.items) {
      const art = it.art, b = it.b, t = it.t;
      const here = art.room === state.room || art.room === court;
      if (!show || !here) { if (b.style.display !== 'none') b.style.display = 'none'; continue; }
      art.hit.getWorldPosition(_mp); if (art.labelWorldY) _mp.y = art.labelWorldY; else _mp.y += .22; _mp.project(camera);
      if (_mp.z > 1 || _mp.z < -1) { if (b.style.display !== 'none') b.style.display = 'none'; continue; }
      const x = (_mp.x * .5 + .5) * W, y = (-_mp.y * .5 + .5) * H;
      if (x < 46 || x > W - 46 || y < 70 || y > H - 96) { if (b.style.display !== 'none') b.style.display = 'none'; continue; }
      if (b.style.display !== 'block') b.style.display = 'block';
      b.style.transform = 'translate(-50%,-100%) translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      const nm = tx(art.a, 'title');
      if (t.textContent !== nm) t.textContent = nm;
    }
  }
  const isFav = id => store.get('favs', []).indexOf(id) >= 0;
  function toggleFav(id) { const f = store.get('favs', []), i = f.indexOf(id); i >= 0 ? f.splice(i, 1) : f.push(id); store.set('favs', f); fillHud(); }
  function fillHud() {
    const art = state.inspect; if (!art) return; const a = art.a;
    HUD.t.textContent = tx(a, 'title'); HUD.era.textContent = tx(a, 'era'); HUD.org.textContent = tx(a, 'origin') || '—'; HUD.reg.textContent = tx(a, 'region'); HUD.st.textContent = tx(a, 'story');
    const fr = lang === 'fr';
    $('kMat').textContent = fr ? 'Matière' : 'المادة'; $('hMat').textContent = (fr && a.fr && a.fr.material) || a.material || '—';
    $('kInv').textContent = fr ? 'Inventaire' : 'رقم الجرد'; $('hInv').textContent = a.inv || 'MTH-' + String(a.id).toUpperCase();
    $('hPrev').textContent = fr ? 'Précédent' : 'السابق'; $('hNext').textContent = fr ? 'Suivant' : 'التالي';
    $('h3d').href = 'object-viewer.html?piece=' + encodeURIComponent(a.id);
    const b3 = $('h3d'); if (b3) b3.style.display = a.img ? 'none' : '';   // photo-first: no low-poly viewer when a real photo exists
    const im = $('hImg'); if (im) { if (a.img) { im.src = a.img; im.hidden = false; } else { im.hidden = true; } }
    const ai = $('hAi');
    if (ai) { ai.hidden = !a.ai; ai.textContent = a.ai ? (fr ? 'Reconstitution numérique' : 'تركيب رقمي') : ''; }
    HUD.lk.href = 'index.html?piece=' + encodeURIComponent(a.id); HUD.fav.textContent = isFav(a.id) ? tr('favRm') : tr('favAdd');
  }
  const _wc = new THREE.Vector3(), _q = new THREE.Quaternion();
  function viewFor(art) {                             // أين تتحط الكاميرا باش تشوف القطعة
    const pp = photoPieces.find(x => x.art === art);   // قطعة فوتوغرافية = البلاطة اللي فوسط القاعة
    if (pp && pp.m && pp.gl) {
      pp.m.getWorldPosition(_wc);
      const pc = _wc.clone(); pp.gl.getWorldQuaternion(_q);
      const pn = V3(0, 0, 1).applyQuaternion(_q); pn.y = 0; pn.normalize();
      const pd = 3.9, ppos = V3(pc.x + pn.x * pd, 1.6, pc.z + pn.z * pd), pv = pc.clone().sub(ppos);
      return { pos: ppos, look: pc, yaw: Math.atan2(-pv.x, -pv.z), pitch: Math.atan2(pv.y, Math.hypot(pv.x, pv.z)) };
    }
    art.hit.getWorldPosition(_wc); const c = _wc.clone(); let n;
    if (art.isCase) { n = V3(state.x - c.x, 0, state.z - c.z); if (n.lengthSq() < .01) n.set(0, 0, 1); }
    else { art.g.getWorldQuaternion(_q); n = V3(0, 0, 1).applyQuaternion(_q); n.y = 0; }
    n.normalize(); const dist = art.isCase ? 2.1 : art.hung ? 2.1 : 1.35 + art.s * .6;
    const pos = V3(c.x + n.x * dist, Math.min(1.75, Math.max(1.15, c.y)), c.z + n.z * dist), d = c.clone().sub(pos);
    return { pos, look: c, yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) };
  }
  function openInspect(art, snap) {
    closeInspect(); state.path = null; state.inspect = art; state.ret = { x: state.x, z: state.z, yaw: state.yaw, pitch: state.pitch };
    state.view = viewFor(art); art.spin = 0; fillHud(); HUD.el.classList.add('on'); document.body.classList.add('inspecting'); $('hint').style.opacity = 0;
    if (snap) { cam.x = state.view.pos.x; cam.y = state.view.pos.y; cam.z = state.view.pos.z; cam.yaw = state.view.yaw; cam.pitch = state.view.pitch; }
  }
  function closeInspect() { if (!state.inspect) return; state.inspect = null; HUD.el.classList.remove('on'); document.body.classList.remove('inspecting'); $('hint').style.opacity = 1; }
  function selectArt(art) {
    if (state.room === art.room || art.room === court) return openInspect(art);
    autoWalk(roomPath(art.room), () => openInspect(art));                // تمشي للقاعة ثم تقرب
  }
  HUD.fav.onclick = () => state.inspect && toggleFav(state.inspect.a.id);
  $('hClose').onclick = closeInspect;
  const step = d => { const i = arts.indexOf(state.inspect); if (i >= 0) selectArt(arts[(i + d + arts.length) % arts.length]); };
  $('hPrev').onclick = () => step(-1); $('hNext').onclick = () => step(1);
  $('roomSel').onchange = e => { const r = byKey[e.target.value]; if (r) goToRoom(r); e.target.blur(); };
  function fillRooms() { const el = $('roomSel'); el.textContent = ''; rooms.forEach(r => el.add(new Option(nameOf(r.key, lang), r.key))); if (state.room) el.value = state.room.key; }

  /* ───────── 16. Contrôles: clavier / souris / pointer-lock / joystick / tap ───────── */
  const input = { keys: {}, jx: 0, jy: 0, locked: false, rotBtn: 0, dragging: false, lastDragEnd: 0,
                  autoFollow: store.get('autoFollow', true) !== false, lockOn: false, lockFace: 0, lockJoyAng: 0 };
  const cam = { x: state.x, y: EYE, z: state.z, yaw: 0, pitch: 0 };
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); ray.far = 45;
  function pickAt(cx, cy) {
    ptr.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ptr, camera);
    const h = ray.intersectObjects(pickables.concat(occluders), false)[0]; return h && h.object.userData.pick ? h.object.userData.pick : null;
  }
  function activate(p) {
    if (!p) return closeInspect();
    if (p.type === 'art') return selectArt(p.art);
    if (p.type === 'door') return goToRoom(byKey[p.to]);
    if (p.type === 'add') location.href = 'index.html?create=1';
  }
  /* رجّع الكاميرا ورا الشخصية فوراً (زر ◎ / double-tap) — مخرج أمان إلا علقات */
  function recenterCam() {
    closeInspect(); state.path = null; dragVel.yaw = 0; dragVel.pitch = 0;
    if (viewMode !== 'third') setView('third');
    state.pitch = 0;
    const bx = Math.sin(state.yaw), bz = Math.cos(state.yaw);
    let d = thirdDist;
    while (d > 1.2 && !camClear(state.x + bx * d, state.z + bz * d)) d -= .2;
    cam.x = state.x + bx * d; cam.z = state.z + bz * d; cam.y = 2.45; cam.yaw = state.yaw; cam.pitch = -.24;
  }
  function setupControls() {
    const el = renderer.domElement, cancelPath = () => { state.path = null; };
    addEventListener('keydown', e => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) { if (e.key === 'Escape') e.target.blur(); return; }
      const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) e.preventDefault();
      input.keys[k] = true; if (k === 'escape') closeInspect(); if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].indexOf(k) >= 0) cancelPath();
    });
    addEventListener('keyup', e => { input.keys[e.key.toLowerCase()] = false; });
    addEventListener('blur', () => { input.keys = {}; });

    /* تدوير بصبع واحد — iOS-safe:
       المشكل القديم: المستمعات كانوا غير على canvas، فالصبع اللي كيبدا فوق
       marker/HUD ما كيوصلش للcanvas (وكيبان خدام غير بصبعين). دابا:
       Touch Events صريحة على document بـ identifier لكل صبع، preventDefault
       بـ passive:false، والتدوير كيبدا من أول حركة. Pointer Events بقاو
       للفأرة/القلم فقط باش ما يتضاعفش التدوير فـ iOS (كيطلق بجوج). */
    let hoverT = 0;
    const ptrs = new Map(); let pinchD = 0;
    el.style.touchAction = 'none';
    const touchSens = () => Math.max(.0105, Math.min(.0175, 6.2832 / (1.02 * Math.max(320, innerWidth)))); // 360° ≈ عرض شاشة واحد، نفس الحساسية فـ الجهتين
    const dragStart = (id, x, y) => {
      dragVel.yaw = 0; dragVel.pitch = 0; input.dragging = true;
      ptrs.set(id, { x, y, sx: x, sy: y, t: performance.now(), smx: 0, smy: 0, vyaw: 0, vpitch: 0 });
      if (ptrs.size === 2) { const a = [...ptrs.values()]; pinchD = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
    };
    const dragMove = (id, x, y, sens) => {
      const d = ptrs.get(id); if (!d) return;
      const dx = x - d.x, dy = y - d.y; d.x = x; d.y = y;
      if (ptrs.size === 2) {                                   // pinch: مسافة الكاميرا فقط، عمرو ضروري
        const a = [...ptrs.values()], nd = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
        if (pinchD > 0 && nd > 0) thirdDist = Math.max(2.0, Math.min(5.2, thirdDist * pinchD / nd));
        pinchD = nd; return;
      }
      if (ptrs.size !== 1) return;
      /* استجابة مباشرة 1:1 بلا تنعيم (التنعيم كان كيخلي التدوير ثقيل وكيضيع
         جزء من الحركة عند الإفلات)؛ السرعة للـ inertia كتحسب بمتوسط متحرك. */
      d.smx = d.smx * .55 + dx * .45; d.smy = d.smy * .55 + dy * .45;
      if (state.inspect) state.inspect.spin += dx * .012;
      else {
        state.yaw -= dx * sens;
        state.pitch = Math.max(-.85, Math.min(.85, state.pitch - dy * sens * .72));
        d.vyaw = Math.max(-4.5, Math.min(4.5, -d.smx * sens * 11));
        d.vpitch = Math.max(-3, Math.min(3, -d.smy * sens * 8));
        if (Math.hypot(x - d.sx, y - d.sy) > 3) cancelPath();
      }
    };
    /* بعد تدوير يدوي والعصا مازال مضغوطة: اتجاه المشي كيتبع الاتجاه الجديد
       (auto-follow ما كيرجعش الكاميرا ضد إرادة الزائر — كان كيبان ثقيل من جهة). */
    const relockAfterRotate = () => { if (input.lockOn) input.lockFace = state.yaw - input.lockJoyAng; };
    const dragEnd = (id, x, y) => {
      const d = ptrs.get(id); if (!d) return null;
      const single = ptrs.size === 1;
      if (single && d.vyaw) { dragVel.yaw = d.vyaw; dragVel.pitch = d.vpitch || 0; }
      ptrs.delete(id); pinchD = 0;
      if (!ptrs.size) { input.dragging = false; input.lastDragEnd = performance.now(); relockAfterRotate(); }
      // إلا بقى صبع من pinch: نصفّرو موضعو باش يكمل التدوير بلا قفزة
      ptrs.forEach(o => { o.smx = 0; o.smy = 0; o.vyaw = 0; o.vpitch = 0; });
      return { single, moved: Math.hypot(x - d.sx, y - d.sy), dt: performance.now() - d.t };
    };
    /* فأرة/قلم: Pointer Events على النافذة (السحب من أي بلاصة) */
    const isUI = t => t && t.closest && t.closest('input,select,textarea,#sharedPanel:not([hidden]),.hud.on,#guidePanel:not([hidden]),#rotateBtns');   // الخريطة/الموسيقى: السحب كيدوّر، واللمس كيبقى خدام
    /* joystick كيشد غير اللمسات داخل الدائرة ديالو؛ أي صبع آخر (حتى فوق
       زوايا مربع joystick) كيدوّر بصبع واحد. مؤشر لمس كيتبع الصبع باش
       Bilal يشوف الاستجابة، ونسخة البناء باينة فـ HUD للتحقق من cache. */
    const joyEl = $('joy');
    const inJoy = (x, y) => { if (!touch || !joyEl || joyEl.style.display === 'none') return false;
      const r = joyEl.getBoundingClientRect(); if (!r.width) return false;
      return Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) <= r.width / 2; };
    const dot = $('touchDot');
    const showDot = (x, y, dx) => { if (!dot) return; dot.hidden = false;
      dot.style.transform = 'translate(' + (x - 26) + 'px,' + (y - 26) + 'px)';
      dot.textContent = dx < -2 ? '⟲' : dx > 2 ? '⟳' : '◉'; };
    const hideDot = () => { if (dot) dot.hidden = true; };
    const vl = $('verLabel'); if (vl) vl.textContent = 'v2026.12.25-1';
    const isScrollable = t => t && t.closest && t.closest('#sharedPanel:not([hidden]),#guidePanel:not([hidden]),.hud.on .hud__body,.mm-credits,input,select,textarea');
    let suppressClickUntil = 0;
    addEventListener('click', e => { if (performance.now() < suppressClickUntil) { e.preventDefault(); e.stopPropagation(); } }, true);
    el.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch') return;                  // اللمس كيتعامل بـ Touch Events تحت
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      dragStart(e.pointerId, e.clientX, e.clientY);
    });
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' || input.locked) return;
      if (ptrs.has(e.pointerId)) dragMove(e.pointerId, e.clientX, e.clientY, .0050);
      else if (e.pointerType === 'mouse' && e.target === el && performance.now() - hoverT > 90) { hoverT = performance.now(); el.style.cursor = pickAt(e.clientX, e.clientY) ? 'pointer' : 'grab'; }
    });
    const pup = e => {
      if (e.pointerType === 'touch') return;
      const r = dragEnd(e.pointerId, e.clientX, e.clientY); if (!r) return;
      if (r.moved > 8) suppressClickUntil = performance.now() + 350;
      if (r.single && r.moved < 8 && r.dt < 600) activate(pickAt(e.clientX, e.clientY));
    };
    addEventListener('pointerup', pup); addEventListener('pointercancel', pup);

    /* لمس: Touch Events صريحة (iOS Safari / in-app browser) */
    /* ?debug=1: overlay كيبين آخر touch (نوع/identifier/dx/yaw/scroll) للتشخيص على الجهاز الحقيقي */
    const dbgOn = /[?&]debug(=1)?(&|$)/.test(location.search);
    const dbgEl = $('touchDebug');
    if (dbgOn && dbgEl) { dbgEl.hidden = false; dbgEl.textContent = 'Mathafi tour v' + TOUR_V + '\ndrag one finger…'; }
    const dbgTouch = (type, t, dx) => {
      if (!dbgOn) return;
      const info = { v: TOUR_V, type, id: t ? t.identifier : null, x: t ? Math.round(t.clientX) : null,
        y: t ? Math.round(t.clientY) : null, dx: dx == null ? null : Math.round(dx),
        yawDeg: Math.round(state.yaw * 180 / Math.PI), scrollY: Math.round(scrollY),
        win: innerWidth + 'x' + innerHeight, ptrs: ptrs.size,
        target: t && t.target ? (t.target.id || t.target.className || t.target.tagName) : null };
      window.__touchDebug = info;
      if (dbgEl) dbgEl.textContent = 'Mathafi tour v' + info.v + '\n' + type + ' id=' + info.id + ' x=' + info.x + ' y=' + info.y +
        '\ndx=' + info.dx + ' yaw=' + info.yawDeg + '° scrollY=' + info.scrollY + '\n' + info.win + ' ptrs=' + info.ptrs + ' on ' + info.target;
    };
    /* قفل scroll الصفحة نهائياً فـ الجولة: أول سحبة ما خاصهاش تscrollي المتصفح */
    addEventListener('scroll', () => { if (scrollY || scrollX) scrollTo(0, 0); }, { passive: true });
    document.addEventListener('touchmove', e => { if (!isScrollable(e.target)) e.preventDefault(); }, { passive: false });
    let lastTap = { t: 0, x: 0, y: 0 };
    const touchTargets = new Map();                            // identifier -> عنصر البداية (زر/رابط/marker)
    document.addEventListener('touchstart', e => {
      let ours = false;
      for (const t of e.changedTouches) {
        dbgTouch('touchstart', t, 0);
        if (inJoy(t.clientX, t.clientY)) continue;             // داخل دائرة joystick: المشي
        if (isUI(t.target)) continue;                          // panel/HUD/أزرار التدوير عندهم معالجتهم
        ours = true;
        touchTargets.set(t.identifier, t.target);
        dragStart('t' + t.identifier, t.clientX, t.clientY);
      }
      if (ours) e.preventDefault();                            // لا scroll لا zoom لا double-tap-zoom — من أول صبع
    }, { passive: false });
    document.addEventListener('touchmove', e => {
      let ours = false;
      for (const t of e.changedTouches) if (ptrs.has('t' + t.identifier)) { ours = true; const d0 = ptrs.get('t' + t.identifier); const dx0 = t.clientX - d0.x; dragMove('t' + t.identifier, t.clientX, t.clientY, touchSens()); showDot(t.clientX, t.clientY, dx0); dbgTouch('touchmove', t, t.clientX - d0.sx); }
      if (ours) e.preventDefault();
    }, { passive: false });
    const tend = e => {
      let ours = false;
      for (const t of e.changedTouches) {
        const id = 't' + t.identifier; if (!ptrs.has(id)) continue;
        ours = true;
        const target = touchTargets.get(t.identifier); touchTargets.delete(t.identifier);
        const r = dragEnd(id, t.clientX, t.clientY); dbgTouch(e.type, t, r ? r.moved : null);
        if (e.type === 'touchcancel' || !r) continue;
        if (r.moved > 8) suppressClickUntil = performance.now() + 350;
        if (r.single && r.moved < 8) {                                   // tap: بلا حد زمني صارم (jank كيأخر touchend)
          const btn = target && target.closest ? target.closest('button,a') : null;
          if (target && target.id === 'minimap') { const mm2 = $('minimap'); if (mm2.onclick) mm2.onclick({ clientX: t.clientX, clientY: t.clientY }); }
          else if (btn) btn.click();                                     // tap على زر/رابط/marker (touchstart preventDefault كيمنع click الطبيعي)
          else if (r.dt < 1500) {
            const now = performance.now();
            if (now - lastTap.t < 350 && Math.hypot(t.clientX - lastTap.x, t.clientY - lastTap.y) < 40) { lastTap.t = 0; recenterCam(); continue; }
            lastTap = { t: now, x: t.clientX, y: t.clientY };
            activate(pickAt(t.clientX, t.clientY));                      // tap على قطعة/باب فـ العرض
          }
        }
      }
      if (!ptrs.size) hideDot();
      if (ours) e.preventDefault();                            // يمنع click المزدوج وzoom
    };
    document.addEventListener('touchend', tend, { passive: false });
    document.addEventListener('touchcancel', tend, { passive: false });
    document.addEventListener('gesturestart', e => e.preventDefault());   // iOS pinch-zoom ديال الصفحة
    el.addEventListener('touchstart', e => e.preventDefault(), { passive: false });   // أول صبع ما يscrollيش
    addEventListener('mousemove', e => { if (input.locked && !state.inspect) { state.yaw -= e.movementX * .0022; state.pitch = Math.max(-1.1, Math.min(1.1, state.pitch - e.movementY * .002)); } });

    /* pointer lock (اختياري) */
    const lb = $('lockBtn'); if (touch || !el.requestPointerLock) lb.style.display = 'none';
    lb.onclick = () => (document.pointerLockElement ? document.exitPointerLock() : el.requestPointerLock());
    document.addEventListener('pointerlockchange', () => { input.locked = document.pointerLockElement === el; lb.textContent = input.locked ? tr('unlock') : tr('lock'); });
    const vb = $('viewBtn'); if (vb) vb.onclick = () => setView(viewMode === 'third' ? 'first' : 'third');
    const rb = $('recenterBtn'); if (rb) rb.onclick = () => recenterCam();
    /* أزرار تدوير ⟲ ⟳ (hold): بديل مضمون إلا المتصفح حبس gesture السحب.
       touchstart صريح بـ preventDefault — خدامة حتى إلا drag ما خدامش. */
    document.querySelectorAll('.rotBtn[data-rot]').forEach(b => {
      const dir = +b.dataset.rot;
      const on = e => { e.preventDefault(); e.stopPropagation(); input.rotBtn = dir; dragVel.yaw = 0; dbgTouch('rotBtn' + (dir > 0 ? 'L' : 'R'), e.changedTouches ? e.changedTouches[0] : e, dir); };
      const off = e => { if (input.rotBtn === dir) input.rotBtn = 0; input.lastDragEnd = performance.now(); relockAfterRotate(); if (e.cancelable) e.preventDefault(); };
      b.addEventListener('touchstart', on, { passive: false });
      b.addEventListener('touchend', off, { passive: false });
      b.addEventListener('touchcancel', off, { passive: false });
      b.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') on(e); });
      b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
      b.addEventListener('contextmenu', e => e.preventDefault());
    });
    const fb = $('followBtn');
    if (fb) {
      const paintFollow = () => fb.setAttribute('aria-pressed', input.autoFollow ? 'true' : 'false');
      paintFollow();
      fb.addEventListener('click', () => { input.autoFollow = !input.autoFollow; store.set('autoFollow', input.autoFollow); paintFollow(); });
    }
    el.addEventListener('dblclick', () => recenterCam());

    /* joystick افتراضي (موبايل) */
    const joy = $('joy'), knob = $('joyKnob'); let jid = null;
    if (touch) joy.style.display = 'block';   // joystick يبقى (Bilal: نخليو هادي)
    const jm = e => { const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2 - 14; let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; } knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; input.jx = dx / R; input.jy = -dy / R; if (l > 6) cancelPath(); };
    joy.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; jid = e.pointerId; try { joy.setPointerCapture(jid); } catch (err) {} jm(e); });
    joy.addEventListener('pointermove', e => { if (e.pointerType !== 'touch' && e.pointerId === jid) jm(e); });
    const jend = e => { if (e.pointerId !== jid) return; jid = null; input.jx = input.jy = 0; knob.style.transform = ''; };
    joy.addEventListener('pointerup', jend); joy.addEventListener('pointercancel', jend);
    /* joystick باللمس الصريح: إبهام المشي مستقل تماماً على صبع التدوير */
    let jtid = null;
    joy.addEventListener('touchstart', e => { const t = e.changedTouches[0]; if (!inJoy(t.clientX, t.clientY)) return; jtid = t.identifier; jm(t); e.preventDefault(); e.stopPropagation(); }, { passive: false });
    document.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === jtid) { jm(t); e.preventDefault(); } }, { passive: false });
    const jtend = e => { for (const t of e.changedTouches) if (t.identifier === jtid) { jtid = null; input.jx = input.jy = 0; knob.style.transform = ''; } };
    document.addEventListener('touchend', jtend); document.addEventListener('touchcancel', jtend);
  }
  function stepInput(dt) {
    if (!state.inspect && (Math.abs(dragVel.yaw) > .01 || Math.abs(dragVel.pitch) > .01)) {   // inertia التدوير
      state.yaw += dragVel.yaw * dt; state.pitch = Math.max(-.85, Math.min(.85, state.pitch + dragVel.pitch * dt));
      const dec = Math.exp(-5.0 * dt); dragVel.yaw *= dec; dragVel.pitch *= dec;
    }
    if (input.rotBtn && !state.inspect) { state.yaw += input.rotBtn * 3.2 * dt; dragVel.yaw = 0; }   // ⟲ ⟳ hold-to-rotate
    const k = input.keys; let f = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0) + input.jy, r = (k.d ? 1 : 0) - (k.a ? 1 : 0) + input.jx;
    const jm = Math.hypot(input.jx, input.jy); if (jm < .14) { f -= input.jy; r -= input.jx; }   // deadzone العصا
    const turn = (k.arrowleft ? 1 : 0) - (k.arrowright ? 1 : 0); if (turn && !state.inspect) state.yaw += turn * 1.8 * dt;
    let tx = 0, tz = 0, sp = k.shift ? 3.6 : 2.2;   // سرعة مشي طبيعية
    if (state.path && state.path.length && !state.inspect) {                    // مشي أوتوماتيكي
      const p = state.path[0], dx = p.x - state.x, dz = p.z - state.z, d = Math.hypot(dx, dz);
      if (d < .3) { state.path.shift(); if (!state.path.length) { state.path = null; const cb = state.onArrive; state.onArrive = null; if (cb) cb(); } }
      else { sp = 3.6; tx = dx / d * sp; tz = dz / d * sp; state.yaw += wrapPi(Math.atan2(-dx, -dz) - state.yaw) * (1 - Math.exp(-5 * dt)); state.pitch *= .94; }
    } else if ((f || r) && !state.inspect) {
      const joyActive = jm >= .14;
      if (joyActive) {
        /* عصا المشي: اتجاه المشي كيتقفل فـ العالم ملي كتبدا/كتبدل زاوية العصا،
           والكاميرا كتسهّل ورا الشخصية (auto-follow) — الجولة كتلعب بالعصا
           بوحدها بلا ما تحتاج gesture تدوير. كيوقف ملي كتسحب/كتدوّر يدوياً. */
        const joyAng = Math.atan2(input.jx, input.jy);
        if (!input.lockOn || Math.abs(wrapPi(joyAng - input.lockJoyAng)) > .45) {
          input.lockOn = true; input.lockJoyAng = joyAng;
          input.lockFace = state.yaw - joyAng;                 // اتجاه المشي فـ العالم
        }
        const mag = Math.min(1, jm);
        tx = -Math.sin(input.lockFace) * sp * Math.max(.35, mag);
        tz = -Math.cos(input.lockFace) * sp * Math.max(.35, mag);
        if (input.autoFollow && viewMode === 'third' && !input.dragging && !input.rotBtn &&
            performance.now() - input.lastDragEnd > 2500) {
          state.yaw += wrapPi(input.lockFace - state.yaw) * (1 - Math.exp(-2.2 * dt));
        }
      } else {
        const fx = -Math.sin(state.yaw), fz = -Math.cos(state.yaw), rx = Math.cos(state.yaw), rz = -Math.sin(state.yaw);
        let mx = fx * f + rx * r, mz = fz * f + rz * r; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
        const mag = Math.min(1, Math.hypot(f, r)); tx = mx * sp * Math.max(.35, mag); tz = mz * sp * Math.max(.35, mag);   // سرعة تناسبية مع العصا
      }
    }
    if (jm < .14) input.lockOn = false;
    /* مساعدة الباب: ملي الشخصية قريبة من باب وكتمشي فـ اتجاهو، كنوجّهوها
       بشوية نحو وسط الممر باش ما تعلقش فـ جنب القوس. */
    if ((tx || tz) && !state.path) {
      for (let i = 0; i < passes.length; i++) {
        const pp = passes[i], dx = pp.x - state.x, dz = pp.z - state.z, d = Math.hypot(dx, dz);
        if (d > 2.4 || d < .25) continue;
        const sp0 = Math.hypot(tx, tz), toward = (tx * dx + tz * dz) / (sp0 * d || 1);
        if (toward < .45) continue;
        const lat = dx * pp.n.z - dz * pp.n.x;                    // البعد على خط وسط الممر
        if (Math.abs(lat) < .12 || Math.abs(lat) > 1.5) continue;
        const pull = Math.min(.85, Math.abs(lat) * .8) * sp0;
        tx += pp.n.z * Math.sign(lat) * pull; tz += -pp.n.x * Math.sign(lat) * pull;
        const sp1 = Math.hypot(tx, tz); tx *= sp0 / sp1; tz *= sp0 / sp1;   // نفس السرعة، غير الاتجاه كيتصحح
        break;
      }
    }
    const a = 1 - Math.exp(-6.5 * dt);   // بداية/وقوف ناعمين
    vel.x += (tx - vel.x) * a; vel.z += (tz - vel.z) * a;
    if (Math.abs(vel.x) + Math.abs(vel.z) > .01) {
      if (state.path && state.path.length) { state.x += vel.x * dt; state.z += vel.z * dt; }
      else {
        const prog = tryMove(vel.x * dt, vel.z * dt);
        if (prog < .25) { vel.x *= .35; vel.z *= .35; }          // محبوسة: بلا دفع مستمر ضد الحيط
        /* حبس طويل رغم الإدخال: فك الحبس نحو أقرب بلاصة صالحة */
        if ((tx || tz) && prog < .12) { input.stuckT = (input.stuckT || 0) + dt; if (input.stuckT > .7) { input.stuckT = 0; if (!unstuck()) { const c = (state.room || court).center; tryMove(Math.sign(c.x - state.x) * .22, Math.sign(c.z - state.z) * .22); } } }
        else input.stuckT = 0;
      }
    }
  }

  /* ───────── 17. Plan (minimap) cliquable ───────── */
  const mm = $('minimap'), mx = mm.getContext('2d'); let MS = { s: 1, ox: 0, oz: 0, x0: 0, z0: 0 };
  function buildMinimap() {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; rooms.forEach(r => { x0 = Math.min(x0, r.bbox.x0); x1 = Math.max(x1, r.bbox.x1); z0 = Math.min(z0, r.bbox.z0); z1 = Math.max(z1, r.bbox.z1); });
    const cssW = mm.clientWidth || 168, cssH = mm.clientHeight || 168, dpr = Math.min(devicePixelRatio || 1, 2); mm.width = cssW * dpr; mm.height = cssH * dpr;
    const s = Math.min((mm.width - 16) / (x1 - x0), (mm.height - 16) / (z1 - z0));
    MS = { s, x0, z0, ox: (mm.width - (x1 - x0) * s) / 2, oz: (mm.height - (z1 - z0) * s) / 2 };
    mm.onclick = e => {
      const r = mm.getBoundingClientRect(), cx = (e.clientX - r.left) * mm.width / r.width, cy = (e.clientY - r.top) * mm.height / r.height;
      const wx = (cx - MS.ox) / MS.s + MS.x0, wz = (cy - MS.oz) / MS.s + MS.z0, hit = rooms.find(r => r.inside(wx, wz, 0)); if (hit) goToRoom(hit);
    };
  }
  const mp = (x, z) => [MS.ox + (x - MS.x0) * MS.s, MS.oz + (z - MS.z0) * MS.s];
  function drawMinimap() {
    mx.clearRect(0, 0, mm.width, mm.height);
    rooms.forEach((r, i) => {
      mx.beginPath(); r.poly.forEach((p, k) => { const q = mp(p.x, p.z); k ? mx.lineTo(q[0], q[1]) : mx.moveTo(q[0], q[1]); }); mx.closePath();
      mx.fillStyle = r === state.room ? 'rgba(201,164,92,.34)' : 'rgba(201,164,92,.12)'; mx.fill(); mx.strokeStyle = r === state.room ? '#E7D0A0' : 'rgba(201,164,92,.55)'; mx.lineWidth = r === state.room ? 2 : 1.1; mx.stroke();
      const c = mp(r.center.x, r.center.z); mx.fillStyle = '#E7D0A0'; mx.font = 'bold ' + Math.round(mm.width * .08) + 'px Cairo,sans-serif'; mx.textAlign = 'center'; mx.textBaseline = 'middle'; mx.fillText(r === court ? '✦' : String(rooms.indexOf(r)), c[0], c[1]);
    });
    passes.forEach(p => { const a = mp(p.x - p.n.z * DW / 2, p.z + p.n.x * DW / 2), b = mp(p.x + p.n.z * DW / 2, p.z - p.n.x * DW / 2); mx.strokeStyle = '#F6F1E6'; mx.lineWidth = 3; mx.beginPath(); mx.moveTo(a[0], a[1]); mx.lineTo(b[0], b[1]); mx.stroke(); });
    const q = mp(state.x, state.z), fx = -Math.sin(state.yaw), fz = -Math.cos(state.yaw), L = mm.width * .05;
    mx.fillStyle = '#E8C766'; mx.strokeStyle = '#140E0A'; mx.lineWidth = 2; mx.beginPath(); mx.moveTo(q[0] + fx * L * 1.5, q[1] + fz * L * 1.5); mx.lineTo(q[0] - fx * L + fz * L, q[1] - fz * L - fx * L); mx.lineTo(q[0] - fx * L - fz * L, q[1] - fz * L + fx * L); mx.closePath(); mx.fill(); mx.stroke();
  }

  /* ───────── 18. Langue AR/FR (RTL-safe) ───────── */
  function applyLang() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = tr(n.dataset.i18n); });
    $('hint').textContent = tr(touch ? 'hintTouch' : 'hintDesk'); $('langBtn').textContent = lang === 'ar' ? 'FR' : 'AR';
    $('lockBtn').textContent = input.locked ? tr('unlock') : tr('lock'); $('minimap').title = tr('map'); paintViewBtn(); const rcb = $('recenterBtn'); if (rcb) rcb.textContent = tr('recenter');
    labels.forEach(l => l.redraw()); fillRooms(); fillHud(); if (state.room) showRoomTitle(state.room); if (typeof sharedApplyLang === 'function') sharedApplyLang(); if (typeof guideApplyLang === 'function') guideApplyLang();
  }
  $('langBtn').onclick = () => { lang = lang === 'ar' ? 'fr' : 'ar'; store.set('lang', lang); applyLang(); };

  /* ───────── Guide: شخصية مغربية (جلابة + طربوش) كتمشي قدامك وكتبان ديما ───────── */
  const guide = (() => {
    const g = new THREE.Group();
    const fabric = new S({ color: 0xd8ccb2, roughness: .96, metalness: 0, envMapIntensity: .22 });
    const skin = new S({ color: 0xb0805c, roughness: .78, metalness: 0 });
    const leather = new S({ color: 0x8a6a2e, roughness: .85 });
    const add = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); (parent || g).add(m); return m; };
    /* جلابة: بروفيل بعرض الكتاف واتساع التحت */
    const prof = [[.30,0],[.33,.10],[.31,.55],[.27,1.00],[.25,1.22],[.24,1.36],[.185,1.44],[.11,1.50],[.085,1.54]]
      .map(q => new THREE.Vector2(q[0], q[1]));
    add(new THREE.LatheGeometry(prof, 24), fabric, 0, 0, 0);
    /* طوق واقف (mandarin) */
    add(new THREE.CylinderGeometry(.085, .095, .11, 18, 1, true), fabric, 0, 1.44, 0);
    /* حزام */
    add(new THREE.TorusGeometry(.255, .022, 8, 24), MAT.brass, 0, 1.18, 0).rotation.x = ROT;
    /* رقبة + رأس */
    add(new THREE.CylinderGeometry(.055, .07, .12, 12), skin, 0, 1.58, 0);
    const head = add(new THREE.SphereGeometry(.105, 20, 16), skin, 0, 1.69, 0); head.scale.set(.94, 1.06, .96);
    add(new THREE.SphereGeometry(.03, 10, 8), skin, 0, 1.655, .095);           // أنف صغير
    /* طربوش */
    add(new THREE.CylinderGeometry(.083, .092, .12, 18), new S({ color: 0x9d1c22, roughness: .88 }), 0, 1.80, 0);
    add(new THREE.TorusGeometry(.083, .008, 6, 18), new S({ color: 0x6d1116, roughness: .9 }), 0, 1.862, 0).rotation.x = ROT;
    add(new THREE.SphereGeometry(.014, 8, 6), new S({ color: 0x111111 }), .05, 1.845, .05);   // خرقة الطربوش
    /* أكمام (pivots فـ الكتاف) */
    const sleeve = (x) => {
      const piv = new THREE.Group(); piv.position.set(x, 1.40, 0); g.add(piv);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(.075, .058, .60, 12), fabric); m.position.y = -.30; piv.add(m);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 10), skin); hand.position.y = -.62; piv.add(hand);
      piv.rotation.z = x > 0 ? -.10 : .10; return piv;
    };
    const armL = sleeve(-.215), armR = sleeve(.215);
    /* ساقين + بلغة */
    const leg = (x) => {
      const piv = new THREE.Group(); piv.position.set(x, .46, 0); g.add(piv);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(.055, .05, .42, 10), fabric); m.position.y = -.21; piv.add(m);
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8), leather); shoe.scale.set(1, .7, 1.5); shoe.position.set(0, -.44, .03); piv.add(shoe);
      return piv;
    };
    const legL = leg(-.085), legR = leg(.085);
    /* ظل تحت الشخص */
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), MAT.shadow); sh.rotation.x = -ROT; sh.position.y = .012; g.add(sh);
    if (!weak) g.traverse(o => { if (o.isMesh && o.material !== MAT.shadow) o.castShadow = true; });
    g.scale.setScalar(1); g.visible = false; scene.add(g);
    return { g, armL, armR, legL, legR, x: 0, z: 0, ph: 0, ready: false };
  })();
  /* Guide compagnon: كيبقى مع الزائر، كيتبعو، وكيشرح كل قطعة كيقرب ليها
     باللغة المختارة (AR/FR) من بيانات الكتالوج — بلا حقائق مخترعة. */
  const tag = $('guideTag'), tagPos = new THREE.Vector3();
  const guideState = { on: store.get('guideOn', true) !== false, art: null, suppressed: null, blend: 0, speaking: false };
  const CAT_FR = { photos: 'Photographies anciennes', crafts: 'Artisanat traditionnel', clothes: 'Vêtements', manuscripts: 'Manuscrits', jewelry: 'Bijoux traditionnels', historic: 'Pièces historiques' };
  const gPanel = document.createElement('aside'); gPanel.id = 'guidePanel'; gPanel.hidden = true;
  gPanel.setAttribute('aria-live', 'polite');
  gPanel.innerHTML = '<div class="gp-head"><strong id="gpName"></strong><button id="gpClose" type="button" aria-label="close">✕</button></div>' +
    '<h3 id="gpTitle"></h3><p id="gpMeta"></p><p id="gpText"></p>' +
    '<button id="gpListen" type="button"></button>';
  const gStyle = document.createElement('style');
  gStyle.textContent = '#guidePanel{position:fixed;z-index:30;inset-inline-start:12px;bottom:150px;width:min(300px,calc(100vw - 24px));max-height:46vh;overflow:auto;background:rgba(16,11,7,.94);border:1px solid rgba(201,164,92,.55);border-radius:14px;color:#F6F1E6;padding:12px 14px;box-shadow:0 12px 34px rgba(0,0,0,.5);font-family:Cairo,sans-serif}' +
    '#guidePanel h3{margin:.25rem 0;color:#E7D0A0;font-size:1.02rem}#guidePanel p{margin:.3rem 0;font-size:.86rem;line-height:1.55}' +
    '#gpMeta{color:#C9A45C;font-size:.78rem}.gp-head{display:flex;justify-content:space-between;align-items:center;color:#E8C766}' +
    '#gpClose{background:none;border:0;color:#E7D0A0;font-size:1rem;cursor:pointer;min-width:40px;min-height:40px}' +
    '#gpListen{margin-top:8px;background:#C9A45C;color:#140E0A;border:0;border-radius:999px;padding:.55rem 1rem;font-weight:700;cursor:pointer;min-height:44px}' +
    '@media (max-height:500px){#guidePanel{bottom:12px;max-height:62vh;overflow:auto}}';
  document.head.appendChild(gStyle); document.body.appendChild(gPanel);
  const gBtn = document.createElement('button');
  gBtn.className = 'btn'; gBtn.id = 'guideBtn'; gBtn.type = 'button';
  const toolsEl = document.querySelector('.tools'); if (toolsEl) toolsEl.appendChild(gBtn);
  function guideText(a) {
    const fr = lang === 'fr';
    const cat = fr ? (CAT_FR[a.category] || '') : ((window.MATHAFI && MATHAFI.CATEGORIES[a.category]) || '');
    const bits = [cat, tx(a, 'era'), tx(a, 'origin') || tx(a, 'region'), (fr && a.fr && a.fr.material) || a.material].filter(Boolean);
    return { title: tx(a, 'title'), meta: bits.join(fr ? ' · ' : ' · '), text: tx(a, 'story') || bits.join(fr ? ', ' : '، ') };
  }
  function paintGuidePanel() {
    gBtn.textContent = tr('guide'); gBtn.setAttribute('aria-pressed', guideState.on ? 'true' : 'false');
    gBtn.style.opacity = guideState.on ? '1' : '.55';
    $('gpName').textContent = '🧭 ' + tr('guideName');
    $('gpListen').textContent = tr('guideListen'); $('gpClose').setAttribute('aria-label', tr('guideClose'));
    if (guideState.art) { const d = guideText(guideState.art.a);
      $('gpTitle').textContent = d.title; $('gpMeta').textContent = d.meta; $('gpText').textContent = d.text; }
  }
  function guideApplyLang() { paintGuidePanel(); }
  function stopGuideSpeech() { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} guideState.speaking = false; }
  $('gpClose').onclick = () => { guideState.suppressed = guideState.art; guideState.art = null; gPanel.hidden = true; stopGuideSpeech(); };
  $('gpListen').onclick = () => {
    if (!guideState.art || !window.speechSynthesis) return;
    stopGuideSpeech();
    const d = guideText(guideState.art.a);
    const u = new SpeechSynthesisUtterance(d.title + '. ' + d.meta + '. ' + d.text);
    u.lang = lang === 'fr' ? 'fr-FR' : 'ar-MA'; u.rate = .95;
    const v = speechSynthesis.getVoices().find(x => x.lang && x.lang.toLowerCase().startsWith(lang === 'fr' ? 'fr' : 'ar'));
    if (v) u.voice = v;
    u.onend = u.onerror = () => { guideState.speaking = false; };
    guideState.speaking = true; speechSynthesis.speak(u);
  };
  gBtn.onclick = () => { guideState.on = !guideState.on; store.set('guideOn', guideState.on);
    if (!guideState.on) { gPanel.hidden = true; guideState.art = null; stopGuideSpeech(); } paintGuidePanel(); };
  paintGuidePanel();
  const artPos = art => art._wp || (art._wp = art.hit.getWorldPosition(new THREE.Vector3()));   // مواضع ثابتة: بلا حساب كل frame
  function spotFor(art) {
    if (art._spot !== undefined) return art._spot;
    const c = artPos(art), a0 = Math.atan2(-c.z + art.room.arrival.z, -c.x + art.room.arrival.x);
    art._spot = null;
    for (const d of [1.9, 2.3, 1.3]) for (const o of [0, .8, -.8, 1.6, -1.6, 3.14]) { const x = c.x + Math.cos(a0 + o) * d, z = c.z + Math.sin(a0 + o) * d; if (walkable(x, z) && !inPass(x, z)) { art._spot = { x, z }; break; } }
    return art._spot;
  }
  let nearCache = null, nearFrame = -9;
  function nearestArt() {
    if (state.inspect) return state.inspect;
    if (frameN - nearFrame < 6) return nearCache;                  // 10 مرات فـ الثانية كافية
    nearFrame = frameN;
    let best = null, bd = 2.9;
    (state.room ? state.room.arts : []).forEach(art => {
      const c = artPos(art), d = Math.hypot(c.x - state.x, c.z - state.z);
      if (d < bd) { bd = d; best = art; }
    });
    return nearCache = best;
  }
  function updateGuide(dt, t) {
    const G = guide;
    if (!guideState.on) { G.g.visible = false; tag.hidden = true; return; }
    // قطعة قريبة => شرح؛ بعيدة => إخفاء الشرح وإيقاف الصوت
    const near = nearestArt();
    if (near && near !== guideState.suppressed) {
      if (guideState.art !== near) { guideState.art = near; paintGuidePanel(); }
      gPanel.hidden = false;
    } else {
      if (!near) guideState.suppressed = null;
      if (guideState.art && !state.inspect) { guideState.art = null; gPanel.hidden = true; stopGuideSpeech(); }
    }
    // الهدف: جنب القطعة ملي كيشرح، وإلا جنب الزائر (يمينه ووراه شوية)
    let tgt = null;
    if (guideState.art) tgt = spotFor(guideState.art);
    if (!tgt) {
      const bx = Math.sin(state.yaw), bz = Math.cos(state.yaw), rx = Math.cos(state.yaw), rz = -Math.sin(state.yaw);
      for (const [f, r] of [[-1.5, 1.25], [-1.5, -1.25], [-2.1, .8], [-2.1, -.8], [-2.4, 0], [0, 1.7], [0, -1.7]]) {
        const x = state.x + bx * f + rx * r, z = state.z + bz * f + rz * r;
        if (walkable(x, z) && !inPass(x, z)) { tgt = { x, z }; break; }   // المرشد عمرو ما يسد الباب ولا يوقف فوق الزائر
      }
    }
    if (!G.ready) { G.x = tgt ? tgt.x : state.x + 1.3; G.z = tgt ? tgt.z : state.z; G.ready = true; }
    let dx = 0, dz = 0, d = 0, speed = 0;
    if (tgt) { dx = tgt.x - G.x; dz = tgt.z - G.z; d = Math.hypot(dx, dz); }
    if (d > 7) { G.x = tgt.x; G.z = tgt.z; d = 0; }   // لحاق فوري عند تبديل القاعة/البعد
    else if (d > .32) {
      speed = Math.min(2.5, .7 + d * 1.5);
      const nx = G.x + dx / d * speed * dt, nz = G.z + dz / d * speed * dt;
      if (walkable(nx, nz)) { G.x = nx; G.z = nz; }
      else if (walkable(nx, G.z)) G.x = nx; else if (walkable(G.x, nz)) G.z = nz; else speed = 0;
    }
    const face = speed > .15 ? Math.atan2(dx, dz)
      : guideState.art ? Math.atan2(state.x - G.x, state.z - G.z)
      : Math.atan2(state.x - G.x, state.z - G.z);
    G.g.rotation.y += wrapPi(face - G.g.rotation.y) * Math.min(1, dt * 6);
    // مشي طبيعي متناسق (نفس منطق الشخصية) + إيماءة شرح باليد
    const target = (!reduce && speed > .18) ? Math.min(1, speed / 1.6) : 0;
    guideState.blend += (target - guideState.blend) * (1 - Math.exp(-7 * dt));
    const b = guideState.blend;
    G.ph += dt * (b > .02 ? Math.max(.6, speed) * 4.35 * Math.max(b, .35) : 1.6);
    const sw = Math.sin(G.ph) * .5 * b;
    G.legL.rotation.x = sw; G.legR.rotation.x = -sw;
    G.armL.rotation.x = -sw * .72;
    G.armR.rotation.x = guideState.art && b < .3 ? -.85 + Math.sin(t * 2.2) * .18 : sw * .72;
    G.g.position.set(G.x, b * Math.abs(Math.sin(G.ph)) * .035, G.z);
    G.g.visible = true;
    // بطاقة الاسم فوق الرأس
    tagPos.set(G.x, 2.12, G.z).project(camera);
    if (tagPos.z < 1 && Math.abs(tagPos.x) < .92 && Math.abs(tagPos.y) < .92) {
      tag.textContent = '🧭 ' + tr('guideName'); tag.hidden = false;
      tag.style.left = (tagPos.x + 1) * innerWidth / 2 + 'px';
      tag.style.top = (1 - tagPos.y) * innerHeight / 2 + 'px';
    } else tag.hidden = true;
  }

  /* ───────── 18b. جولة مشتركة: شخصيات + دعوة برابط + مزامنة بلا backend ─────────
     النقل: PeerJS (WebRTC مباشر بين الأجهزة، broker ديال peerjs.com غير للتعارف)
     + BroadcastChannel كاحتياط لنفس المتصفح (جوج tabs). المضيف كيمرّر رسائل
     الضيوف لبعضهم (relay) باش يقدرو يكونو أكثر من جوج. */
  const shared = (() => {
    const panel = $('sharedPanel'); if (!panel) return null;
    const statusEl = $('sharedStatus3d'), friendsEl = $('sharedFriends3d'), logEl = $('sharedChatLog');
    const nameEl = $('sharedName3d'), joinEl = $('sharedJoin3d');
    const profile = store.get('profile', {}) || {};
    let avatarKind = profile.avatar === 'woman' ? 'woman' : 'man';
    nameEl.value = profile.name || '';
    const myId = 'p' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    let seq = 0, roomCode = '', role = '', peer = null, bc = null, joinedAt = 0;
    const conns = new Map();          // peerId -> DataConnection (host: guests, guest: host)
    const peers = new Map();          // clientId -> {name, avatar, x,z,yaw,room,moving,last, obj}
    const seen = new Set();           // dedupe (PeerJS + BroadcastChannel كيوصلو نفس الرسالة)
    let lastSent = { x: 1e9, z: 0, yaw: 0, room: '' }, sendAcc = 0, heartAcc = 0, statusKey = '';
    let own = null, ownKind = '', ownName = '', faceYaw = state.yaw;   // شخصيتك نتا (منظور ثالث)

    const myName = () => (nameEl.value || '').trim().slice(0, 24) || tr('visitor');
    function saveProfile() { store.set('profile', { name: myName(), avatar: avatarKind }); }
    function setStatus(k, extra) { statusKey = k; statusEl.textContent = (k ? tr(k) : '') + (extra || ''); }
    function paintAvatars() {
      panel.querySelectorAll('[data-avatar]').forEach(b => {
        const on = b.dataset.avatar === avatarKind;
        b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    function paintFriends() {
      const names = [...peers.values()].map(p => p.name);
      friendsEl.innerHTML = roomCode
        ? (names.length ? '<b>' + tr('friendsHere') + '</b> ' + names.map(escHtml).join('، ') : tr('alone')) : '';
      $('sharedLeave3d').hidden = !roomCode;
    }

    /* ── صوت: ميكروفون الجولة المشتركة (PeerJS media calls) ──
       الميكرو مسكوت افتراضياً، ما كيشتغل غير بضغطة صريحة. مؤشر 🎤 باين
       دائماً ملي خدام، والكتم فوري (tracks كيوقفو). الصوت peer-to-peer:
       كل مشارك كيتصل بالآخرين (mesh) — المضيف ما كيمرّرش الصوت. */
    let micStream = null, micOn = false, micCtx = null, micAnalyser = null, micTimer = 0;
    const calls = new Map();          // peerId -> MediaConnection
    const remoteAudios = new Map();   // peerId -> <audio>
    function paintMic() {
      const b = $('sharedMic3d'), live = $('micLive');
      if (b) b.setAttribute('aria-pressed', micOn ? 'true' : 'false');
      if (live) live.hidden = !micOn;
      const st = $('sharedMicState');
      if (st && micOn) st.textContent = tr('micOnMsg');
    }
    function silentStream() {          // جواب بلا ميكرو: مكالمة باتجاه واحد
      try {
        const ctx = micCtx || (micCtx = new (window.AudioContext || window.webkitAudioContext)());
        const dst = ctx.createMediaStreamDestination();
        const osc = ctx.createOscillator(), g = ctx.createGain();
        g.gain.value = 0; osc.connect(g); g.connect(dst); osc.start();
        return dst.stream;
      } catch (e) { return null; }
    }
    function playRemote(peerId, stream) {
      let a = remoteAudios.get(peerId);
      if (!a) {
        a = document.createElement('audio');
        a.autoplay = true; a.playsInline = true; a.style.display = 'none';
        document.body.appendChild(a); remoteAudios.set(peerId, a);
      }
      a.srcObject = stream;
      const pr = a.play(); if (pr && pr.catch) pr.catch(() => {});
    }
    function wireCall(call) {
      const pid = call.peer;
      const old = calls.get(pid);
      if (old && old !== call) { try { old.close(); } catch (e) {} }
      calls.set(pid, call);
      call.on('stream', stream => playRemote(pid, stream));
      const cleanup = () => {
        if (calls.get(pid) === call) calls.delete(pid);
        const a = remoteAudios.get(pid);
        if (a) { a.srcObject = null; a.remove(); remoteAudios.delete(pid); }
      };
      call.on('close', cleanup); call.on('error', cleanup);
    }
    function maybeCall(peerId) {
      if (!micOn || !micStream || !peer || !peer.id || !peerId || peerId === peer.id) return;
      if (calls.has(peerId)) return;
      /* mesh بلا مكالمات مزدوجة: غير اللي peerId ديالو أصغر كيبدا المكالمة،
         والآخر كيجاوب. إلا الآخر ما شغّلش الميكرو، كيجاوب بـ stream صامت. */
      if (peer.id > peerId) return;
      try { const call = peer.call(peerId, micStream); if (call) wireCall(call); } catch (e) {}
    }
    function callAllPeers() {
      conns.forEach((c, pid) => maybeCall(pid));
      peers.forEach(p => { if (p.peerId) maybeCall(p.peerId); });
    }
    function stopMic() {
      micOn = false;
      if (micTimer) { clearInterval(micTimer); micTimer = 0; }
      calls.forEach(c => { try { c.close(); } catch (e) {} }); calls.clear();
      remoteAudios.forEach(a => { a.srcObject = null; a.remove(); }); remoteAudios.clear();
      if (micStream) { micStream.getTracks().forEach(t => t.stop()); micStream = null; }
      micAnalyser = null;
      const b = $('sharedMic3d'), live = $('micLive');
      if (b) b.classList.remove('speaking'); if (live) live.classList.remove('speaking');
      paintMic();
      const st = $('sharedMicState'); if (st) st.textContent = tr('micOffMsg');
    }
    async function toggleMic() {
      if (micOn) { stopMic(); return false; }
      const st = $('sharedMicState');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (st) st.textContent = tr('micNone'); return false;
      }
      try {
        micStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
      } catch (e) {
        const name = e && e.name;
        if (st) st.textContent = tr(name === 'NotAllowedError' || name === 'SecurityError' ? 'micDenied'
          : name === 'NotFoundError' || name === 'OverconstrainedError' ? 'micNone' : 'micFail');
        micStream = null; return false;
      }
      micOn = true;
      try {   // iOS: AudioContext خاصو resume داخل gesture
        micCtx = micCtx || new (window.AudioContext || window.webkitAudioContext)();
        if (micCtx.state === 'suspended') await micCtx.resume();
        const src = micCtx.createMediaStreamSource(micStream);
        micAnalyser = micCtx.createAnalyser(); micAnalyser.fftSize = 512;
        src.connect(micAnalyser);
        const buf = new Uint8Array(micAnalyser.frequencyBinCount);
        micTimer = setInterval(() => {
          if (!micAnalyser) return;
          micAnalyser.getByteTimeDomainData(buf);
          let sum = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
          const speaking = Math.sqrt(sum / buf.length) > .035;
          const b = $('sharedMic3d'), live = $('micLive');
          if (b) b.classList.toggle('speaking', speaking);
          if (live) live.classList.toggle('speaking', speaking);
        }, 160);
      } catch (e) { /* مؤشر الكلام اختياري */ }
      paintMic();
      callAllPeers();
      if (roomCode) send('hello');   // عرّف براسك (peerId) باش الآخرين يتصلو بيك
      return true;
    }

    const escHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    function logChat(name, text) {
      const d = document.createElement('div');
      d.innerHTML = '<b>' + escHtml(name) + ':</b> ' + escHtml(text);
      logEl.appendChild(d); while (logEl.children.length > 30) logEl.firstChild.remove();
      logEl.scrollTop = logEl.scrollHeight;
    }

    /* ── الشخصيات: low-poly مفصّلة، مواد وهندسة مشتركة، بلا أضواء جديدة ──
       وجه (عينين/حواجب/ابتسامة)، لحية وطربوش بشرّابة للرجل، شعر وحزام
       مدمّة وخلالة للمرأة، أكمام وأيدي ورجلين ببلغة كيبانو فالمشي. */
    const AV = {
      skin: new S({ color: 0xa9744f, roughness: .72 }), skinW: new S({ color: 0xb9825c, roughness: .72 }),
      cream: new S({ color: 0xe9dcbc, roughness: .95, envMapIntensity: .3 }),
      creamDark: new S({ color: 0xcbb98f, roughness: .95 }),
      teal: new S({ color: 0x0e6e63, roughness: .88, envMapIntensity: .35 }),
      tealDark: new S({ color: 0x0c3f3a, roughness: .95 }),
      red: new S({ color: 0xa31e26, roughness: .85 }), hair: new S({ color: 0x241408, roughness: .95 }),
      dark: new S({ color: 0x2e2015, roughness: .9 }), leather: new S({ color: 0x9a6a2e, roughness: .8 }),
      lips: new S({ color: 0xa8433c, roughness: .6 }), coral: new S({ color: 0xc23b2a, roughness: .45 }),
      goldTrim: new S({ color: 0xd9a83c, metalness: .38, roughness: .38, emissive: 0x2e1e00, envMapIntensity: .8 }),
      burgundy: new S({ color: 0x4a0f1a, roughness: .85, envMapIntensity: .3 }),
      sweater: new S({ color: 0x083038, roughness: .92, envMapIntensity: .3 }),
      jeans: new S({ color: 0x161e2c, roughness: .9 }), pants: new S({ color: 0x1d1d21, roughness: .9 }),
      boot: new S({ color: 0x1c1410, roughness: .55, envMapIntensity: .5 })
    };
    const lathe = pts => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), 20);
    const GEO = {
      bodyM: lathe([[.295,.30],[.335,.38],[.305,.72],[.265,1.04],[.248,1.27],[.232,1.40],[.175,1.47],[.105,1.515]]),
      bodyW: lathe([[.395,.16],[.41,.25],[.355,.60],[.288,1.00],[.258,1.20],[.242,1.38],[.178,1.46],[.105,1.515]]),
      shoulders: new THREE.SphereGeometry(.195, 16, 12),
      head: new THREE.SphereGeometry(.115, 18, 14), nose: new THREE.SphereGeometry(.024, 8, 6),
      eye: new THREE.SphereGeometry(.0165, 8, 6), brow: new THREE.BoxGeometry(.046, .009, .012),
      smile: new THREE.TorusGeometry(.033, .0075, 6, 14, Math.PI),
      beard: new THREE.SphereGeometry(.096, 14, 10), mustache: new THREE.TorusGeometry(.040, .012, 6, 14, Math.PI),
      hairCap: new THREE.SphereGeometry(.120, 16, 12),
      fez: new THREE.CylinderGeometry(.089, .102, .155, 16),
      tassel: new THREE.CylinderGeometry(.006, .006, .13, 5),
      band: new THREE.TorusGeometry(.108, .017, 8, 20),
      beltW: new THREE.CylinderGeometry(.274, .286, .135, 20),
      buckle: new THREE.BoxGeometry(.095, .095, .028),
      trim: new THREE.BoxGeometry(.020, .60, .014), trimW: new THREE.BoxGeometry(.020, .44, .014),
      button: new THREE.SphereGeometry(.015, 8, 6),
      fibula: new THREE.OctahedronGeometry(.048),
      hood: new THREE.TorusGeometry(.135, .048, 8, 16),
      hem: new THREE.TorusGeometry(.398, .020, 8, 28),
      neck: new THREE.CylinderGeometry(.052, .068, .13, 10),
      sleeve: new THREE.CylinderGeometry(.088, .064, .52, 12),
      cuff: new THREE.TorusGeometry(.066, .018, 8, 16),
      hand: new THREE.SphereGeometry(.047, 10, 8),
      leg: new THREE.CylinderGeometry(.064, .056, .46, 10),
      shoe: new THREE.SphereGeometry(.062, 12, 8),
      earring: new THREE.SphereGeometry(.020, 8, 6),
      shadow: new THREE.PlaneGeometry(1.0, 1.0)
    };
    function nameSprite(name) {
      const [c, x] = cv(320, 96);
      const tex = new THREE.CanvasTexture(c); srgb(tex);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      sp.scale.set(.95, .285, 1); sp.position.y = 2.12;
      const draw = (label, chat) => {
        x.clearRect(0, 0, 320, 96);
        x.fillStyle = 'rgba(12,9,6,.82)'; x.strokeStyle = 'rgba(201,164,92,.85)'; x.lineWidth = 3;
        const r = 26; x.beginPath();
        x.moveTo(14 + r, 14); x.arcTo(306, 14, 306, 82, r); x.arcTo(306, 82, 14, 82, r);
        x.arcTo(14, 82, 14, 14, r); x.arcTo(14, 14, 306, 14, r); x.closePath(); x.fill(); x.stroke();
        x.textAlign = 'center'; x.textBaseline = 'middle';
        if (chat) {
          x.fillStyle = '#F6F1E6'; x.font = '600 27px Cairo, sans-serif';
          const words = String(chat).split(/\s+/); let l1 = '', l2 = '';
          words.forEach(w => { if ((l1 + ' ' + w).trim().length <= 18) l1 = (l1 + ' ' + w).trim(); else if ((l2 + ' ' + w).trim().length <= 18) l2 = (l2 + ' ' + w).trim(); });
          x.fillText(l1, 160, l2 ? 36 : 48); if (l2) x.fillText(l2, 160, 66);
        } else {
          x.fillStyle = '#E7D0A0'; x.font = '700 34px Cairo, sans-serif';
          x.fillText(label, 160, 50, 272);
        }
        tex.needsUpdate = true;
      };
      draw(name, '');
      return { sp, draw };
    }
    function buildAvatar(kind, name) {
      /* شخصية رشيقة بنسب إنسان حقيقية (بحال فيديو المرجع): جذع ووركين،
         ذراعين بمرفقين، رجلين بركب، شعر طويل للمرأة وقصير للرجل.
         مرأة: توب عنابي + جينز غامق + بوط. رجل: سويتر teal + سروال غامق. */
      const g = new THREE.Group(), body = new THREE.Group(), woman = kind === 'woman';
      g.add(body);
      const top = woman ? AV.burgundy : AV.sweater, bottom = woman ? AV.jeans : AV.pants;
      const skin = woman ? AV.skinW : AV.skin;
      const add = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); (parent || body).add(m); return m; };
      const cyl = (r1, r2, h, seg) => new THREE.CylinderGeometry(r1, r2, h, seg || 14);
      /* الوركين والجذع */
      const hips = add(new THREE.SphereGeometry(.155, 16, 12), bottom, 0, .94, 0);
      hips.scale.set(1.12, .72, .82);
      const torso = add(cyl(woman ? .128 : .142, woman ? .108 : .122, .46, 16), top, 0, 1.20, 0);
      torso.scale.set(1.18, 1, .78);
      const chest = add(new THREE.SphereGeometry(.150, 16, 12), top, 0, 1.40, 0);
      chest.scale.set(1.28, .72, .80);
      if (woman) {
        const belt = add(cyl(.132, .132, .045, 16), AV.goldTrim, 0, 1.005, 0); belt.scale.set(1.14, 1, .80);
        const fib = add(GEO.fibula, AV.goldTrim, .07, 1.34, .115); fib.scale.set(.7, .95, .35);
      } else {
        const collar = add(new THREE.TorusGeometry(.075, .018, 8, 18), AV.goldTrim, 0, 1.485, .01);
        collar.rotation.x = ROT - .25;
      }
      /* الرأس والوجه والشعر */
      const headG = new THREE.Group(); headG.position.set(0, 1.52, 0); body.add(headG);
      const hadd = (geo, mat, x, y, z) => add(geo, mat, x, y, z, headG);
      hadd(GEO.neck, skin, 0, -.01, 0);
      const head = hadd(GEO.head, skin, 0, .115, 0); head.scale.set(.90, 1.10, .96);
      const nose = hadd(GEO.nose, skin, 0, .092, .100); nose.scale.set(.8, 1.2, 1);
      [-1, 1].forEach(sd => {
        const eye = hadd(GEO.eye, AV.dark, sd * .041, .138, .096); eye.scale.set(1, 1.3, .55);
        const brow = hadd(GEO.brow, AV.hair, sd * .043, .178, .098); brow.rotation.z = sd * (woman ? .10 : -.14);
      });
      const smile = hadd(GEO.smile, woman ? AV.lips : AV.dark, 0, .052, .100);
      smile.rotation.z = Math.PI; smile.scale.set(1.15, .8, 1);
      if (woman) {
        const hair = hadd(GEO.hairCap, AV.hair, 0, .150, -.030); hair.scale.set(1.02, 1.05, 1.02);
        const back = hadd(new THREE.SphereGeometry(.125, 14, 12), AV.hair, 0, -.16, -.085);
        back.scale.set(1.05, 2.5, .62);                                   // شعر طويل نازل على الظهر
        [-1, 1].forEach(sd => {
          const side = hadd(new THREE.SphereGeometry(.055, 10, 8), AV.hair, sd * .098, -.06, -.01);
          side.scale.set(.55, 2.2, .8);
          const e = hadd(GEO.earring, MAT.gold, sd * .102, .015, .005); e.scale.set(.8, 1.5, .8);
        });
      } else {
        const hair = hadd(GEO.hairCap, AV.hair, 0, .165, -.022); hair.scale.set(.98, .88, .98);
        const beard = hadd(GEO.beard, AV.hair, 0, .012, .032); beard.scale.set(.92, .82, .78);
      }
      /* الذراعان: عضد + ساعد (مرفق) + يد */
      const limb = (px, py, parent) => { const piv = new THREE.Group(); piv.position.set(px, py, 0); (parent || body).add(piv); return piv; };
      const armL = limb(-.205, 1.42), armR = limb(.205, 1.42);
      const fore = {};
      [armL, armR].forEach((a, i) => {
        const up = new THREE.Mesh(cyl(.052, .045, .30, 12), top); up.position.y = -.15; a.add(up);
        const el = limb(0, -.30, a);
        const fo = new THREE.Mesh(cyl(.042, .036, .27, 12), top); fo.position.y = -.135; el.add(fo);
        const cuff = new THREE.Mesh(new THREE.TorusGeometry(.040, .012, 8, 14), AV.goldTrim);
        cuff.position.y = -.255; cuff.rotation.x = ROT; el.add(cuff);
        const h = new THREE.Mesh(GEO.hand, skin); h.position.y = -.315; h.scale.set(.85, 1.15, .9); el.add(h);
        el.rotation.x = -.18;
        a.rotation.z = i ? -.10 : .10;
        fore[i ? 'R' : 'L'] = el;
      });
      /* الرجلان: فخذ + ساق (ركبة) + حذاء/بوط */
      const legL = limb(-.092, .92), legR = limb(.092, .92);
      const shin = {};
      [legL, legR].forEach((l, i) => {
        const th = new THREE.Mesh(cyl(.068, .054, .42, 12), bottom); th.position.y = -.21; l.add(th);
        const kn = limb(0, -.42, l);
        const sh2 = new THREE.Mesh(cyl(.050, .040, .40, 12), woman ? AV.boot : bottom); sh2.position.y = -.20; kn.add(sh2);
        const shoe = new THREE.Mesh(GEO.shoe, woman ? AV.boot : AV.dark);
        shoe.scale.set(.88, .50, 1.9); shoe.position.set(0, -.465, .05); kn.add(shoe);
        shin[i ? 'R' : 'L'] = kn;
      });
      const sh = add(GEO.shadow, MAT.shadow, 0, .012, 0, g); sh.rotation.x = -ROT; sh.scale.set(.75, .95, 1);
      const tag = nameSprite(name); g.add(tag.sp);
      g.visible = false; scene.add(g);
      let meshes = 0; g.traverse(o => { if (o.isMesh || o.isSprite) meshes++; });
      return { g, body, headG, armL, armR, legL, legR, foreL: fore.L, foreR: fore.R, shinL: shin.L, shinR: shin.R,
               tag, meshes, ph: Math.random() * 6.28, cx: 0, cz: 0, cyaw: 0, placed: false, chatUntil: 0, emoteUntil: 0 };
    }

    /* ── الرسائل ── */
    function myState(t) {
      return { t: t || 'state', id: myId + ':' + (++seq), from: myId, name: myName(), avatar: avatarKind,
               x: +state.x.toFixed(2), z: +state.z.toFixed(2), yaw: +faceYaw.toFixed(3),
               room: state.room ? state.room.key : 'court', moving: Math.abs(vel.x) + Math.abs(vel.z) > .3,
               peerId: peer && peer.id ? peer.id : '' };
    }
    function broadcast(msg, exceptConn) {
      if (bc) { try { bc.postMessage(msg); } catch (e) {} }
      conns.forEach(c => { if (c !== exceptConn && c.open) { try { c.send(msg); } catch (e) {} } });
    }
    function send(t, extra) { const m = Object.assign(myState(t), extra || {}); seen.add(m.id); broadcast(m); return m; }
    function upsertPeer(m) {
      let p = peers.get(m.from);
      if (!p) {
        p = { name: m.name || tr('visitor'), avatar: m.avatar === 'woman' ? 'woman' : 'man',
              x: m.x, z: m.z, yaw: m.yaw || 0, room: m.room, moving: !!m.moving, last: performance.now(), obj: null };
        p.obj = buildAvatar(p.avatar, p.name);
        p.obj.cx = m.x; p.obj.cz = m.z; p.obj.cyaw = m.yaw || 0; p.obj.placed = true;
        peers.set(m.from, p);
        setStatus('connected'); logChat(p.name, '✦ ' + tr('friendJoined')); paintFriends();
      }
      if (m.name && m.name !== p.name) { p.name = m.name; p.obj.tag.draw(p.name, ''); }
      if (m.avatar && m.avatar !== p.avatar) {           // بدّل الشخصية: عاود بنيها
        scene.remove(p.obj.g); p.avatar = m.avatar; const keep = p.obj;
        p.obj = buildAvatar(p.avatar, p.name);
        p.obj.cx = keep.cx; p.obj.cz = keep.cz; p.obj.cyaw = keep.cyaw; p.obj.placed = true;
      }
      p.x = m.x; p.z = m.z; p.yaw = m.yaw || 0; p.room = m.room; p.moving = !!m.moving; p.last = performance.now();
      if (m.peerId) p.peerId = m.peerId;
      if (micOn && p.peerId) maybeCall(p.peerId);
      return p;
    }
    function dropPeer(id, silent) {
      const p = peers.get(id); if (!p) return;
      if (p.peerId && calls.has(p.peerId)) { try { calls.get(p.peerId).close(); } catch (e) {} calls.delete(p.peerId); }
      scene.remove(p.obj.g); peers.delete(id);
      if (!silent) logChat(p.name, '✦ ' + tr('friendLeft'));
      paintFriends();
    }
    function handle(m, fromConn) {
      if (!m || m.from === myId || !m.id || seen.has(m.id)) return;
      seen.add(m.id); if (seen.size > 600) seen.clear();
      if (role === 'host' && fromConn) broadcast(m, fromConn);   // relay للضيوف الآخرين
      if (m.t === 'bye') { dropPeer(m.from); return; }
      const p = upsertPeer(m);
      if (m.t === 'emote') { p.obj.emoteUntil = performance.now() + 2400; }
      if (m.t === 'chat' && m.text) {
        logChat(p.name, m.text);
        p.obj.tag.draw(p.name, m.text); p.obj.chatUntil = performance.now() + 4200;
      }
      if (m.t === 'hello') send('state');                        // عرّف براسك للوافد الجديد
    }

    /* ── الاتصال ── */
    const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    function newCode() {
      const buf = new Uint8Array(6);
      (window.crypto && crypto.getRandomValues) ? crypto.getRandomValues(buf) : buf.forEach((_, i) => buf[i] = Math.random() * 256);
      return [...buf].map(n => ALPHABET[n % ALPHABET.length]).join('');
    }
    function parseCode(v) {
      v = (v || '').trim(); if (!v) return '';
      try { const r = new URL(v).searchParams.get('room'); if (r) return r.toUpperCase(); } catch (e) {}
      const m = v.toUpperCase().match(/[A-Z0-9]{4,10}/); return m ? m[0] : '';
    }
    const inviteUrl = code => new URL('museum-3d.html?room=' + encodeURIComponent(code) + '&v=' + TOUR_V, location.href).href;
    function showInvite() {
      $('sharedInvite3d').hidden = !roomCode;
      if (roomCode) { $('sharedCode3d').textContent = roomCode; $('sharedLink3d').value = inviteUrl(roomCode); }
      paintFriends();
    }
    function wireConn(c) {
      conns.set(c.peer, c);
      c.on('data', m => handle(m, c));
      c.on('open', () => { setStatus('connected'); send('hello'); if (micOn) maybeCall(c.peer); });
      c.on('close', () => conns.delete(c.peer));
      c.on('error', () => conns.delete(c.peer));
    }
    function start(code, asHost) {
      leave(true);
      roomCode = code; role = asHost ? 'host' : 'guest'; joinedAt = performance.now();
      if (!viewChosen) setView('third', false);   // جولة مشتركة: تشوف راسك بحال الفيديو
      saveProfile(); showInvite(); setStatus(asHost ? 'waiting' : 'connecting');
      try { const q = new URLSearchParams(location.search); q.set('room', code); asHost ? q.set('host', '1') : q.delete('host'); history.replaceState(null, '', location.pathname + '?' + q); } catch (e) {}
      if ('BroadcastChannel' in window) {
        bc = new BroadcastChannel('mathafi-room-' + code);
        bc.onmessage = e => handle(e.data, null);
      }
      send('hello');
      if (typeof Peer === 'undefined') { if (!asHost) setTimeout(() => { if (!peers.size) setStatus('connFail'); }, 6000); return; }
      try {
        peer = asHost ? new Peer('mathafi-pro-' + code.toLowerCase()) : new Peer();
      } catch (e) { setStatus('connFail'); return; }
      peer.on('open', () => {
        if (asHost) { setStatus(peers.size ? 'connected' : 'waiting'); }
        else wireConn(peer.connect('mathafi-pro-' + code.toLowerCase(), { reliable: true }));
      });
      peer.on('connection', wireConn);
      peer.on('call', call => {   // مكالمة صوت واردة: جاوب بالميكرو إلا خدام، وإلا بصمت
        try { call.answer(micOn && micStream ? micStream : silentStream()); } catch (e) {}
        wireCall(call);
      });
      peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
      peer.on('error', err => {
        const type = err && err.type;
        if (type === 'peer-unavailable') { if (!peers.size) setStatus('notFound'); }
        else if (type === 'unavailable-id') setStatus('codeTaken');
        else if (type === 'network' || type === 'server-error' || type === 'socket-error') { if (!peers.size) setStatus('connFail'); }
      });
      if (!asHost) setTimeout(() => { if (roomCode === code && !peers.size && statusKey === 'connecting') setStatus('notFound'); }, 9000);
    }
    function leave(silent) {
      if (micOn) stopMic();           // الخصوصية: مغادرة الجولة كتسكّت الميكرو
      if (roomCode && !silent) send('bye');
      conns.forEach(c => { try { c.close(); } catch (e) {} }); conns.clear();
      if (peer) { try { peer.destroy(); } catch (e) {} peer = null; }
      if (bc) { try { bc.close(); } catch (e) {} bc = null; }
      [...peers.keys()].forEach(id => dropPeer(id, true));
      roomCode = ''; role = ''; showInvite();
      if (!silent) setStatus('left');
    }

    /* ── واجهة panel ── */
    $('sharedBtn').addEventListener('click', () => { panel.hidden = !panel.hidden; });
    $('sharedClose').addEventListener('click', () => { panel.hidden = true; });
    panel.querySelectorAll('[data-avatar]').forEach(b => b.addEventListener('click', () => {
      avatarKind = b.dataset.avatar; paintAvatars(); saveProfile(); refreshOwn(); if (roomCode) send('hello');
    }));
    nameEl.addEventListener('change', () => { saveProfile(); refreshOwn(); if (roomCode) send('hello'); });
    $('sharedCreate3d').addEventListener('click', () => start(newCode(), true));
    $('sharedLeave3d').addEventListener('click', () => leave(false));
    const joinFromInput = () => {
      const code = parseCode(joinEl.value);
      if (!code) { setStatus('needCode'); joinEl.focus(); return; }
      start(code, false);
    };
    $('sharedJoinBtn3d').addEventListener('click', joinFromInput);
    joinEl.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); joinFromInput(); } });
    $('sharedCopy3d').addEventListener('click', async () => {
      const link = $('sharedLink3d'); link.select();
      try { await navigator.clipboard.writeText(link.value); setStatus('copied'); }
      catch (e) { try { document.execCommand('copy'); setStatus('copied'); } catch (e2) {} }
    });
    $('sharedShare3d').addEventListener('click', async () => {
      const url = $('sharedLink3d').value;
      if (navigator.share) { try { await navigator.share({ title: tr('shareTitle'), text: tr('shareText'), url }); } catch (e) {} }
      else $('sharedCopy3d').click();
    });
    const micBtn = $('sharedMic3d'); if (micBtn) micBtn.addEventListener('click', () => toggleMic());
    const micLiveBtn = $('micLive'); if (micLiveBtn) micLiveBtn.addEventListener('click', () => { if (micOn) stopMic(); });
    const wb = $('sharedWave3d'); if (wb) wb.addEventListener('click', () => { refreshOwn(); if (own) own.emoteUntil = performance.now() + 2400; if (roomCode) send('emote'); });
    $('sharedChatForm').addEventListener('submit', e => {
      e.preventDefault();
      const inp = $('sharedChatInput'), text = inp.value.trim().slice(0, 140);
      if (!text) return; inp.value = '';
      logChat(myName(), text);
      if (roomCode) send('chat', { text }); else setStatus('needCode');
    });
    addEventListener('pagehide', () => { if (micOn) stopMic(); if (roomCode) send('bye'); });
    setInterval(() => { if (roomCode) send('state'); }, 2000);   // présence même si l'onglet passe en arrière-plan

    function applyLangShared() {
      $('sharedChatInput').placeholder = tr('chatPh'); paintMic();
      if (statusKey) setStatus(statusKey);
      paintFriends();
    }
    paintAvatars(); applyLangShared();

    /* شخصيتك فـ منظور ثالث: نفس اللي كيشوفوه صحابك (avatarKind + الاسم) */
    function refreshOwn() {
      if (viewMode !== 'third') { if (own) own.g.visible = false; return; }
      if (!own || ownKind !== avatarKind || ownName !== myName()) {
        if (own) scene.remove(own.g);
        own = buildAvatar(avatarKind, myName()); ownKind = avatarKind; ownName = myName();
      }
    }
    /* دورة مشي طبيعية: طول الخطوة متناسب مع سرعة الأرض (بلا انزلاق قدمين)،
       ذراعين عكس الرجلين، تمايل وركين ورأس، وانتقال ناعم وقوف<->مشي (blend). */
    function animateAvatar(o, dt, speed) {
      const target = (!reduce && speed > .18) ? Math.min(1, speed / 1.6) : 0;
      o.walkBlend = (o.walkBlend || 0) + (target - (o.walkBlend || 0)) * (1 - Math.exp(-7 * dt));
      const b = o.walkBlend;
      // phase: خطوة ~0.72m عند المشي العادي => phase rate = speed * pi / 0.72
      o.ph += dt * (b > .02 ? Math.max(.6, speed) * 4.35 * Math.max(b, .35) : 1.6);
      const amp = .50 * b, sw = Math.sin(o.ph) * amp;
      o.legL.rotation.x = sw; o.legR.rotation.x = -sw;
      o.shinL.rotation.x = .02 + b * Math.max(0, Math.sin(o.ph - .9)) * .75;
      o.shinR.rotation.x = .02 + b * Math.max(0, Math.sin(o.ph + Math.PI - .9)) * .75;
      o.armL.rotation.x = -sw * .72; o.armR.rotation.x = sw * .72;
      o.foreL.rotation.x = -.18 - b * Math.max(0, -Math.sin(o.ph)) * .30;
      o.foreR.rotation.x = -.18 - b * Math.max(0, Math.sin(o.ph)) * .30;
      o.armL.rotation.z = .10 + Math.sin(o.ph) * (.02 + .05 * b);
      o.armR.rotation.z = -.10 + Math.sin(o.ph + 1) * (.02 + .05 * b);
      o.body.position.y = b * Math.abs(Math.sin(o.ph)) * .035 + (1 - b) * Math.sin(o.ph) * .006;
      o.body.rotation.z = Math.sin(o.ph) * (.012 + .038 * b);
      o.body.rotation.y = Math.sin(o.ph) * .07 * b;          // دوران الوركين
      o.body.rotation.x = .04 * b;
      o.headG.rotation.z = Math.sin(o.ph) * (.02 + .03 * b);
      o.headG.rotation.y = -Math.sin(o.ph) * .05 * b;        // الرأس كيثبّت النظر
      o.headG.rotation.x = b * Math.abs(Math.sin(o.ph)) * .04;
      if (o.emoteUntil && performance.now() < o.emoteUntil) {
        o.armR.rotation.z = -2.55; o.armR.rotation.x = Math.sin(performance.now() / 130) * .45;
        o.foreR.rotation.x = -.3;
      }
    }
    function tickOwn(dt) {
      const speed = Math.hypot(vel.x, vel.z), walking = speed > .25 && !reduce;
      if (speed > .25) faceYaw = Math.atan2(-vel.x, -vel.z);   // واقف: كيبقى شايف فـ آخر اتجاه مشى ليه، التدوير كيدوّر الكاميرا بوحدها
      refreshOwn();
      if (!own) return;
      if (viewMode !== 'third' || state.inspect) { own.g.visible = false; return; }
      own.cyaw += wrapPi(faceYaw - own.cyaw) * Math.min(1, dt * 10);
      animateAvatar(own, dt, speed);
      own.g.position.set(state.x, 0, state.z);
      own.g.rotation.y = own.cyaw + Math.PI;
      own.g.visible = true;
    }

    /* ── تحديث كل frame: مزامنة 10Hz + interpolation + مشي ── */
    function tick(dt) {
      tickOwn(dt);
      if (!roomCode) return;
      sendAcc += dt; heartAcc += dt;
      const room = state.room ? state.room.key : 'court';
      const changed = Math.hypot(state.x - lastSent.x, state.z - lastSent.z) > .02 ||
                      Math.abs(wrapPi(faceYaw - lastSent.yaw)) > .02 || room !== lastSent.room;
      if ((changed && sendAcc >= .1) || heartAcc >= 2) {
        send('state'); lastSent = { x: state.x, z: state.z, yaw: faceYaw, room };
        sendAcc = 0; heartAcc = 0;
      }
      const now = performance.now(), cur = state.room ? state.room.key : 'court';
      peers.forEach((p, id) => {
        if (now - p.last > 15000) { dropPeer(id); return; }
        const o = p.obj, dx = p.x - o.cx, dz = p.z - o.cz, dist = Math.hypot(dx, dz);
        if (dist > 7) { o.cx = p.x; o.cz = p.z; }
        else { const k = 1 - Math.exp(-10 * dt); o.cx += dx * k; o.cz += dz * k; }
        o.cyaw += wrapPi(p.yaw - o.cyaw) * Math.min(1, dt * 10);
        const speed = dist > .02 ? Math.min(2.6, dist * 5) : 0;
        animateAvatar(o, dt, speed);
        o.g.position.set(o.cx, 0, o.cz);
        o.g.rotation.y = o.cyaw + Math.PI;      // الشخصية كتشوف فـ اتجاه نظر صاحبها
        o.g.visible = p.room === cur || Math.hypot(o.cx - cam.x, o.cz - cam.z) < 7;
        if (o.chatUntil && now > o.chatUntil) { o.chatUntil = 0; o.tag.draw(p.name, ''); }
      });
    }

    /* دخول برابط دعوة: ?room=CODE (+&host=1 للمضيف) */
    function init() {
      const q = new URLSearchParams(location.search), code = parseCode(q.get('room') || '');
      if (code) { panel.hidden = false; joinEl.value = code; start(code, q.get('host') === '1'); }
    }
    return {
      tick, init, applyLang: applyLangShared, refreshOwn,
      debug: () => ({ roomCode, role, myId, avatar: avatarKind, name: myName(), view: viewMode,
        own: own ? { visible: own.g.visible, kind: ownKind, meshes: own.meshes, x: +own.g.position.x.toFixed(2), z: +own.g.position.z.toFixed(2) } : null,
        peers: [...peers.entries()].map(([id, p]) => ({ id, name: p.name, avatar: p.avatar, x: p.x, z: p.z, room: p.room,
          cx: +p.obj.cx.toFixed(2), cz: +p.obj.cz.toFixed(2), visible: p.obj.g.visible, meshes: p.obj.meshes })),
        status: statusEl.textContent,
        voice: { micOn, calls: [...calls.keys()], remoteAudios: remoteAudios.size,
                 trackLive: !!(micStream && micStream.getAudioTracks().some(t => t.readyState === 'live' && t.enabled)) } }),
      create: () => start(newCode(), true),
      join: code => start(parseCode(code), false),
      leave: () => leave(false),
      chat: text => { logChat(myName(), text); if (roomCode) send('chat', { text }); },
      emote: () => { refreshOwn(); if (own) own.emoteUntil = performance.now() + 2400; if (roomCode) send('emote'); },
      toggleMic, voiceStream: () => micStream
    };
  })();
  function sharedApplyLang() { if (shared) shared.applyLang(); }


  /* ───────── 19. Boucle de rendu ───────── */
  const clock = new THREE.Clock(); let frameN = 0, bobPh = 0;
  /* أداء: جودة كتتكيف بوحدها — إلا نقصات FPS كنقصو pixel ratio ومن بعد الظلال */
  let fpsAcc = 0, fpsN = 0, goodWindows = 0;
  function adaptQuality(rawDt) {
    if (rawDt <= 0 || rawDt > 1) return;
    /* مهلة بعد دخول قاعة: الانتقال نفسو كيهبط FPS لحظة، وتبديل pixel ratio
       فـ نفس اللحظة (setSize) كيزيد التجميد. والظلال ما كتطفاش أبداً وقت
       التشغيل: إطفاؤها كيعاود تجميع كل المواد = تجميد كبير. */
    if (performance.now() - lastRoomEnter < 1800) { fpsAcc = 0; fpsN = 0; return; }
    fpsAcc += rawDt; fpsN++;
    if (fpsN < 90) return;
    const avg = fpsAcc / fpsN; fpsAcc = 0; fpsN = 0;
    if (avg > .026 && pixelRatio > 1) {           // ضغط مستمر (<~38fps): نقص بخطوة صغيرة
      goodWindows = 0;
      pixelRatio = Math.max(1, pixelRatio - .25);
      renderer.setPixelRatio(pixelRatio); renderer.setSize(innerWidth, innerHeight);
    } else if (avg < .014 && pixelRatio < maxRatio) {   // تعافى: رجّع الجودة تدريجياً
      if (++goodWindows >= 3) { goodWindows = 0; pixelRatio = Math.min(maxRatio, pixelRatio + .25);
        renderer.setPixelRatio(pixelRatio); renderer.setSize(innerWidth, innerHeight); }
    }
  }
  /* أداء: غير القاعة اللي راك فيها (واللي قريبة من بابها) كتترسم — الباقي مخفي */
  function cullRooms(curRoom) {
    /* القاعة الحالية + قاعة الكاميرا + القاعة اللي ورا باب قريب (باش ما تبانش
       القوسة كحلة ملي كتقرب للباب) — بلا ما نرسمو المتحف كامل. */
    const camRoom = roomAt(cam.x, cam.z, -.4);
    let doorRoom = null, bd = 5.2;
    const fx = -Math.sin(state.yaw), fz = -Math.cos(state.yaw);
    (curRoom ? curRoom.doors : []).forEach(d => { const dx = d.x - state.x, dz = d.z - state.z, dd = Math.hypot(dx, dz);
      if (dd < bd && (dd < 2.2 || (dx * fx + dz * fz) / (dd || 1) > .15)) { bd = dd; doorRoom = byKey[d.to]; } });
    rooms.forEach(r => { r.group.visible = r === curRoom || r === camRoom || r === doorRoom || r.inside(cam.x, cam.z, 0); });
  }
  function frame() {
    requestAnimationFrame(frame);
    if (document.hidden) { clock.getDelta(); return; }   // tab مخفي: بلا رسم بلا استهلاك
    const rawDt = clock.getDelta();
    adaptQuality(rawDt);
    const dt = Math.min(rawDt, .05), t = clock.elapsedTime; frameN++;
    stepInput(dt); updateRoom(); animateLights(dt); updateGuide(dt, t); updateDoors(dt, t); updateRoomLife(dt, t); if (shared) shared.tick(dt);

    const moving = Math.abs(vel.x) + Math.abs(vel.z) > .3; if (moving && !reduce) bobPh += dt * 8;
    let T; if (state.inspect) T = { x: state.view.pos.x, y: state.view.pos.y, z: state.view.pos.z, yaw: state.view.yaw, pitch: state.view.pitch, k: 3.6 };
    else if (viewMode === 'third') {
      /* الكاميرا ورا الشخصية وكتدور 360° حولها بتناظر كامل فـ الجهتين:
         كنمشيو من الشخصية نحو المسافة المطلوبة بخطوات وكنوقفو قبل أول
         حيط — بلا بحث مرشحين ثقيل (كان 66 مرشح × فحص مقطع كل بضع درجات،
         وهو سبب ثقل التدوير) وبلا إزاحة كتف غير متناظرة وبلا cache عالق. */
      const bx = Math.sin(state.yaw), bz = Math.cos(state.yaw);
      /* تعويض FOV: حجم الشخصية على الشاشة ثابت فـ portrait و landscape
         (المسافة كتكبر ملي FOV العمودي كيكبر) — رؤية واحدة واضحة. */
      const distEff = thirdDist * Math.tan(viewFov * Math.PI / 360) / Math.tan(34 * Math.PI / 180);
      let cdist = .7, cx = state.x + bx * .7, cz = state.z + bz * .7;
      /* الأفضلية: الكاميرا تدخل مع الشخصية لنفس القاعة (ما تبقاش فـ الفناء
         كتشوف من الباب)؛ إلا ما لقينا حتى نقطة فنفس القاعة، أي نقطة صالحة. */
      for (const sameRoom of [true, false]) {
        let found = false;
        for (let d = distEff; d >= .7; d -= .18) {
          const px = state.x + bx * d, pz = state.z + bz * d;
          if (!camClear(px, pz)) continue;
          if (sameRoom && state.room && state.room !== court && !state.room.inside(px, pz, .30)) continue;
          let segOk = true;
          for (let i = 2; i <= 6; i++) { const tt = i / 6; if (!camClear(state.x + bx * d * tt, state.z + bz * d * tt)) { segOk = false; break; } }
          if (segOk) { cdist = d; cx = px; cz = pz; found = true; break; }
        }
        if (found) break;
      }
      let h = Math.max(2.05, Math.min(3.05, EYE + .82 - state.pitch * 1.0 + (distEff - cdist) * .22));
      const pRoom = state.room;
      if (pRoom && pRoom !== court) h = Math.min(h, pRoom.h - .45);
      if (inPass(cx, cz)) h = Math.min(h, 2.42);   // تحت عتبة الباب، ماشي فوقها
      const dx = state.x - cx, dz = state.z - cz, dy = 1.30 - h;
      T = { x: cx, y: h, z: cz, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.max(.4, Math.hypot(dx, dz))), k: input.dragging || input.rotBtn ? 30 : 18 };
    }
    else T = { x: state.x, y: EYE + (moving && !reduce ? Math.sin(bobPh) * .03 : 0), z: state.z, yaw: state.yaw, pitch: state.pitch, k: 26 };
    const k = reduce ? 1 : 1 - Math.exp(-T.k * Math.min(rawDt, .1));
    cam.x += (T.x - cam.x) * k; cam.y += (T.y - cam.y) * k; cam.z += (T.z - cam.z) * k; cam.yaw += wrapPi(T.yaw - cam.yaw) * k; cam.pitch += (T.pitch - cam.pitch) * k;
    if (viewMode === 'third' && !state.inspect) {
      /* ضمان أخير كل frame: إلا مسار التنعيم قطع ركن حيط، كنرجّعو الكاميرا
         لآخر نقطة صالحة بين الشخصية وبلاصتها — عمرها ما تبقى وسط حيط. */
      let bad = !camClear(cam.x, cam.z);
      if (!bad) for (let i = 2; i <= 12; i++) { const t = i / 12; if (!camClear(state.x + (cam.x - state.x) * t, state.z + (cam.z - state.z) * t)) { bad = true; break; } }
      if (bad) {
        let f = 0;
        for (let t = .95; t >= .12; t -= .05) { const px = state.x + (cam.x - state.x) * t, pz = state.z + (cam.z - state.z) * t; if (camClear(px, pz)) { f = t; break; } }
        if (f > 0) { cam.x = state.x + (cam.x - state.x) * f; cam.z = state.z + (cam.z - state.z) * f; }
        else { cam.x = state.x; cam.z = state.z; }   // فوق الشخصية مباشرة: آخر ملاذ، عمرها ما تكون وسط حيط
        cam.y = Math.max(cam.y, 2.6);
        const ddx = state.x - cam.x, ddz = state.z - cam.z;
        cam.yaw = Math.atan2(-ddx, -ddz); cam.pitch = Math.atan2(1.30 - cam.y, Math.max(.4, Math.hypot(ddx, ddz)));
      }
    }
    camera.position.set(cam.x, cam.y, cam.z); camera.rotation.set(cam.pitch, cam.yaw, 0);
    if (frameN % 4 === 0) updateMarks();
    const curRoom = state.inspect ? state.inspect.room : state.room;
    if (frameN % 8 === 0 || frameN < 3) cullRooms(curRoom);
    panoWalls.forEach(o => { o.visible = o.userData.room === curRoom; });
    photoPieces.forEach(p => {
      const on = p.room === curRoom;
      p.m.visible = on; p.sh.visible = on; if (p.gl) p.gl.visible = on;
      if (on && p.billboard) p.m.rotation.y = Math.atan2(cam.x - p.m.position.x, cam.z - p.m.position.z);
    });

    active.forEach(r => { if (!r.group.visible) return; r.arts.forEach(art => {                 // دوران / تأمل القطع
      art.mark.rotation.y = t * .6; art.mark.visible = art !== state.inspect;
      art.mark.scale.setScalar(reduce ? 1 : 1 + Math.sin(t * 2.2 + (art.markPhase || 0)) * .13);
      if (art.glb) art.glb.rotation.y = art === state.inspect ? art.spin + t * (reduce ? 0 : .5) : 0;
      const on = art === state.inspect, o = art.mdl.obj;
      if (art.a.type === 'teapot') o.rotation.y += (on ? .8 : art.isCase ? .18 : 0) * dt * (reduce ? 0 : 1) + (on ? 0 : 0);
      else o.rotation.y += ((on ? art.spin + (reduce ? 0 : Math.sin(t * .9) * .5) : (art.isCase && !reduce ? Math.sin(t * .4) * .12 : 0)) - o.rotation.y) * Math.min(1, dt * 6);
      if (on && art.a.type === 'teapot') o.rotation.y += art.spin * 0 ;
    }); });
    if (court && court.group.visible) {
      court.water.material.emissiveIntensity = .38 + Math.sin(t * 1.6) * .12; court.water.rotation.y = Math.sin(t * .3) * .05;
      if (court.ripples && !reduce) court.ripples.forEach(rp => { const k = (t * .22 + rp.userData.ph) % 1; rp.scale.setScalar(.55 + k * 1.15); rp.material.opacity = .38 * (1 - k); });
      const p = court.dust.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) + dt * .08; if (y > 9) y = .5; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t + i) * dt * .02); } p.needsUpdate = true;
    }
    M.listener = { x: cam.x, z: cam.z, room: state.room && state.room.key, inspect: !!state.inspect };   // موسيقى: القاعة الحالية + هل كيتأمل قطعة
    renderer.render(scene, camera);
    if (frameN % 15 === 0) drawMinimap();
  }

  /* Portrait + landscape بجوج خدامين: لا orientation lock لا force-landscape.
     FOV كيتوسع فـ portrait باش الشخصية والقاعة يبانو ماشي مقصوصين،
     والتدوير ديال الهاتف كيعاود القياس بلا reload (iOS كيبدل innerHeight
     على مراحل، فكنعاودو fit بعد شوية). */
  function fitCamera() {
    const w = innerWidth, h = innerHeight; if (!w || !h) return;
    camera.aspect = w / h;
    camera.fov = viewFov = camera.aspect < .7 ? 72 : camera.aspect < 1 ? 68 : 65;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(pixelRatio); renderer.setSize(w, h);
    buildMinimap();
  }
  fitCamera();
  addEventListener('resize', fitCamera);
  addEventListener('orientationchange', () => { fitCamera(); setTimeout(fitCamera, 120); setTimeout(fitCamera, 450); });
  if (window.visualViewport) visualViewport.addEventListener('resize', fitCamera);
  function disposeAll() {                                           // تنظيف الذاكرة
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { ['map', 'bumpMap', 'emissiveMap'].forEach(k => m[k] && m[k].dispose()); m.dispose(); }); });
    Object.keys(texCache).forEach(k => texCache[k].tex && texCache[k].tex.dispose()); renderer.dispose();
  }
  addEventListener('pagehide', disposeAll);
  if (/[?&]debug/.test(location.search)) window.__panoRot = r => { panoRot = r; buildPhotoWalls(); }; window.__panoFrame = (u, v0, v1) => { panoU = u; panoV0 = v0; panoV1 = v1; buildPhotoWalls(); };

  /* ───────── 20. Démarrage + deep-link ?piece=ID ───────── */
  function boot() {
    buildEnv(); court = buildCourtyard(); ROOMS.forEach(buildRoom); buildPhotoWalls();
    rooms.forEach(r => { r.nbrs = r.doors.map(d => byKey[d.to]).filter(Boolean); }); rooms.forEach(r => { r.arrival = arrivalFor(r); });
    passes.forEach(p => {
      const half = DW / 2 - .15;
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i], cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2, dx = cx - p.x, dz = cz - p.z;
        if (Math.abs(dx * p.n.z - dz * p.n.x) < half && Math.abs(dx * p.n.x + dz * p.n.z) < 1.7) obstacles.splice(i, 1);
      }
    });
    initLights(); scene.updateMatrixWorld(true); buildMinimap(); setupControls(); applyLang(); if (shared) shared.init();
    buildMarks();
    const pid = new URLSearchParams(location.search).get('piece'), target = pid && arts.find(a => a.a.id === pid);
    onEnterRoom(target ? target.room : court, true);
    if (target) {                                                   // نبداو قدام القطعة والـ HUD مفتوح
      const v = viewFor(target); let sx = v.pos.x, sz = v.pos.z; if (!walkable(sx, sz)) { sx = target.room.arrival.x; sz = target.room.arrival.z; }
      state.x = sx; state.z = sz; state.yaw = v.yaw; state.pitch = 0; cam.x = sx; cam.z = sz; cam.yaw = v.yaw; onEnterRoom(target.room, true); openInspect(target, true);
    } else { state.x = court.start.x; state.z = court.start.z; state.yaw = court.start.yaw; cam.x = state.x; cam.z = state.z; }
    if (/[?&]debug/.test(location.search)) window.__m3d = { rooms, arts, state, input, passes, obstacles, byKey, court, walkable, goToRoom, selectArt, openInspect, closeInspect, activate, wallSlots, photoPieces, renderer, camera, fitCamera, pixelRatio: () => pixelRatio, shared, cam, getView: () => viewMode, setView, recenterCam, camClear, roomAt, TOUR_V, guide, guideState, tryMove, unstuck, inPass, stepInput, updateRoom };   // لأدوات الاختبار فقط
    frame(); if (!requested) setTimeout(finishLoading, 700); setTimeout(finishLoading, 7000);
  }
  const fontsReady = document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('bold 90px Amiri'), document.fonts.load('bold 60px Cairo')]), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
  fontsReady.then(boot, boot);
})();
