/* ═══════════════════════════════════════════════════════════
   متحفي — music.js : موسيقى حسب القسم (مولّدة مباشرة بـ Web Audio — مقطوعات أصلية، بلا حقوق).
   ┌ المزاج        ┬ الآلات                          ┬ فين كيتسمع
   │ andalusi      │ عود + كمنجة + ناي + طار (راست/حجاز) │ الفناء، الرئيسية، المخطوطات، القطع التاريخية
   │ amazigh       │ رباب + لوتار سوسي + بندير          │ الحلي (3D)، "التراث من كل جهة"
   │ gnawa         │ كنبري + قراقب + طبل                │ الصناعة التقليدية (3D)
   │ folk          │ دربوكة + طعريجة + غيطة             │ الألبسة، الصور (3D)، المجتمع، السوق
   │ oud           │ عود هادئ وتأملي                    │ ملي تفتح قطعة (modal / 3D inspect)، المتحف الشخصي
   └ بدّل الربط فـ ROOM_MOOD / SECTION_MOOD (تحت).
   - ما كتخدمش بوحدها أبدًا: خاص الزائر يضغط ▶ فـ كل صفحة (بلا استئناف تلقائي
     مع أول لمسة — تحيّد بطلب Bilal 2026-12-24، مع خرير النافورة).
   - انتقال ناعم (crossfade) ملي كيتبدل القسم. زر ▶/⏸ + مستوى الصوت.
   - المقطوعات دابا تسجيلات حقيقية مرخصة (assets/audio/*.mp3) + الحقوق فـ MOODS[x].credit.
     إلا تحيّد MOODS[x].src كيرجع التوليد الآلي (Web Audio) بحال قبل.
   - الحقوق كاملة: music-credits.html، وزر ⓘ حدا ▶ كيبينها فـ أي صفحة.
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;

  /* ═════ الربط: قسم → مزاج (بدّلو بحرية) ═════ */
  const ROOM_MOOD = { court: 'andalusi', manuscripts: 'andalusi', historic: 'andalusi', jewelry: 'amazigh', clothes: 'folk', photos: 'folk', crafts: 'gnawa', my: 'oud' };   // قاعات الجولة 3D
  const SECTION_MOOD = { hero: 'andalusi', today: 'oud', tour: 'andalusi', collections: 'oud', community: 'folk', market: 'folk', map: 'amazigh', cta: 'andalusi' };            // أقسام index.html
  const DETAIL_MOOD = 'oud';            // ملي تتفتح قطعة / كتالوغ / modal
  const DEFAULT_MOOD = 'andalusi';
  const MAXV = 1.2, FADE = 1.1;

  const KEY = 'mathafi.music', KEYV = 'mathafi.music.vol';
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  let wantOn = false;                                      // ديما مطفية حتى يضغط الزائر ▶ (بلا autoplay)
  let vol = Math.max(0, Math.min(1, parseFloat(lsGet(KEYV, '0.7')) || 0));
  let ctx = null, master = null, comp = null, conv = null, playing = false, cur = null, want = DEFAULT_MOOD;
  const trk = {};                                          // mood → {bus, wet, next, cyc, audio, off}

  /* ═════ نظرية: المقامات (سنتيم فوق الرّي) ═════ */
  const RAST = [0, 200, 350, 500, 700, 900, 1050], HIJAZ = [0, 100, 400, 500, 700, 800, 1000];
  const TONIC = 293.66;                                                // Ré4
  const P = c => TONIC * Math.pow(2, c / 1200);
  const hz = (sc, deg) => { const o = Math.floor(deg / 7), i = ((deg % 7) + 7) % 7; return P(sc[i] + 1200 * o); };
  let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;   // الزخارف ثابتة

  /* ═════ آلات ═════ */
  const cache = {};
  function pluckBuf(f, decay, bright) {                    // وتر Karplus-Strong (fractional delay)
    const key = Math.round(f * 4) + '|' + decay + '|' + bright; if (cache[key]) return cache[key];
    const sr = ctx.sampleRate, N = Math.floor(sr * (f < 140 ? 3.4 : 2.6)), buf = ctx.createBuffer(1, N, sr), y = buf.getChannelData(0);
    const D = sr / f - .5, id = Math.floor(D), fr = D - id, dk = decay - Math.min(.003, f / 2e5);
    let lp = 0; for (let i = 0; i < id + 2; i++) { lp += ((Math.random() * 2 - 1) - lp) * bright; y[i] = lp; }
    let prev = 0; for (let i = id + 2; i < N; i++) { const x = (1 - fr) * y[i - id] + fr * y[i - id - 1]; y[i] = dk * .5 * (x + prev); prev = x; }
    return (cache[key] = buf);
  }
  const at = t => Math.max(t, ctx.currentTime);
  function send(o, g) { g.connect(o.d); g.connect(o.w); }
  function pluck(o, f, t, vel, op) {
    op = op || {}; t += (Math.random() - .5) * .024; vel *= .88 + Math.random() * .24;   // لمسة بشرية
    const s = ctx.createBufferSource(), g = ctx.createGain(), bq = ctx.createBiquadFilter();
    s.buffer = pluckBuf(f, op.decay || .9965, op.bright || .4); bq.type = 'lowpass'; bq.frequency.value = op.lp || 2400; g.gain.value = vel * 3;
    s.connect(bq); bq.connect(g); send(o, g); s.start(at(t));
  }
  let _nb = null;
  const noise = () => _nb || (() => { const n = ctx.sampleRate * 2; _nb = ctx.createBuffer(1, n, ctx.sampleRate); const d = _nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return _nb; })();
  function bow(o, f, t, dur, vel, op) {                    // كمنجة / رباب: منشار مفلتر + vibrato + glide
    op = op || {}; t = at(t);
    const os = ctx.createOscillator(), lf = ctx.createOscillator(), lg = ctx.createGain(), lp = ctx.createBiquadFilter(), fm = ctx.createBiquadFilter(), g = ctx.createGain();
    os.type = 'sawtooth';
    if (op.glide) { os.frequency.setValueAtTime(f * Math.pow(2, -op.glide / 1200), t); os.frequency.exponentialRampToValueAtTime(f, t + .14); } else os.frequency.value = f;
    lf.frequency.value = op.vf || 5; lg.gain.value = f * (op.vib || .005); lf.connect(lg); lg.connect(os.frequency);
    lp.type = 'lowpass'; lp.frequency.value = op.cut || f * 4; fm.type = 'peaking'; fm.frequency.value = op.formant || 1000; fm.gain.value = 7; fm.Q.value = 2;
    const a = op.att || .16; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + a); g.gain.setValueAtTime(vel, t + Math.max(a, dur - .05)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + .25);
    os.connect(lp); lp.connect(fm); fm.connect(g); send(o, g);
    os.start(t); lf.start(t); os.stop(t + dur + .3); lf.stop(t + dur + .3);
  }
  function reed(o, f, t, dur, vel) {                       // غيطة: قصبة أنفية
    t = at(t); const os = ctx.createOscillator(), bp = ctx.createBiquadFilter(), g = ctx.createGain(), lf = ctx.createOscillator(), lg = ctx.createGain();
    os.type = 'sawtooth'; os.frequency.value = f; lf.frequency.value = 5.5; lg.gain.value = f * .004; lf.connect(lg); lg.connect(os.frequency);
    bp.type = 'bandpass'; bp.frequency.value = f * 3; bp.Q.value = 3.5;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + .03); g.gain.setValueAtTime(vel, t + dur - .02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + .12);
    os.connect(bp); bp.connect(g); send(o, g); os.start(t); lf.start(t); os.stop(t + dur + .2); lf.stop(t + dur + .2);
  }
  function ney(o, f, t, dur, vel) {                        // ناي: نفَس + vibrato
    t = at(t); const a = ctx.createOscillator(), b = ctx.createOscillator(), g = ctx.createGain(), lf = ctx.createOscillator(), lg = ctx.createGain(), m2 = ctx.createGain();
    a.type = 'sine'; b.type = 'triangle'; a.frequency.value = f; b.frequency.value = f * 2; lf.frequency.value = 5.2; lg.gain.value = f * .006; m2.gain.value = .18;
    lf.connect(lg); lg.connect(a.frequency); lg.connect(b.frequency); b.connect(m2);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + .35); g.gain.setValueAtTime(vel, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + .7);
    a.connect(g); m2.connect(g);
    const nz = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain(); nz.buffer = noise(); nz.loop = true; nf.type = 'bandpass'; nf.frequency.value = f * 2; nf.Q.value = 3; ng.gain.value = .25;
    nz.connect(nf); nf.connect(ng); ng.connect(g); send(o, g);
    [a, b, lf, nz].forEach(n => { n.start(t); n.stop(t + dur + .9); });
  }
  function dum(o, t, vel, f0) {                            // دم: طبل/بندير
    t = at(t); const x = ctx.createOscillator(), g = ctx.createGain(); f0 = f0 || 170;
    x.frequency.setValueAtTime(f0, t); x.frequency.exponentialRampToValueAtTime(f0 * .4, t + .13);
    g.gain.setValueAtTime(vel * .9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + .34); x.connect(g); g.connect(o.d); x.start(t); x.stop(t + .36);
  }
  function tak(o, t, vel, fq) {                            // تك: ضربة حادة (دربوكة/طعريجة)
    t = at(t); const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = noise(); f.type = 'bandpass'; f.frequency.value = fq || 3400; f.Q.value = 1.1;
    g.gain.setValueAtTime(vel * .38, t); g.gain.exponentialRampToValueAtTime(0.0001, t + .07); n.connect(f); f.connect(g); g.connect(o.d); n.start(t); n.stop(t + .1);
  }
  function qrq(o, t, vel) {                                // قراقب: حديد معدني مزدوج
    [0, .022].forEach((d, i) => { const tt = at(t + d), n = ctx.createBufferSource(), h = ctx.createBiquadFilter(), g = ctx.createGain();
      n.buffer = noise(); h.type = 'bandpass'; h.frequency.value = 7600 + i * 900; h.Q.value = 2.2;
      g.gain.setValueAtTime(vel * (i ? .7 : 1) * .6, tt); g.gain.exponentialRampToValueAtTime(0.0001, tt + .05); n.connect(h); h.connect(g); g.connect(o.d); g.connect(o.w); n.start(tt); n.stop(tt + .07); });
  }
  function drone(o, t0, dur, lvl, f1, f2) {                // قرار + خامسة
    t0 = at(t0); [[f1 || 73.42, .05], [f2 || 110, .028]].forEach(([f, v]) => {
      const x = ctx.createOscillator(), g = ctx.createGain(), lf = ctx.createBiquadFilter(); v *= (lvl == null ? 1 : lvl);
      x.type = 'triangle'; x.frequency.value = f; lf.type = 'lowpass'; lf.frequency.value = 520;
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + 4); g.gain.setValueAtTime(v, t0 + dur - 4); g.gain.linearRampToValueAtTime(0.0001, t0 + dur + 2);
      x.connect(lf); lf.connect(g); g.connect(o.d); x.start(t0); x.stop(t0 + dur + 2.2);
    });
  }

  /* ═════ 1) أندلسي مغربي فخم: تقسيم حر ← A (راست) ← B (حجاز) ← A + كمنجة ═════ */
  const TAQSIM = [
    [[4, 1.3], [3, .45], [2, .45], [3, .45], [2, .9], [1, .55], [0, 2.2]],
    [[0, .7], [2, .5], [3, .5], [4, 1.5], [5, .45], [4, .45], [3, .5], [2, 1.1], [1, .55], [0, 2.4]],
    [[4, .7], [5, .5], [6, .5], [7, 1.8], [6, .45], [5, .45], [4, 1.0], [3, .5], [2, .5], [1, .55], [0, 3.0]]
  ];
  const A = [[[4, 3], [3, 1], [2, 2], [3, 2]], [[4, 2], [5, 2], [4, 2], [2, 2]], [[3, 3], [2, 1], [1, 2], [2, 2]], [[1, 2], [0, 6]], [[4, 2], [5, 1], [6, 1], [7, 4]], [[7, 2], [6, 1], [5, 1], [4, 2], [5, 2]], [[4, 2], [3, 2], [2, 2], [1, 2]], [[2, 2], [1, 2], [0, 4]]];
  const B = [[[4, 2], [5, 2], [4, 2], [3, 2]], [[2, 2], [1, 2], [2, 1], [1, 1], [0, 2]], [[4, 3], [5, 1], [4, 2], [2, 2]], [[3, 2], [2, 2], [1, 2], [0, 2]], [[1, 2], [2, 1], [1, 1], [0, 4]]];
  const MAQSUM = ['D', 't', 0, 't', 'D', 0, 't', 0];
  function melody(o, phr, sc, t0, vel, E, strings) {
    let t = t0;
    phr.forEach(bar => bar.forEach(([deg, e]) => {
      const f = hz(sc, deg), d = e * E;
      if (e >= 2 && rnd() < .45) pluck(o, hz(sc, deg + 1), t - .07, vel * .45);
      pluck(o, f, t, vel); if (e >= 3) pluck(o, f, t + d * .6, vel * .35);
      if (strings) bow(o, f / 2, t, d * .98, .03, { cut: 1500, formant: 600, att: .2, vib: .004 });
      t += d;
    }));
    return t;
  }
  function percMaqsum(o, t0, bars, vel, E) { for (let b = 0; b < bars; b++) MAQSUM.forEach((k, i) => { if (k === 'D') dum(o, t0 + (b * 8 + i) * E, vel); else if (k) tak(o, t0 + (b * 8 + i) * E, vel * .8); }); }
  function taqsim(o, t0, sc, vel, slow, pause) {
    let t = t0; slow = slow || 1;
    TAQSIM.forEach((ph, i) => { ph.forEach(([deg, d]) => { pluck(o, hz(sc, deg), t, vel); if (d > 1.2) pluck(o, hz(sc, deg), t + d * slow * .55, vel * .4); t += d * slow; }); if (i === 2 && slow === 1) ney(o, hz(sc, 0) / 2, t - 2.4, 4.5, .05); t += pause || 1.1; });
    return t;
  }
  function schAndalusi(o, t0, cyc) {
    const E = 60 / 72 / 2; seed = 7 + cyc * 13; let t = taqsim(o, t0 + .8, RAST, .1) + 1.2;
    const a0 = t; percMaqsum(o, a0, 8, .12, E); t = melody(o, A, RAST, a0, .1, E); ney(o, hz(RAST, 0), t - 6 * E, 5 * E, .045);
    const b0 = t; percMaqsum(o, b0, 5, .12, E); t = melody(o, B, HIJAZ, b0, .1, E);
    const a1 = t; percMaqsum(o, a1, 8, .1, E); t = melody(o, A, RAST, a1, .092, E, true); ney(o, hz(RAST, 4), a1 + 32 * E, 4 * E, .05); ney(o, hz(RAST, 0), t - 4 * E, 6 * E, .045);
    t += 4; drone(o, t0, t - t0); return t;
  }

  /* ═════ 5) عود هادئ وتأملي: جمل بطيئة وسكتات طويلة، راست ثم حجاز ═════ */
  const LOW = [[2, 1.0], [1, .6], [0, 1.4], [-1, .8], [-3, .9], [0, 3.0]];
  function schOud(o, t0, cyc) {
    seed = 3 + cyc * 11; const sc = cyc % 2 ? HIJAZ : RAST; let t = t0 + 1.5;
    [TAQSIM[0], TAQSIM[1], TAQSIM[2], LOW].forEach((ph, i) => {
      ph.forEach(([deg, d]) => { const dd = d * 1.7; pluck(o, hz(sc, deg + (i === 3 ? 0 : -0)), t, .08); if (dd > 1.8) pluck(o, hz(sc, deg), t + dd * .6, .035); t += dd; });
      t += 3.2;
    });
    drone(o, t0, t - t0 + 2, .55); return t + 2;
  }

  /* ═════ 2) أمازيغي: لوتار سوسي (أوستيناتو 12/8) + رباب + بندير — بنتاتونيك ═════ */
  function schAmazigh(o, t0, cyc) {
    const S = 60 / 112 / 3, bar = 12 * S, t = t0 + .5;
    const R1 = [[0, -1200], [2, 0], [3, 300], [5, 500], [6, -1200], [8, 0], [9, 300], [10, 0], [11, -200]];
    const R2 = [[0, -1200], [2, 0], [3, 300], [5, 500], [6, -1200], [8, 500], [9, 700], [10, 500], [11, 300]];
    [R1, R1, R2, R1, R1, R1, R2, R2].forEach((R, b) => {
      const tb = t + b * bar;
      R.forEach(([s, c]) => pluck(o, P(c), tb + s * S, s === 0 ? .13 : .1, { lp: 3000, bright: .55, decay: .996 }));
      dum(o, tb, .5, 150); dum(o, tb + 6 * S, .4, 150); tak(o, tb + 3 * S, .25, 2800); tak(o, tb + 9 * S, .25, 2800); tak(o, tb + 10 * S, .12, 3200); tak(o, tb + 11 * S, .16, 3200);
    });
    [[[700, 6], [500, 3], [700, 3]], [[1000, 6], [700, 6]], [[500, 3], [300, 3], [500, 3], [300, 3]], [[0, 12]]].forEach((br, i) => {
      let tt = t + (4 + i) * bar; br.forEach(([c, s]) => { bow(o, P(c), tt, s * S * .96, .05, { glide: 90, cut: 2600, formant: 1100, vib: .007, vf: 5.6 }); tt += s * S; });
    });
    drone(o, t0, 8 * bar + 2, .8, 73.42, 110); return t + 8 * bar + .6;
  }

  /* ═════ 3) كناوي: كنبري (ريف تكراري ثلاثي) + قراقب + طبل ═════ */
  function schGnawa(o, t0, cyc) {
    const S = 60 / 96 / 3, bar = 12 * S, t = t0 + .5, G = c => 82.41 * Math.pow(2, c / 1200);
    const R1 = [[0, 0, 1], [3, 0, .6], [5, 300, .8], [6, 0, 1], [9, 0, .6], [10, 500, .8], [11, 300, .6]];
    const R2 = [[0, 0, 1], [3, 0, .6], [5, 300, .8], [6, 500, .9], [8, 600, .8], [9, 500, .7], [10, 300, .8], [11, 0, .7]];
    [R1, R1, R1, R2, R1, R1, R1, R2].forEach((R, b) => {
      const tb = t + b * bar;
      R.forEach(([s, c, v]) => { pluck(o, G(c), tb + s * S, .2 * v, { lp: 750, bright: .3, decay: .997 }); if (c === 0 && s % 6 === 0) dum(o, tb + s * S, .22, 110); });
      for (let s = 0; s < 12; s++) qrq(o, tb + s * S, .075 * [1, .45, .7][s % 3]);
      dum(o, tb, .45, 95); dum(o, tb + 6 * S, .35, 95); tak(o, tb + 3 * S, .18, 1800); tak(o, tb + 9 * S, .18, 1800);
    });
    drone(o, t0, 8 * bar + 2, .9, 41.2, 82.41); return t + 8 * bar + .6;
  }

  /* ═════ 4) شعبي: إيقاعات تقليدية (دربوكة/طعريجة/بندير) + غيطة على حجاز ═════ */
  function schFolk(o, t0, cyc) {
    const S = 60 / 104 / 4, bar = 16 * S, t = t0 + .5;
    for (let b = 0; b < 8; b++) {
      const tb = t + b * bar;
      [0, 6, 8].forEach(s => dum(o, tb + s * S, s === 0 ? .55 : .4, 150)); [4, 10, 12, 14].forEach(s => tak(o, tb + s * S, .26, 3600)); [2, 7, 15].forEach(s => tak(o, tb + s * S, .1, 4200));
      for (let s = 0; s < 16; s += 2) qrq(o, tb + s * S, .028);
      if (b === 3 || b === 7) { for (let s = 12; s < 16; s++) tak(o, tb + s * S, .16, 3000); }   // fill
    }
    const M1 = [[4, 4], [5, 2], [4, 2], [3, 4], [2, 4]], M2 = [[2, 2], [1, 2], [2, 4], [1, 4], [0, 4]];
    [0, 4].forEach(b0 => [M1, M2].forEach((ph, i) => { let tt = t + (b0 + i) * bar; ph.forEach(([deg, s]) => { reed(o, hz(HIJAZ, deg), tt, s * S * .92, .055); pluck(o, hz(HIJAZ, deg), tt, .05); tt += s * S; }); }));
    return t + 8 * bar + .5;
  }

  /* ═════ التسجيلات الحقيقية: ملف + حقوق (CC0 / ملك عام / CC BY) ═════ */
  const LIC = 'https://creativecommons.org/licenses/';
  const MOODS = {
    andalusi: { ar: 'أندلسي', fr: 'Andalou', rev: .55, make: schAndalusi,
      src: 'assets/audio/andalusi.mp3',
      credit: {
        ar: 'نوبة رمل الماية — «صلُّوا يا عباد»، جوق البريهي بفاس بقيادة عبد الكريم الرايس (تسجيل مطلع الثمانينات). مقتطف مُدوَّر.',
        fr: 'Nūbat Ramal al-Māya — «Sallū yā ʿibād», orchestre Jawq Brihi de Fès, dir. ʿAbd al-Krīm ar-Rāyis (début des années 1980). Extrait bouclé.',
        by: 'Carl Davila', lic: 'CC BY 4.0', licUrl: LIC + 'by/4.0/',
        url: 'https://commons.wikimedia.org/wiki/File:1_Sallu_ya_%27ibad.flac' } },
    amazigh: { ar: 'أمازيغي', fr: 'Amazigh', rev: .35, make: schAmazigh,
      src: 'assets/audio/amazigh.mp3',
      credit: {
        ar: 'موسيقى عرس أمازيغي — تسجيل ميداني بمركز اجتماعي، تيساردْمين (2019). مقتطف مُدوَّر.',
        fr: 'Musique de mariage amazigh — enregistrement de terrain, centre social de Tissardmine (2019). Extrait bouclé.',
        by: 'andrea · radio aporee', lic: 'CC BY 3.0', licUrl: LIC + 'by/3.0/',
        url: 'https://archive.org/details/aporee_44346_50433' } },
    gnawa: { ar: 'كناوي', fr: 'Gnawa', rev: .3, make: schGnawa,
      src: 'assets/audio/gnawa.mp3',
      credit: {
        ar: 'كناوة مراكش — أداء في الشارع (لندن، 2020). مقتطف مُدوَّر.',
        fr: 'Gnawa de Marrakech — performance de rue (Londres, 2020). Extrait bouclé.',
        by: 'Street Performers', lic: 'CC BY 3.0', licUrl: LIC + 'by/3.0/',
        url: 'https://commons.wikimedia.org/wiki/File:Gnawa_Marrakesh_London_-_Street_Performers_-_Moroccan_Music.webm' } },
    folk: { ar: 'شعبي', fr: 'Populaire', rev: .25, make: schFolk,
      src: 'assets/audio/folk.mp3',
      credit: {
        ar: '«عيّطة بيداوية» (1929) — الشّيخة عيشة الحرتيتية، أسطوانة غراموفون K-4631، تسجيل هارولد فليمنغ بالدار البيضاء. ملك عام. مقتطف مُدوَّر.',
        fr: '« ʿAyyta Baidaouiya » (1929) — Chikha Aicha El Hertitia, disque Gramophone K-4631, enregistré par Harold Fleming à Casablanca. Domaine public. Extrait bouclé.',
        by: 'Chikha Aicha El Hertitia', lic: 'Public domain', licUrl: 'https://commons.wikimedia.org/wiki/Commons:Licensing',
        url: 'https://commons.wikimedia.org/wiki/File:%C3%82aita_Baidaouiya_(1929).ogg' } },
    oud: { ar: 'عود تأملي', fr: 'Oud contemplatif', rev: .8, make: schOud,
      src: 'assets/audio/oud.mp3',
      credit: {
        ar: 'عزف على العود في مقام الصبا — عبد الرحيم (قناة «الصيني»، 2019). مقتطف مُدوَّر.',
        fr: 'Oud en maqâm Sabâ — ʿAbd ar-Rahîm (chaîne « as-Sînî », 2019). Extrait bouclé.',
        by: 'فيصل العتيبي · الصيني', lic: 'CC BY 3.0', licUrl: LIC + 'by/3.0/',
        url: 'https://commons.wikimedia.org/wiki/File:%D8%B9%D8%B2%D9%81_%D9%85%D9%82%D8%A7%D9%85_%D8%A7%D9%84%D8%B5%D8%A8%D8%A7.webm' } }
  };

  /* ═════ المحرك: bus لكل مزاج + crossfade ═════ */
  function build() {
    ctx = new AC();
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3; comp.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = 0; master.connect(comp);
    conv = ctx.createConvolver(); const L = Math.floor(ctx.sampleRate * 2.8), ir = ctx.createBuffer(2, L, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 2.6); }
    conv.buffer = ir; const rg = ctx.createGain(); rg.gain.value = .6; conv.connect(rg); rg.connect(master);
    setInterval(pump, 1000);
  }
  const level = () => MAXV * vol * vol;
  /* ═════ تسجيلات حقيقية: <audio> مباشرة (بلا Web Audio) ═════
     علاش مباشرة؟ MediaElementSource على ملف محلي (file://) كيولي صامت فـ Chrome،
     وهاد المسار كيخدم بنفس الشكل فـ السيرفر وفـ file://. الصوت كيتحكم فيه
     tr.fade (crossfade) × vol (المستوى) من fadeTick. */
  const realVol = () => Math.max(0, Math.min(1, Math.pow(vol, 1.25)));
  const reals = new Set();                    // كل <audio> حي — باش ما يبقاش حتى واحد كيتسمع من ورا الظهر
  function realPlay(tr, d) {
    const a = new Audio();
    a.src = d.src; a.loop = true; a.preload = 'auto'; a.volume = 0;
    a.setAttribute('playsinline', '');
    a.addEventListener('error', () => { tr.audio = null; try { a.pause(); } catch (e) {} }, { once: true });
    tr.audio = a; tr.fade = 0; tr.target = 1; reals.add(a);
    const p = a.play(); if (p && p.catch) p.catch(() => {});
  }
  function fadeTick() {
    const mv = realVol(), step = 60 / (FADE * 1000), live = new Set();
    for (const m in trk) {
      const tr = trk[m]; if (!tr.audio) continue;
      live.add(tr.audio);
      const tg = tr.target == null ? 1 : tr.target;
      tr.fade = tr.fade < tg ? Math.min(tg, tr.fade + step) : Math.max(tg, tr.fade - step);
      const v = Math.max(0, Math.min(1, tr.fade * mv));
      if (Math.abs(tr.audio.volume - v) > .004) tr.audio.volume = v;
      if (tr.fade <= 0 && tg === 0 && !tr.audio.paused) { try { tr.audio.pause(); } catch (e) {} }
    }
    reals.forEach(a => { if (!live.has(a)) { try { a.volume = 0; if (!a.paused) a.pause(); } catch (e) {} reals.delete(a); } });
  }
  setInterval(fadeTick, 60);
  function activate(m) {
    const old = trk[m];                                  // نفس المزاج كان نشط؟ نطفيوه قبل ما نعاودو
    if (old) { try { old.bus.disconnect(); old.o.w.disconnect(); } catch (e) {} if (old.audio) { old.target = 0; old.fade = 0; try { old.audio.volume = 0; old.audio.pause(); } catch (e) {} } delete trk[m]; }
    const d = MOODS[m], bus = ctx.createGain(), wet = ctx.createGain(), now = ctx.currentTime;
    bus.gain.value = 0; bus.connect(master); wet.gain.value = d.rev; wet.connect(bus); bus.gain.setTargetAtTime(1, now + .05, FADE);
    const tr = trk[m] = { bus, wet, o: { d: bus, w: ctx.createGain() }, next: now + .3, cyc: (trk[m] ? trk[m].cyc : 0), audio: null, fade: 0, target: 1 };
    tr.o.w.gain.value = d.rev; tr.o.w.connect(conv);
    if (d.src) realPlay(tr, d);
    cur = m; label();
  }
  function deactivate(m) {
    const tr = trk[m]; if (!tr) return; const now = ctx.currentTime;
    tr.bus.gain.setTargetAtTime(0, now, FADE * .6);
    if (tr.audio) tr.target = 0;
    setTimeout(() => { try { tr.bus.disconnect(); tr.o.w.disconnect(); } catch (e) {} if (tr.audio) { try { tr.audio.pause(); } catch (e) {} } if (trk[m] === tr) delete trk[m]; }, 6500);
  }
  function setMood(m) {
    if (!MOODS[m]) return; want = m; if (!playing || !ctx || m === cur) return;
    if (cur) deactivate(cur); const keep = trk[m] && trk[m].cyc; activate(m); if (keep) trk[m].cyc = keep;
  }
  function pump() {
    if (!playing || !ctx || ctx.state !== 'running' || !cur) return;
    const tr = trk[cur]; if (!tr || tr.audio) return;
    if (tr.next - ctx.currentTime < 8) tr.next = MOODS[cur].make(tr.o, Math.max(tr.next, ctx.currentTime + .2), tr.cyc++);
  }
  function start() {
    if (playing) return; if (!ctx) build();
    playing = true; const go = () => { master.gain.setTargetAtTime(level(), ctx.currentTime, .5); if (cur !== want) { if (cur) deactivate(cur); activate(want); } const tr = trk[cur]; if (tr && tr.audio) { tr.target = 1; if (tr.audio.paused) { const p = tr.audio.play(); if (p && p.catch) p.catch(() => {}); } } pump(); label(); };
    try { const p = ctx.resume(); if (p && p.then) p.then(go, () => { playing = false; label(); }); else go(); } catch (e) { go(); }
    label();
  }
  function pause() {
    if (!ctx) return; playing = false; master.gain.setTargetAtTime(0, ctx.currentTime, .25);
    for (const m in trk) if (trk[m].audio) trk[m].target = 0;
    setTimeout(() => { if (!playing && ctx) ctx.suspend(); }, 900); label();
  }

  /* ═════ القسم الحالي → المزاج ═════ */
  let cand = null, candN = 0;
  function detect() {
    let m = DEFAULT_MOOD;
    const L = window.MATHAFI && window.MATHAFI.listener;
    if (document.getElementById('stage')) { if (L) m = L.inspect ? DETAIL_MOOD : (ROOM_MOOD[L.room] || DEFAULT_MOOD); }
    else if (document.querySelector('.sheet:not([hidden])')) m = DETAIL_MOOD;
    else { const y = innerHeight * .4; Object.keys(SECTION_MOOD).forEach(id => { const e = document.getElementById(id); if (e && e.getBoundingClientRect().top <= y) m = SECTION_MOOD[id]; }); }
    if (m === cand) candN++; else { cand = m; candN = 1; }
    if (candN >= 2 && m !== want) setMood(m);                // لازم يثبت ~0.8ث (ما نتبدلوش مع كل سكرول)
    if (candN >= 2 && !playing) want = m;
  }
  setInterval(detect, 400);

  /* ═════ الواجهة: ▶/⏸ + اسم القسم + مستوى الصوت ═════ */
  const css = document.createElement('style');
  css.textContent = '.mm-music{display:inline-flex;align-items:center;gap:.55rem;padding:.35rem .8rem .35rem .4rem;border-radius:999px;border:1.5px solid #D4AF37;background:rgba(20,14,10,.78);backdrop-filter:blur(8px);color:#E8C766;font:700 .85rem Cairo,system-ui,sans-serif;direction:ltr;box-shadow:0 6px 22px rgba(0,0,0,.35)}'
    + '.mm-music.mm-float{position:fixed;left:16px;bottom:16px;z-index:850}'
    + '.mm-play{width:34px;height:34px;border-radius:50%;border:0;background:linear-gradient(135deg,#E8C766,#D4AF37);color:#2a1a0e;font-size:.95rem;line-height:1;cursor:pointer;display:grid;place-items:center;flex:none}'
    + '.mm-play:focus-visible,.mm-vol:focus-visible,.mm-info:focus-visible{outline:2px solid #fff;outline-offset:2px}'
    + '.mm-name{min-width:4.2rem;max-width:9rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;direction:rtl;text-align:center}'
    + '.mm-info{width:22px;height:22px;border-radius:50%;border:1px solid rgba(212,175,55,.55);background:transparent;color:#E8C766;font:700 .78rem/1 Cairo,sans-serif;display:grid;place-items:center;flex:none;padding:0;opacity:.85}'
    + '.mm-info:hover{opacity:1;background:rgba(212,175,55,.14)}'
    + '.mm-vol{width:72px;accent-color:#D4AF37;cursor:pointer}'
    + '.mm-credits{position:fixed;left:16px;bottom:70px;z-index:860;width:min(360px,calc(100vw - 32px));max-height:62vh;overflow:auto;padding:.9rem 1rem 1rem;border-radius:12px;border:1.5px solid #D4AF37;background:rgba(16,11,7,.96);backdrop-filter:blur(10px);color:#EDE4D5;font:400 .78rem/1.6 Cairo,system-ui,sans-serif;box-shadow:0 18px 44px rgba(0,0,0,.55);direction:rtl;text-align:right}'
    + '.mm-credits[hidden]{display:none}'
    + '.mm-credits b{color:#E8C766;font-weight:700}'
    + '.mm-c-head{display:flex;align-items:center;justify-content:space-between;gap:.6rem;margin-bottom:.4rem;font-size:.86rem}'
    + '.mm-c-x{border:0;background:transparent;color:#A6957E;font-size:.9rem;line-height:1;padding:.2rem}'
    + '.mm-c-note{margin:0 0 .6rem;color:#A6957E;font-size:.72rem;line-height:1.55}'
    + '.mm-credits ul{margin:0 0 .6rem;padding:0;list-style:none;display:grid;gap:.55rem}'
    + '.mm-credits li{display:grid;gap:.1rem;padding-bottom:.5rem;border-bottom:1px solid rgba(201,164,92,.18)}'
    + '.mm-credits li span{color:#C8BCA8;font-size:.73rem}'
    + '.mm-credits bdi{unicode-bidi:isolate}' + '.mm-credits a{color:#E8C766;text-decoration:underline;text-underline-offset:2px}'
    + '.mm-c-more{display:inline-block;margin-top:.1rem;font-weight:700}'
    + '@media(max-width:560px){.mm-music.mm-float{left:10px;bottom:10px}.mm-vol{width:56px}.mm-name{max-width:5.5rem}.mm-credits{left:10px;bottom:62px;width:calc(100vw - 20px)}}';
  document.head.appendChild(css);
  const box = document.createElement('div'), pb = document.createElement('button'), nm = document.createElement('span'), vr = document.createElement('input'), info = document.createElement('button');
  box.className = 'mm-music'; box.setAttribute('role', 'group'); pb.className = 'mm-play'; pb.type = 'button'; nm.className = 'mm-name'; nm.setAttribute('aria-live', 'polite');
  vr.className = 'mm-vol'; vr.type = 'range'; vr.min = 0; vr.max = 100; vr.step = 1; vr.value = Math.round(vol * 100);
  info.className = 'mm-info'; info.type = 'button'; info.textContent = 'i';
  box.append(pb, nm, info, vr);
  const tools = document.querySelector('.tools'); if (tools) tools.appendChild(box); else { box.classList.add('mm-float'); document.body.appendChild(box); }
  const isFr = () => document.documentElement.lang === 'fr';
  function label() {
    const on = playing || (wantOn && !ctx), d = MOODS[cur || want];
    pb.textContent = playing ? '⏸' : '▶'; pb.setAttribute('aria-pressed', String(playing));
    pb.setAttribute('aria-label', isFr() ? (playing ? 'Mettre la musique en pause' : 'Lancer la musique') : (playing ? 'إيقاف الموسيقى' : 'تشغيل الموسيقى'));
    nm.textContent = playing ? (isFr() ? d.fr : d.ar) : (isFr() ? 'Musique' : 'موسيقى');
    vr.setAttribute('aria-label', isFr() ? 'Volume' : 'مستوى الصوت'); box.setAttribute('aria-label', isFr() ? 'Musique d’ambiance' : 'موسيقى المتحف');
    info.setAttribute('aria-label', isFr() ? 'Crédits musicaux' : 'حقوق الموسيقى');
    void on;
  }
  pb.addEventListener('click', e => { e.stopPropagation(); if (playing) { wantOn = false; lsSet(KEY, 'off'); pause(); } else { wantOn = true; lsSet(KEY, 'off'); start(); } });
  vr.addEventListener('input', () => { vol = vr.value / 100; lsSet(KEYV, String(vol)); if (ctx && playing) master.gain.setTargetAtTime(level(), ctx.currentTime, .08); });
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => box.addEventListener(ev, e => e.stopPropagation(), { passive: true }));

  /* ═════ الحقوق: زر ⓘ + لوحة + صفحة music-credits.html ═════ */
  const panel = document.createElement('div');
  panel.className = 'mm-credits'; panel.hidden = true; panel.setAttribute('role', 'dialog');
  document.body.appendChild(panel);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function creditsHTML() {
    const fr = isFr();
    const rows = Object.keys(MOODS).filter(k => MOODS[k].credit).map(k => {
      const d = MOODS[k], c = d.credit;
      return '<li><b>' + esc(fr ? d.fr : d.ar) + '</b>'
        + '<span>' + esc(fr ? c.fr : c.ar) + '</span>'
        + '<span><bdi>' + esc(c.by) + '</bdi> · <a href="' + esc(c.licUrl) + '" target="_blank" rel="noopener"><bdi>' + esc(c.lic) + '</bdi></a></span>'
        + '<span><a href="' + esc(c.url) + '" target="_blank" rel="noopener">' + (fr ? 'Source' : 'المصدر') + '</a></span></li>';
    }).join('');
    return '<div class="mm-c-head"><b>' + (fr ? 'Musique et crédits' : 'الموسيقى والحقوق') + '</b>'
      + '<button type="button" class="mm-c-x" aria-label="' + (fr ? 'Fermer' : 'سد') + '">✕</button></div>'
      + '<p class="mm-c-note">' + (fr ? 'Enregistrements réels, extraits et bouclés. Licences libres, crédits ci-dessous.' : 'تسجيلات حقيقية، مقتطفات مُدوَّرة. رخص حرة، والحقوق تحت.') + '</p>'
      + '<ul>' + rows + '</ul>'
      + '<a class="mm-c-more" href="music-credits.html">' + (fr ? 'Page des crédits' : 'صفحة الحقوق') + '</a>';
  }
  function closeCredits() { panel.hidden = true; info.setAttribute('aria-expanded', 'false'); }
  function openCredits() {
    panel.innerHTML = creditsHTML(); panel.hidden = false; info.setAttribute('aria-expanded', 'true');
    const x = panel.querySelector('.mm-c-x'); if (x) x.addEventListener('click', closeCredits);
  }
  info.setAttribute('aria-expanded', 'false');
  info.addEventListener('click', e => { e.stopPropagation(); if (panel.hidden) openCredits(); else closeCredits(); });
  panel.addEventListener('pointerdown', e => e.stopPropagation());
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) closeCredits(); });
  document.addEventListener('pointerdown', e => { if (!panel.hidden && !panel.contains(e.target) && !box.contains(e.target)) closeCredits(); });
  new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  /* لوحة المتصفح منعات play() (نادرًا بعد أول لمسة) → كترجع مع أول لمسة */
  document.addEventListener('pointerdown', () => {
    if (!playing) return; const tr = trk[cur];
    if (tr && tr.audio && tr.audio.paused && !document.hidden) { const p = tr.audio.play(); if (p && p.catch) p.catch(() => {}); }
  }, { passive: true });

  document.addEventListener('visibilitychange', () => { if (!ctx || !playing) return; const tr = trk[cur]; if (document.hidden) { if (tr && tr.audio) { try { tr.audio.pause(); } catch (e) {} } ctx.suspend(); } else { if (tr && tr.audio && tr.audio.paused) { const p = tr.audio.play(); if (p && p.catch) p.catch(() => {}); } ctx.resume(); } });

  label();
  window.MathafiMusic = { setMood, start, pause, moods: Object.keys(MOODS), get mood() { return cur || want; }, get playing() { return playing; } };
})();
