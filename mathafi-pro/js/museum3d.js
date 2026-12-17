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
  const weak = touch || (navigator.hardwareConcurrency || 4) <= 4;

  let lang = store.get('lang', 'ar') === 'fr' ? 'fr' : 'ar';
  const I18N = {
    ar: { back: '→ رجوع', loading: 'جاري تحضير القاعات…', court: 'الفناء', my: 'متحفي', pieces: 'قطعة', story: 'اكتشف القصة', close: 'رجوع', favAdd: '♡ أضف للمفضلة', favRm: '♥ فـ المفضلة',
          era: 'الفترة', origin: 'الأصل', region: 'الجهة', hintDesk: 'WASD للمشي · اسحب للنظر · انقر على قطعة أو باب', hintTouch: 'عصا اليسار للمشي · اسحب للنظر · المس قطعة أو باب',
          lock: '🖱 قفل الفأرة', unlock: '🖱 تحرير', empty: 'متحفك خاوي. زيد قطعك من الموقع.', add: '＋ أضف قطعة', map: 'خريطة المتحف', fallback: 'جهازك ما كيدعمش 3D. هادي صورة ديال المتحف.', kicker: 'قطعة من المتحف', enter: 'ادخل المتحف' },
    fr: { back: '← Retour', loading: 'Préparation des salles…', court: 'Cour', my: 'Mon musée', pieces: 'pièces', story: 'Voir l’histoire', close: 'Retour', favAdd: '♡ Ajouter aux favoris', favRm: '♥ Dans mes favoris',
          era: 'Époque', origin: 'Origine', region: 'Région', hintDesk: 'WASD pour marcher · glisser pour regarder · cliquer sur une pièce ou une porte', hintTouch: 'Joystick à gauche · glisser pour regarder · toucher une pièce ou une porte',
          lock: '🖱 Verrouiller', unlock: '🖱 Libérer', empty: 'Votre musée est vide. Ajoutez des pièces depuis le site.', add: '＋ Ajouter une pièce', map: 'Plan du musée', fallback: 'Votre appareil ne supporte pas la 3D. Voici une image du musée.', kicker: 'Pièce du musée', enter: 'Entrer dans le musée' }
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
    doors: [{ x: -6, z: -9, to: 'jewelry' }, { x: 6, z: -9, to: 'clothes' }, { x: -9, z: 0, to: 'photos' }, { x: 9, z: 0, to: 'manuscripts' }, { x: -6, z: 9, to: 'crafts' }, { x: 6, z: 9, to: 'historic' }] };
  const ROOMS = [
    { key: 'jewelry',     sec: 0, shape: 'rect', x0: -17, x1: -1, z0: -23, z1: -9, h: 5.6, pal: 'ruby',    doors: [{ x: -6, z: -9, to: 'court' }, { x: -13, z: -9, to: 'photos' }] },
    { key: 'clothes',     sec: 1, shape: 'rect', x0: 1,   x1: 11, z0: -21, z1: -9, h: 5.4, pal: 'ochre',   doors: [{ x: 6, z: -9, to: 'court' }, { x: 11, z: -15, to: 'my' }] },
    { key: 'manuscripts', sec: 2, shape: 'oct',  cx: 16, cz: 0, ap: 7,                 h: 6.0, pal: 'emerald', doors: [{ x: 9, z: 0, to: 'court' }, { x: 16, z: -7, to: 'my' }] },
    { key: 'crafts',      sec: 3, shape: 'rect', x0: -15, x1: -1, z0: 9,  z1: 21, h: 5.4, pal: 'copper',  doors: [{ x: -6, z: 9, to: 'court' }, { x: -12, z: 9, to: 'photos' }] },
    { key: 'historic',    sec: 4, shape: 'rect', x0: 1,   x1: 13, z0: 9,  z1: 23, h: 5.8, pal: 'sand',    doors: [{ x: 6, z: 9, to: 'court' }] },
    { key: 'photos',      sec: 5, shape: 'rect', x0: -21, x1: -9, z0: -9, z1: 9,  h: 5.4, pal: 'sepia',   hang: true, doors: [{ x: -9, z: 0, to: 'court' }, { x: -13, z: -9, to: 'jewelry' }, { x: -12, z: 9, to: 'crafts' }] },
    { key: 'my',          sec: null, shape: 'rect', x0: 11, x1: 25, z0: -21, z1: -7, h: 5.4, pal: 'indigo', doors: [{ x: 11, z: -15, to: 'clothes' }, { x: 16, z: -7, to: 'manuscripts' }] }
  ];

  /* ───────── 3. Textures procédurales (zellige / cèdre / sol / tapis) ───────── */
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const srgb = t => { t.encoding = THREE.sRGBEncoding; return t; };
  const wrapT = (t, s) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = weak ? 2 : 4; if (s !== false) srgb(t); return t; };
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
    const [c, x] = cv(64, 256), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#5f9bd6'); g.addColorStop(.6, '#a9cdec'); g.addColorStop(1, '#eef4f8');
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
    gold: new S({ color: 0xb08a3a, metalness: .85, roughness: .42 }),          // ذهب معتّق
    silver: new S({ color: 0xd2d2d8, metalness: 1, roughness: .22 }),
    brass: new S({ color: 0x9c7a35, metalness: .85, roughness: .45 }),
    copper: new S({ color: 0xb8643a, metalness: .95, roughness: .32 }),
    wood: new S({ map: woodTex('#b58a58'), roughness: .55 }),
    white: new S({ color: 0xf3ead8, roughness: .9 }),
    glass: new S({ color: 0xcfe6ff, transparent: true, opacity: .1, roughness: .02, metalness: 0, depthWrite: false }),
    stone: new S({ color: 0xe9e3d6, roughness: .85 }),
    cushion: new S({ color: 0x3a3733, roughness: .95 }),
    hit: new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }),
    shadow: new THREE.MeshBasicMaterial({ map: radialTex(), transparent: true, opacity: .6, depthWrite: false }),
    lantern: new THREE.MeshBasicMaterial({ color: 0xffd28a })
  };
  const LED = new THREE.MeshBasicMaterial({ color: 0xffe6bf });
  /* صور حقيقية: كنحملوها مرة وحدة (cache) وكنطبقوها على المواد؛ حتى تتحمل كيبقى الـ procedural */
  const TEXL = new THREE.TextureLoader(), FT = {};
  function useTex(mat, url, rx, ry, mirror) {
    let e = FT[url];
    if (!e) {
      e = FT[url] = { tex: null, cbs: [] };
      TEXL.load(url, t => {
        srgb(t); t.wrapS = t.wrapT = mirror ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping; t.anisotropy = weak ? 2 : 8;
        if (rx) t.repeat.set(rx, ry); e.tex = t; e.cbs.forEach(f => f(t));
      }, undefined, () => console.warn('texture missing', url));
    }
    const set = t => { mat.map = t; mat.color.set(0xffffff); mat.needsUpdate = true; };
    e.tex ? set(e.tex) : e.cbs.push(set);
  }
  const roomMats = {};
  function matsFor(key) {
    if (roomMats[key]) return roomMats[key];
    const p = PAL[key];
    const floor = new S({ map: floorTex(p.floor), roughness: .25, envMapIntensity: 1.1, side: THREE.DoubleSide });
    const zwall = new S({ map: zelligeTex(p.zel), roughness: .35 });
    useTex(floor, 'assets/tex/floor-marble.jpg', .4, .4, false);          // رخام بيج فاتح (4×4 فصوص = 2.5م)
    useTex(zwall, 'assets/tex/wall-zellige.jpg', null, null, true);       // زليج أزرق وبيج (mirrored باش ما يبانوش الخطوط)
    return (roomMats[key] = {
      zwall, floorM: floor,
      plaster: new S({ color: p.wall, roughness: .92, bumpMap: NOISE, bumpScale: .5 }),
      dado: new S({ map: zelligeTex(p.zel), roughness: .32 }),
      frieze: new S({ color: p.wall, roughness: .92 }),
      floor,
      ceil: new S({ color: 0xf3ead8, roughness: .95, side: THREE.DoubleSide }),
      rug: new S({ map: rugTex(p.zel[0] === '#15305c' ? '#6e1b1b' : p.zel[2], '#c9a24a'), roughness: 1 })
    });
  }

  /* ───────── 5. Renderer / Scène / Environnement ───────── */
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe9dcc4);
  scene.fog = new THREE.Fog(0xe4d6bd, 26, 90);
  const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, .1, 90);
  camera.rotation.order = 'YXZ';
  const renderer = new THREE.WebGLRenderer({ antialias: !weak, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, weak ? 1.25 : 2));      // mobile: pixel ratio réduit, pas d'ombres temps réel
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = !weak; renderer.shadowMap.type = THREE.PCFSoftShadowMap;   // ظلال حقيقية فـ الفناء (desktop فقط)
  $('stage').appendChild(renderer.domElement);
  scene.add(camera);
  scene.add(new THREE.AmbientLight(0xffe9cc, .5));
  scene.add(new THREE.HemisphereLight(0xffeed8, 0xb59c7a, .55));

  /* Environment map (reflets réalistes sur l'argent / le cuivre / le verre) */
  function buildEnv() {
    const env = new THREE.Scene();
    env.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ color: 0xb8a88c, side: THREE.BackSide })));
    [[0, 16, 0, 0xfff0d0, 6], [-12, 6, 8, 0xffb870, 3], [12, 6, -8, 0xffc88a, 3], [0, 5, -14, 0xffd9a8, 2.5], [0, 5, 14, 0xffd9a8, 2.5]].forEach(p => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(7, 1.2, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(p[3]).multiplyScalar(p[4]) }));
      m.position.set(p[0], p[1], p[2]); env.add(m);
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
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat); m.rotation.x = ceil ? ROT : -ROT; m.position.y = y; room.group.add(m); return m;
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
    const room = makeRoom(COURT); buildShell(room, true); const g = room.group;
    const sky = mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ map: skyTex(), fog: false, toneMapped: false }), 0, 15, 0, g); sky.rotation.x = ROT;
    const shaft = mesh(new THREE.CylinderGeometry(5, 8.5, 14, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: .07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), 0, 7.2, 0, g);
    const sun = new THREE.DirectionalLight(0xdfe9ff, .85); sun.position.set(2, 14, 3); scene.add(sun);
    /* fontaine / bassin zellige octogonal */
    const basin = mesh(new THREE.CylinderGeometry(2.9, 3.1, .62, 8), room.mats.dado, 0, .31, 0, g);
    mesh(new THREE.CylinderGeometry(2.6, 2.6, .05, 8), MAT.stone, 0, .64, 0, g);
    room.water = mesh(new THREE.CylinderGeometry(2.4, 2.4, .04, 8), new S({ color: 0x2a8fb0, roughness: .04, metalness: .3, transparent: true, opacity: .88, emissive: 0x0a3a4a, emissiveIntensity: .6 }), 0, .6, 0, g);
    mesh(new THREE.LatheGeometry([new THREE.Vector2(.0, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(.35, .5), new THREE.Vector2(.18, 1.2), new THREE.Vector2(.45, 1.5), new THREE.Vector2(.1, 1.7), new THREE.Vector2(0, 1.8)], 24), MAT.stone, 0, .6, 0, g);
    mesh(new THREE.SphereGeometry(.1, 12, 8), new S({ color: 0x9fd8ee, emissive: 0x2a8fb0, emissiveIntensity: .8 }), 0, 2.45, 0, g);
    addObstacle(room, -3.1, 3.1, -3.1, 3.1);
    /* bancs + orangers en pot */
    [[0, -8.3, 0], [0, 8.3, Math.PI], [-8.3, -5, ROT], [-8.3, 5, ROT], [8.3, -5, -ROT], [8.3, 5, -ROT]].forEach(b => bench(room, b[0], b[1], b[2]));
    [[-7, -7], [7, -7], [-7, 7], [7, 7]].forEach(p => {
      mesh(new THREE.CylinderGeometry(.5, .38, .6, 10), MAT.copper, p[0], .3, p[1], g);
      mesh(new THREE.CylinderGeometry(.07, .09, 1.1, 6), MAT.wood, p[0], 1.1, p[1], g);
      const f = mesh(new THREE.IcosahedronGeometry(.95, 1), new S({ color: 0x2f6b2e, roughness: .9, flatShading: true }), p[0], 2.1, p[1], g);
      for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(.09, 8, 6), new S({ color: 0xe8802a, roughness: .6 }), p[0] + (rnd() - .5) * 1.4, 1.9 + rnd() * .6, p[1] + (rnd() - .5) * 1.4, g);
      addObstacle(room, p[0] - .6, p[0] + .6, p[1] - .6, p[1] + .6);
    });
    [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6]].forEach(p => {   // أعمدة قناديل حول النافورة
      mesh(new THREE.CylinderGeometry(.04, .06, 2.2, 6), MAT.brass, p[0], 1.1, p[1], g); addLantern(room, p[0], p[1], 2.45); room.group.children[room.group.children.length - 1].children[0].visible = false;
    });
    /* غبار ضوئي فـ الشعاع */
    const N = 90, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pos[i * 3] = (rnd() - .5) * 8; pos[i * 3 + 1] = rnd() * 8 + .5; pos[i * 3 + 2] = (rnd() - .5) * 8; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    room.dust = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffe2a8, size: .06, transparent: true, opacity: .55, depthWrite: false })); g.add(room.dust);
    /* مدخل المتحف: قوس + باب خشبي + طابي أحمر (tapis rouge) حتى النافورة */
    const carpetM = new S({ color: 0x8f1020, roughness: .92 }), trimM = new S({ color: 0xd4af37, metalness: .7, roughness: .4 });
    const cp = (w, d, x, z, y, m) => { const c = mesh(new THREE.PlaneGeometry(w, d), m, x, y, z, g); c.rotation.x = -ROT; return c; };
    cp(2.4, 5.6, 0, 6.1, .02, trimM); cp(2.1, 5.3, 0, 6.1, .025, carpetM); cp(1.5, 4.7, 0, 6.1, .03, trimM); cp(1.4, 4.6, 0, 6.1, .035, carpetM);
    [-1.5, 1.5].forEach(x => mesh(new THREE.BoxGeometry(.5, 3.6, .5), MAT.stone, x, 1.8, 8.75, g));
    mesh(new THREE.BoxGeometry(3.5, .5, .5), MAT.stone, 0, 3.85, 8.75, g);
    const arch = mesh(new THREE.TorusGeometry(1.25, .1, 8, 28, Math.PI), MAT.brass, 0, 3.6, 8.82, g);
    [-.62, .62].forEach(x => mesh(new THREE.BoxGeometry(1.18, 3.3, .12), MAT.wood, x, 1.65, 8.92, g));
    for (let i = 0; i < 8; i++) [-.62, .62].forEach(x => mesh(new THREE.SphereGeometry(.05, 6, 4), MAT.brass, x + (i % 2 ? .25 : -.25), .5 + i * .38, 8.84, g));
    if (!weak) {                                                          // الشمس كتعطي ظلال حقيقية: نافورة، أشجار، بنكات، قوس المدخل
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -12; sc.right = sc.top = 12; sc.near = 1; sc.far = 40;
      sun.shadow.bias = -.0008; sun.shadow.normalBias = .03;
      g.traverse(o => { if (!o.isMesh) return; o.receiveShadow = true; const t = o.geometry.type; if (t !== 'PlaneGeometry' && t !== 'ShapeGeometry' && !o.material.transparent) o.castShadow = true; });
    }
    room.state = 'loaded'; room.start = { x: 0, z: 6.6, yaw: 0 };
    return room;
  }
  function bench(room, x, z, rot) {                  // bench (خشب + وسادة)
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; room.group.add(g);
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
    return pictureModel(g);
  }
  function teapotModel(g) {
    mesh(cached('tp1', () => new THREE.LatheGeometry([P2(0, 0), P2(.3, .01), P2(.43, .1), P2(.47, .28), P2(.4, .48), P2(.27, .6), P2(.24, .68), P2(.28, .7), P2(.22, .76), P2(.12, .88), P2(.05, .96), P2(0, .98)], 48)), MAT.silver, 0, 0, 0, g);
    mesh(cached('tp2', () => new THREE.TorusGeometry(.455, .018, 8, 48)), MAT.gold, 0, .3, 0, g).rotation.x = ROT;
    mesh(cached('tp3', () => new THREE.SphereGeometry(.05, 16, 12)), MAT.silver, 0, 1.02, 0, g);
    mesh(cached('tp4', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(.38, .2, 0), V3(.62, .38, 0), V3(.74, .6, 0), V3(.86, .8, 0)]), 24, .05, 10)), MAT.silver, 0, 0, 0, g);
    mesh(cached('tp5', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-.38, .55, 0), V3(-.64, .62, 0), V3(-.7, .34, 0), V3(-.42, .14, 0)]), 24, .035, 8)), MAT.silver, 0, 0, 0, g);
    return { obj: g, w: 1.7, h: 1.08, d: .95, setTexture() {}, clear() {} };
  }
  function discModel(g, a) {
    const tray = a.type === 'tray', mat = new S({ color: 0x6b4a2a, roughness: tray ? .3 : .45, metalness: tray ? .7 : .05 });
    mesh(cached('dc1', () => new THREE.CircleGeometry(.55, 64)), mat, 0, .64, .03, g);
    mesh(cached('dc2', () => new THREE.TorusGeometry(.55, .035, 8, 64)), tray ? MAT.gold : new S({ color: 0x1c3a8a, roughness: .35 }), 0, .64, .03, g);
    mesh(cached('dc3', () => new THREE.CylinderGeometry(.55, .5, .05, 64)), MAT.gold, 0, .64, 0, g).rotation.x = ROT;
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
    if (opt.hung && mdl.stand) mdl.stand.visible = false;
    if (!opt.hung) { const sh = mesh(unitPlane, MAT.shadow, 0, .006, 0, g); sh.rotation.x = -ROT; sh.scale.set(Math.max(mdl.w, .8) * s * 1.35, Math.max(mdl.w, .8) * s * .85, 1); }
    const hit = mesh(unitBox, MAT.hit, 0, 0, 0, g);
    const fit = () => { hit.scale.set((mdl.w + .2) * s, (mdl.h + .1) * s, Math.max(mdl.d, .4) * s); hit.position.set(0, mdl.h * s / 2, 0); }; fit(); mdl.onFit = fit;
    const art = { a, room, g, mdl, hit, s, hero: !!opt.hero, hung: !!opt.hung, tex: null, url: a.img };
    hit.userData.pick = { type: 'art', art }; room.arts.push(art); arts.push(art); pickables.push(hit);
    art.mark = mesh(cached('mark', () => new THREE.OctahedronGeometry(.07)), new THREE.MeshBasicMaterial({ color: 0xc9a24d }), 0, mdl.h * s + .22, 0, g);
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
    const p = mesh(unitPlane, new THREE.MeshBasicMaterial({ map: lab.tex }), x, y, z, parent); p.scale.set(w, w / 4, 1); p.rotation.set(rotX || 0, rotY || 0, 0); return p;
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

  const ROPE = new S({ color: 0x9a1220, roughness: .95 });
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
    mesh(unitBox, MAT.wood, 0, .48, 0, g).scale.set(1.35, .96, 1.35); mesh(unitBox, MAT.gold, 0, .98, 0, g).scale.set(1.45, .05, 1.45);
    mesh(unitBox, MAT.glass, 0, 1.78, 0, g).scale.set(1.3, 1.6, 1.3);
    const ed = new THREE.LineSegments(cached('ce', () => new THREE.EdgesGeometry(new THREE.BoxGeometry(1.3, 1.6, 1.3))), new THREE.LineBasicMaterial({ color: 0xd4af37 })); ed.position.y = 1.78; g.add(ed);
    mesh(unitBox, new THREE.MeshBasicMaterial({ color: 0xfff2cf }), 0, 2.56, 0, g).scale.set(1, .04, 1);
    const art = placeArtifact(room, a, g, V3(0, .98, 0), 0, a.type === 'picture' ? 1.05 : 1, { hero: true }); art.isCase = true;
    plaque(a, g, 0, .6, .69, 0, 0, .75);
    stanchions(room, x, z, 1.45);
    addObstacle(room, x - 1.5, x + 1.5, z - 1.5, z + 1.5);                 // الحاجز كيمنع التقرب
    (room.cases = room.cases || []).push({ pos: V3(x, 3.4, z), target: V3(x, 1.6, z) });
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
    const b = mesh(unitPlane, new THREE.MeshBasicMaterial({ map: lab.tex }), c.x, 1.7, c.z, room.group); b.scale.set(3, .75, 1);
    mesh(unitBox, MAT.wood, c.x, .85, c.z - .05, room.group).scale.set(.12, 1.7, .1); b.rotation.y = 0;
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
    loader.load((window.MATHAFI_IMG && window.MATHAFI_IMG[url]) || url, t => { srgb(t); t.anisotropy = weak ? 2 : 4; e.tex = t; e.cbs.forEach(f => f(t)); e.cbs = []; }, undefined, () => { e.cbs = []; });
  }
  function loadRoom(room) {
    room.arts.forEach(loadGlb);
    if (room.state !== 'cold') return; room.state = 'loaded';
    room.arts.forEach(art => {
      if (art.a.type === 'teapot' || art.tex) return;
      getTex(art.url, t => { if (room.state !== 'loaded') { releaseTex(art.url); return; } art.tex = t; art.mdl.setTexture(t); });
    });
  }
  function releaseTex(url) { const e = texCache[url]; if (e && --e.refs <= 0) { if (e.tex) e.tex.dispose(); delete texCache[url]; } }
  function unloadRoom(room) {
    if (room.state !== 'loaded') return; room.state = 'cold'; room.arts.forEach(dropGlb);
    room.arts.forEach(art => { if (!art.tex) return; art.mdl.clear(); art.tex = null; releaseTex(art.url); });
  }

  /* ───────── 13. Navigation: collision, graphe de portes, auto-walk ───────── */
  const state = { x: 0, z: 6.6, yaw: 0, pitch: 0, room: null, path: null, onArrive: null, inspect: null, ret: null, view: null };
  const vel = { x: 0, z: 0 };
  let court, active = new Set();

  function blocked(x, z) { for (let i = 0; i < obstacles.length; i++) { const o = obstacles[i]; if (x > o.x0 - RAD && x < o.x1 + RAD && z > o.z0 - RAD && z < o.z1 + RAD) return true; } return false; }
  function walkable(x, z) {
    if (blocked(x, z)) return false;
    for (let i = 0; i < rooms.length; i++) if (rooms[i].inside(x, z, RAD)) return true;
    for (let i = 0; i < passes.length; i++) { const p = passes[i], dx = x - p.x, dz = z - p.z; if (Math.abs(dx * p.n.z - dz * p.n.x) < DW / 2 - .45 && Math.abs(dx * p.n.x + dz * p.n.z) < .7) return true; }
    return false;
  }
  function tryMove(dx, dz) {
    const nx = state.x + dx, nz = state.z + dz;
    if (walkable(nx, nz)) { state.x = nx; state.z = nz; } else if (walkable(nx, state.z)) state.x = nx; else if (walkable(state.x, nz)) state.z = nz;   // glissement
  }
  function arrivalFor(room) {
    if (room === court) return { x: 0, z: 6.6 };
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
    for (let i = 0; i < 2; i++) { const s = new THREE.SpotLight(0xffe6b8, 0, 10, .55, .6, 1.4); scene.add(s, s.target); spots.push(s); }
  }
  function assignLights() {
    const cand = [], cs = [], px = state.x, pz = state.z;
    active.forEach(r => { r.lanterns.forEach(l => cand.push({ p: l.pos, c: r.pal.light, d: (l.pos.x - px) * (l.pos.x - px) + (l.pos.z - pz) * (l.pos.z - pz) })); (r.cases || []).forEach(c => cs.push({ c, d: (c.pos.x - px) * (c.pos.x - px) + (c.pos.z - pz) * (c.pos.z - pz) })); });
    cand.sort((a, b) => a.d - b.d); cs.sort((a, b) => a.d - b.d);
    pool.forEach((l, i) => { l.userData.t = cand[i] ? cand[i].p : null; l.userData.c = cand[i] ? cand[i].c : 0xffc77a; });
    spots.forEach((s, i) => { s.userData.t = cs[i] ? cs[i].c : null; });
  }
  function animateLights(dt) {
    const k = 1 - Math.exp(-6 * dt);
    pool.forEach(l => { const t = l.userData.t; if (t) { l.position.lerp(t, k); l.color.setHex(l.userData.c); l.intensity += (1.35 - l.intensity) * k; } else l.intensity *= .92; });
    spots.forEach(s => { const t = s.userData.t; if (t) { s.position.lerp(t.pos, k); s.target.position.lerp(t.target, k); s.intensity += (2.6 - s.intensity) * k; } else s.intensity *= .92; });
  }
  let titleTimer = 0;
  function onEnterRoom(r, initial) {
    $('roomSel').value = r.key;
    state.room = r; active = new Set([r].concat(r.nbrs)); const now = performance.now();
    rooms.forEach(x => { const on = active.has(x); x.group.visible = on || x === court; if (on) x.lastActive = now; });
    loadRoom(r); r.nbrs.forEach((n, i) => (initial ? loadRoom(n) : setTimeout(() => active.has(n) && loadRoom(n), 350 * (i + 1))));
    assignLights(); showRoomTitle(r);
  }
  function showRoomTitle(r) {
    const el = $('roomTitle'); $('rtName').textContent = nameOf(r.key); $('rtSub').textContent = r === court ? '' : (r.items.length + ' ' + tr('pieces'));
    el.classList.add('show'); clearTimeout(titleTimer); titleTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }
  function updateRoom() {
    for (let i = 0; i < rooms.length; i++) if (rooms[i].inside(state.x, state.z, 0)) { if (rooms[i] !== state.room) onEnterRoom(rooms[i]); break; }
    if (frameN % 15 === 0) assignLights();
    if (frameN % 120 === 0) { const now = performance.now(); rooms.forEach(r => { if (!active.has(r) && r.state === 'loaded' && now - r.lastActive > 12000) unloadRoom(r); }); }
  }

  /* ───────── 15. Inspection d'une pièce + HUD ───────── */
  const HUD = { el: $('hud'), t: $('hTitle'), era: $('hEra'), org: $('hOrigin'), reg: $('hRegion'), st: $('hStory'), lk: $('hLink'), fav: $('hFav') };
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
    HUD.lk.href = 'index.html?piece=' + encodeURIComponent(a.id); HUD.fav.textContent = isFav(a.id) ? tr('favRm') : tr('favAdd');
  }
  const _wc = new THREE.Vector3(), _q = new THREE.Quaternion();
  function viewFor(art) {                             // أين تتحط الكاميرا باش تشوف القطعة
    art.hit.getWorldPosition(_wc); const c = _wc.clone(); let n;
    if (art.isCase) { n = V3(state.x - c.x, 0, state.z - c.z); if (n.lengthSq() < .01) n.set(0, 0, 1); }
    else { art.g.getWorldQuaternion(_q); n = V3(0, 0, 1).applyQuaternion(_q); n.y = 0; }
    n.normalize(); const dist = art.isCase ? 2.1 : art.hung ? 2.1 : 1.35 + art.s * .6;
    const pos = V3(c.x + n.x * dist, Math.min(1.75, Math.max(1.15, c.y)), c.z + n.z * dist), d = c.clone().sub(pos);
    return { pos, look: c, yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) };
  }
  function openInspect(art, snap) {
    closeInspect(); state.path = null; state.inspect = art; state.ret = { x: state.x, z: state.z, yaw: state.yaw, pitch: state.pitch };
    state.view = viewFor(art); art.spin = 0; fillHud(); HUD.el.classList.add('on'); $('hint').style.opacity = 0;
    if (snap) { cam.x = state.view.pos.x; cam.y = state.view.pos.y; cam.z = state.view.pos.z; cam.yaw = state.view.yaw; cam.pitch = state.view.pitch; }
  }
  function closeInspect() { if (!state.inspect) return; state.inspect = null; HUD.el.classList.remove('on'); $('hint').style.opacity = 1; }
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
  const input = { keys: {}, jx: 0, jy: 0, locked: false };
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
  function setupControls() {
    const el = renderer.domElement, cancelPath = () => { state.path = null; };
    addEventListener('keydown', e => {
      const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) e.preventDefault();
      input.keys[k] = true; if (k === 'escape') closeInspect(); if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].indexOf(k) >= 0) cancelPath();
    });
    addEventListener('keyup', e => { input.keys[e.key.toLowerCase()] = false; });
    addEventListener('blur', () => { input.keys = {}; });

    let drag = null, hoverT = 0;
    el.addEventListener('pointerdown', e => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() }; });
    el.addEventListener('pointermove', e => {
      if (input.locked) return;
      if (drag && drag.id === e.pointerId) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
        if (state.inspect) state.inspect.spin += dx * .012; else { state.yaw -= dx * .0042; state.pitch = Math.max(-1.1, Math.min(1.1, state.pitch - dy * .0035)); if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) cancelPath(); }
      } else if (e.pointerType === 'mouse' && performance.now() - hoverT > 90) { hoverT = performance.now(); el.style.cursor = pickAt(e.clientX, e.clientY) ? 'pointer' : 'grab'; }
    });
    const up = e => {
      if (!drag || drag.id !== e.pointerId) return;
      const moved = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy), dt = performance.now() - drag.t; drag = null;
      if (moved < 8 && dt < 600) activate(pickAt(e.clientX, e.clientY));
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', () => { drag = null; });
    addEventListener('mousemove', e => { if (input.locked && !state.inspect) { state.yaw -= e.movementX * .0022; state.pitch = Math.max(-1.1, Math.min(1.1, state.pitch - e.movementY * .002)); } });

    /* pointer lock (اختياري) */
    const lb = $('lockBtn'); if (touch || !el.requestPointerLock) lb.style.display = 'none';
    lb.onclick = () => (document.pointerLockElement ? document.exitPointerLock() : el.requestPointerLock());
    document.addEventListener('pointerlockchange', () => { input.locked = document.pointerLockElement === el; lb.textContent = input.locked ? tr('unlock') : tr('lock'); });

    /* joystick افتراضي (موبايل) */
    const joy = $('joy'), knob = $('joyKnob'); let jid = null;
    if (touch) joy.style.display = 'block';
    const jm = e => { const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2 - 14; let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; } knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; input.jx = dx / R; input.jy = -dy / R; if (l > 6) cancelPath(); };
    joy.addEventListener('pointerdown', e => { jid = e.pointerId; joy.setPointerCapture(jid); jm(e); });
    joy.addEventListener('pointermove', e => { if (e.pointerId === jid) jm(e); });
    const jend = e => { if (e.pointerId !== jid) return; jid = null; input.jx = input.jy = 0; knob.style.transform = ''; };
    joy.addEventListener('pointerup', jend); joy.addEventListener('pointercancel', jend);
  }
  function stepInput(dt) {
    const k = input.keys; let f = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0) + input.jy, r = (k.d ? 1 : 0) - (k.a ? 1 : 0) + input.jx;
    const turn = (k.arrowleft ? 1 : 0) - (k.arrowright ? 1 : 0); if (turn && !state.inspect) state.yaw += turn * 1.8 * dt;
    let tx = 0, tz = 0, sp = k.shift ? 4.6 : 2.9;
    if (state.path && state.path.length && !state.inspect) {                    // مشي أوتوماتيكي
      const p = state.path[0], dx = p.x - state.x, dz = p.z - state.z, d = Math.hypot(dx, dz);
      if (d < .3) { state.path.shift(); if (!state.path.length) { state.path = null; const cb = state.onArrive; state.onArrive = null; if (cb) cb(); } }
      else { sp = 3.6; tx = dx / d * sp; tz = dz / d * sp; state.yaw += wrapPi(Math.atan2(-dx, -dz) - state.yaw) * (1 - Math.exp(-5 * dt)); state.pitch *= .94; }
    } else if ((f || r) && !state.inspect) {
      const fx = -Math.sin(state.yaw), fz = -Math.cos(state.yaw), rx = Math.cos(state.yaw), rz = -Math.sin(state.yaw);
      let mx = fx * f + rx * r, mz = fz * f + rz * r; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } tx = mx * sp; tz = mz * sp;
    }
    const a = 1 - Math.exp(-11 * dt); vel.x += (tx - vel.x) * a; vel.z += (tz - vel.z) * a;
    if (Math.abs(vel.x) + Math.abs(vel.z) > .01) { if (state.path && state.path.length) { state.x += vel.x * dt; state.z += vel.z * dt; } else tryMove(vel.x * dt, vel.z * dt); }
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
      mx.fillStyle = r === state.room ? 'rgba(212,175,55,.45)' : r.pal.wall + 'cc'; mx.fill(); mx.strokeStyle = r === state.room ? '#fff' : '#D4AF37'; mx.lineWidth = r === state.room ? 2.5 : 1.2; mx.stroke();
      const c = mp(r.center.x, r.center.z); mx.fillStyle = '#140E0A'; mx.font = 'bold ' + Math.round(mm.width * .08) + 'px Cairo,sans-serif'; mx.textAlign = 'center'; mx.textBaseline = 'middle'; mx.fillText(r === court ? '✦' : String(rooms.indexOf(r)), c[0], c[1]);
    });
    passes.forEach(p => { const a = mp(p.x - p.n.z * DW / 2, p.z + p.n.x * DW / 2), b = mp(p.x + p.n.z * DW / 2, p.z - p.n.x * DW / 2); mx.strokeStyle = '#fff'; mx.lineWidth = 3; mx.beginPath(); mx.moveTo(a[0], a[1]); mx.lineTo(b[0], b[1]); mx.stroke(); });
    const q = mp(cam.x, cam.z), fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), L = mm.width * .05;
    mx.fillStyle = '#E8C766'; mx.strokeStyle = '#140E0A'; mx.lineWidth = 2; mx.beginPath(); mx.moveTo(q[0] + fx * L * 1.5, q[1] + fz * L * 1.5); mx.lineTo(q[0] - fx * L + fz * L, q[1] - fz * L - fx * L); mx.lineTo(q[0] - fx * L - fz * L, q[1] - fz * L + fx * L); mx.closePath(); mx.fill(); mx.stroke();
  }

  /* ───────── 18. Langue AR/FR (RTL-safe) ───────── */
  function applyLang() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = tr(n.dataset.i18n); });
    $('hint').textContent = tr(touch ? 'hintTouch' : 'hintDesk'); $('langBtn').textContent = lang === 'ar' ? 'FR' : 'AR';
    $('lockBtn').textContent = input.locked ? tr('unlock') : tr('lock'); $('minimap').title = tr('map');
    labels.forEach(l => l.redraw()); fillRooms(); fillHud(); if (state.room) showRoomTitle(state.room);
  }
  $('langBtn').onclick = () => { lang = lang === 'ar' ? 'fr' : 'ar'; store.set('lang', lang); applyLang(); };

  /* ───────── Guide: شخصية مغربية (جلابة + طربوش) كتمشي قدامك وكتبان ديما ───────── */
  const guide = (() => {
    const g = new THREE.Group(), mk = c => new S({ color: c, roughness: .85 });
    const cyl = (r1, r2, h, c, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 14), mk(c)); m.position.y = y; g.add(m); return m; };
    cyl(.2, .36, 1.05, 0xe9dcc0, .95);                                       // جلابة
    const belt = cyl(.25, .25, .07, 0xb5842c, 1.05); belt.material = MAT.brass;
    const head = new THREE.Mesh(new THREE.SphereGeometry(.15, 14, 10), mk(0xc8946a)); head.position.y = 1.65; g.add(head);
    cyl(.11, .15, .2, 0xa31621, 1.82);                                       // طربوش
    const tas = new THREE.Mesh(new THREE.SphereGeometry(.03, 6, 4), mk(0x111111)); tas.position.set(.1, 1.9, 0); g.add(tas);
    const limb = (x, y, w, h, c) => { const p = new THREE.Group(); p.position.set(x, y, 0); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mk(c)); m.position.y = -h / 2; p.add(m); g.add(p); return p; };
    const armL = limb(-.27, 1.4, .1, .7, 0xe9dcc0), armR = limb(.27, 1.4, .1, .7, 0xe9dcc0);
    const legL = limb(-.1, .42, .12, .42, 0xe3b23c), legR = limb(.1, .42, .12, .42, 0xe3b23c);   // بلغة صفراء
    if (!weak) g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    g.scale.setScalar(.95); g.visible = false; scene.add(g);
    return { g, armL, armR, legL, legR, x: 0, z: 0, ph: 0, ready: false };
  })();
  /* Guide visits the room's pieces, pausing 4 s at each; follows the visitor where there are none */
  const tour = { room: null, i: 0, path: [], wait: 0, art: null };
  const tag = $('guideTag'), tagPos = new THREE.Vector3();
  function spotFor(art) {
    const c = art.hit.getWorldPosition(new THREE.Vector3()), a0 = Math.atan2(-c.z + art.room.arrival.z, -c.x + art.room.arrival.x);
    for (const d of [1.9, 2.3, 1.3]) for (const o of [0, .8, -.8, 1.6, -1.6, 3.14]) { const x = c.x + Math.cos(a0 + o) * d, z = c.z + Math.sin(a0 + o) * d; if (walkable(x, z)) return { x, z }; }
    return null;
  }
  function touring(dt) {
    const G = guide, r = state.room;
    if (!r || !r.arts.length) { tour.room = null; return false; }
    if (tour.room !== r) { Object.assign(tour, { room: r, i: 0, path: [], wait: 0, art: null }); G.x = r.arrival.x; G.z = r.arrival.z; }
    let speed = 0, face = null;
    if (tour.wait > 0) { tour.wait -= dt; const c = tour.art.hit.getWorldPosition(tagPos); face = Math.atan2(c.x - G.x, c.z - G.z); }
    else if (tour.path.length) {
      const p = tour.path[0], dx = p.x - G.x, dz = p.z - G.z, d = Math.hypot(dx, dz), m = Math.min(d, dt * 1.1);
      if (d > .06) { G.x += dx / d * m; G.z += dz / d * m; face = Math.atan2(dx, dz); speed = 1.1; }
      else { tour.path.shift(); if (!tour.path.length) tour.wait = 4; }
    } else {
      tour.art = r.arts[tour.i++ % r.arts.length]; const s = spotFor(tour.art);
      if (s) tour.path = route(G, s, 0);
    }
    if (face !== null) G.g.rotation.y += wrapPi(face - G.g.rotation.y) * Math.min(1, dt * 6);
    G.ph += dt * speed * 4.2; const sw = speed && !reduce ? Math.sin(G.ph) * .55 : 0;
    G.legL.rotation.x = sw; G.legR.rotation.x = -sw; G.armL.rotation.x = -sw * .8; G.armR.rotation.x = sw * .8;
    G.g.position.set(G.x, 0, G.z); G.g.visible = true;
    tagPos.set(G.x, 2.15, G.z).project(camera);
    if (tour.wait > 0 && tagPos.z < 1 && Math.abs(tagPos.x) < .8) {
      tag.textContent = tx(tour.art.a, 'title') + (lang === 'fr' ? ', ' : '، ') + tx(tour.art.a, 'era'); tag.hidden = false;
      tag.style.left = (tagPos.x + 1) * innerWidth / 2 + 'px'; tag.style.top = (1 - tagPos.y) * innerHeight / 2 + 'px';
    }
    return true;
  }
  function updateGuide(dt, t) {
    tag.hidden = true;
    const G = guide, sx = -Math.sin(cam.yaw), sz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    if (state.inspect) { G.g.visible = false; return; }
    if (touring(dt)) return;
    if (!G.ready) { G.x = cam.x + sx * 2.4 + rx * 1.1; G.z = cam.z + sz * 2.4 + rz * 1.1; G.ready = true; }
    let tgt = null;                                                       // أول بلاصة فاضية قدامك (يمين/يسار/قدام)
    for (const [f, r] of [[2.6, 1.1], [2.2, -1.1], [1.8, 0], [1.3, 1.0], [1.3, -1.0]]) {
      const x = cam.x + sx * f + rx * r, z = cam.z + sz * f + rz * r; if (walkable(x, z)) { tgt = { x, z }; break; }
    }
    let dx = 0, dz = 0, d = 0; if (tgt) { dx = tgt.x - G.x; dz = tgt.z - G.z; d = Math.hypot(dx, dz); }
    let speed = 0;
    if (tgt && d > .35) { speed = Math.min(2.6, d * 1.6); const nx = G.x + dx / d * speed * dt, nz = G.z + dz / d * speed * dt; if (walkable(nx, nz)) { G.x = nx; G.z = nz; } else speed = 0; }
    if (Math.hypot(G.x - cam.x, G.z - cam.z) > 7) { G.x = tgt ? tgt.x : cam.x; G.z = tgt ? tgt.z : cam.z; }   // teleport إلا بعد بزاف (باب/قاعة)
    const face = speed > .15 ? Math.atan2(dx, dz) : Math.atan2(cam.x - G.x, cam.z - G.z);                      // كيتلفت للزائر ملي كيوقف
    G.g.rotation.y += wrapPi(face - G.g.rotation.y) * Math.min(1, dt * 6);
    G.ph += dt * speed * 4.2; const sw = speed > .15 && !reduce ? Math.sin(G.ph) * .55 : 0;
    G.legL.rotation.x = sw; G.legR.rotation.x = -sw; G.armL.rotation.x = -sw * .8; G.armR.rotation.x = sw * .8;
    G.g.position.set(G.x, speed > .15 && !reduce ? Math.abs(Math.sin(G.ph)) * .035 : Math.sin(t * 1.6) * .006, G.z); G.g.visible = true;
  }

  /* ───────── 19. Boucle de rendu ───────── */
  const clock = new THREE.Clock(); let frameN = 0, bobPh = 0;
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime; frameN++;
    stepInput(dt); updateRoom(); animateLights(dt); updateGuide(dt, t);

    const moving = Math.abs(vel.x) + Math.abs(vel.z) > .3; if (moving && !reduce) bobPh += dt * 8;
    let T; if (state.inspect) T = { x: state.view.pos.x, y: state.view.pos.y, z: state.view.pos.z, yaw: state.view.yaw, pitch: state.view.pitch, k: 3.6 };
    else T = { x: state.x, y: EYE + (moving && !reduce ? Math.sin(bobPh) * .03 : 0), z: state.z, yaw: state.yaw, pitch: state.pitch, k: 26 };
    const k = reduce ? 1 : 1 - Math.exp(-T.k * dt);
    cam.x += (T.x - cam.x) * k; cam.y += (T.y - cam.y) * k; cam.z += (T.z - cam.z) * k; cam.yaw += wrapPi(T.yaw - cam.yaw) * k; cam.pitch += (T.pitch - cam.pitch) * k;
    camera.position.set(cam.x, cam.y, cam.z); camera.rotation.set(cam.pitch, cam.yaw, 0);

    active.forEach(r => r.arts.forEach(art => {                 // دوران / تأمل القطع
      art.mark.rotation.y = t; art.mark.visible = art !== state.inspect;
      if (art.glb) art.glb.rotation.y = art === state.inspect ? art.spin + t * (reduce ? 0 : .5) : 0;
      const on = art === state.inspect, o = art.mdl.obj;
      if (art.a.type === 'teapot') o.rotation.y += (on ? .8 : art.isCase ? .18 : 0) * dt * (reduce ? 0 : 1) + (on ? 0 : 0);
      else o.rotation.y += ((on ? art.spin + (reduce ? 0 : Math.sin(t * .9) * .5) : (art.isCase && !reduce ? Math.sin(t * .4) * .12 : 0)) - o.rotation.y) * Math.min(1, dt * 6);
      if (on && art.a.type === 'teapot') o.rotation.y += art.spin * 0 ;
    }));
    if (court && court.group.visible) {
      court.water.material.emissiveIntensity = .55 + Math.sin(t * 1.6) * .12; court.water.rotation.y = Math.sin(t * .3) * .05;
      const p = court.dust.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) + dt * .08; if (y > 9) y = .5; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t + i) * dt * .02); } p.needsUpdate = true;
    }
    M.listener = { x: cam.x, z: cam.z, room: state.room && state.room.key, inspect: !!state.inspect };   // موسيقى: القاعة الحالية + هل كيتأمل قطعة
    renderer.render(scene, camera);
    if (frameN % 3 === 0) drawMinimap();
  }

  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); buildMinimap(); });
  function disposeAll() {                                           // تنظيف الذاكرة
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { ['map', 'bumpMap', 'emissiveMap'].forEach(k => m[k] && m[k].dispose()); m.dispose(); }); });
    Object.keys(texCache).forEach(k => texCache[k].tex && texCache[k].tex.dispose()); renderer.dispose();
  }
  addEventListener('pagehide', disposeAll);

  /* ───────── 20. Démarrage + deep-link ?piece=ID ───────── */
  function boot() {
    buildEnv(); court = buildCourtyard(); ROOMS.forEach(buildRoom);
    rooms.forEach(r => { r.nbrs = r.doors.map(d => byKey[d.to]).filter(Boolean); }); rooms.forEach(r => { r.arrival = arrivalFor(r); });
    initLights(); scene.updateMatrixWorld(true); buildMinimap(); setupControls(); applyLang();
    const pid = new URLSearchParams(location.search).get('piece'), target = pid && arts.find(a => a.a.id === pid);
    onEnterRoom(target ? target.room : court, true);
    if (target) {                                                   // نبداو قدام القطعة والـ HUD مفتوح
      const v = viewFor(target); let sx = v.pos.x, sz = v.pos.z; if (!walkable(sx, sz)) { sx = target.room.arrival.x; sz = target.room.arrival.z; }
      state.x = sx; state.z = sz; state.yaw = v.yaw; state.pitch = 0; cam.x = sx; cam.z = sz; cam.yaw = v.yaw; onEnterRoom(target.room, true); openInspect(target, true);
    } else { state.x = court.start.x; state.z = court.start.z; state.yaw = court.start.yaw; cam.x = state.x; cam.z = state.z; }
    if (/[?&]debug/.test(location.search)) window.__m3d = { rooms, arts, state, input, passes, obstacles, byKey, court, walkable, goToRoom, selectArt, openInspect, closeInspect, activate, wallSlots };   // لأدوات الاختبار فقط
    frame(); if (!requested) setTimeout(finishLoading, 700); setTimeout(finishLoading, 7000);
  }
  const fontsReady = document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('bold 90px Amiri'), document.fonts.load('bold 60px Cairo')]), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
  fontsReady.then(boot, boot);
})();
