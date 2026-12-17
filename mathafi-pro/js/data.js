/* ===== بيانات مشتركة بين الموقع والجولة 3D (غادي تتعوض بـ Supabase من بعد) ===== */
window.MATHAFI = window.MATHAFI || {};
(function (M) {
  'use strict';
  /* Piece of the day: add isToday:true or date:'YYYY-MM-DD' to a piece (2+ pieces rotate).
     Optional per piece: model:'models/name.glb', material, inv. */
  M.TODAY_SECONDS = 45;   // 30–60
  M.CATEGORIES = {
    photos: 'الصور القديمة', crafts: 'الصناعة التقليدية', clothes: 'الألبسة',
    manuscripts: 'المخطوطات', jewelry: 'الحلي التقليدية', historic: 'القطع التاريخية'
  };

  /* type = طريقة العرض فـ 3D: teapot | disc | tray | picture */
  M.ARTIFACTS = [
    { id:'a1', type:'teapot', category:'crafts', title:'إبريق فضي مغربي', region:'فاس', era:19, eraLabel:'القرن 19', origin:'ورشات الصاغة، فاس',
      img:'assets/hero-teapot.png', forSale:false, hero:true, fr:{ title:"Théière en argent marocaine", era:"XIXe siècle", origin:"Ateliers d’orfèvres, Fès", region:"Fès", story:"Façonnée par les orfèvres de Fès, cette théière servait lors des grandes réceptions familiales. Ses gravures racontent les symboles de l’hospitalité marocaine." },
      story:'صيغ هاد الإبريق عند صاغة فاس، وكان كيتقدم فـ مجالس الشاي ديال العائلات الكبيرة. النقوش المحفورة على بطنو كتحكي رموز الضيافة المغربية، والسلسلة الصغيرة كتربط الغطاء بالمقبض.' },
    { id:'a2', type:'disc', category:'historic', title:'طبق خزفي أزرق', region:'فاس', era:18, eraLabel:'القرن 18', origin:'قرية الفخارين، فاس',
      img:'assets/piece-of-day.jpg', forSale:false, hero:true, material:'خزف مطلي', condition:'جيدة جدًا', fr:{ material:"Céramique émaillée", condition:"Très bon état", title:"Plat en céramique bleue", era:"XVIIIe siècle", origin:"Quartier des potiers, Fès", region:"Fès", story:"Plat peint à la main au cobalt bleu de Fès, orné d’une étoile à huit branches. Il a traversé quatre générations de la même famille." },
      story:'طبق مرسوم باليد بالكوبالت الأزرق الفاسي، تتوسطو نجمة ثمانية كتحيط بيها أوراق نباتية متشابكة. حافظات عليه أربعة أجيال من نفس العائلة وبقات ألوانو كما هي.' },
    { id:'m1', type:'tray', category:'crafts', title:'صينية نحاسية', region:'مراكش', era:20, eraLabel:'بداية القرن 20', origin:'سوق النحاسين، مراكش',
      img:'assets/market-tray.jpg', forSale:true, price:1200, seller:'محمد — مراكش', hero:false, fr:{ title:"Plateau en cuivre", era:"Début XXe siècle", origin:"Souk des dinandiers, Marrakech", region:"Marrakech", story:"Plateau de cuivre doré aux motifs végétaux finement ciselés, utilisé pour servir le thé lors des mariages." },
      story:'صينية نحاسية مذهبة بنقوش نباتية دقيقة ومقبضين مزخرفين، كانت كتستعمل لتقديم الشاي فـ الأعراس والمناسبات.' },
    { id:'m2', type:'picture', category:'manuscripts', title:'مخطوطة نادرة', region:'فاس', era:17, eraLabel:'القرن 17', origin:'خزانة القرويين، فاس',
      img:'assets/market-manuscript.jpg', forSale:true, price:3500, seller:'خزانة الأمين — فاس', hero:true, fr:{ title:"Manuscrit rare", era:"XVIIe siècle", origin:"Bibliothèque Al Quaraouiyine, Fès", region:"Fès", story:"Manuscrit en écriture maghrébine avec marges enluminées, posé sur un rehal en bois. Très bien conservé." },
      story:'مخطوطة بخط مغربي أصيل وحواشي مذهبة، موضوعة على كرسي خشبي تقليدي. محفوظة فـ حالة جيدة وكتحمل ختم مالكها القديم.' },
    { id:'m3', museum:'c2', type:'picture', category:'jewelry', title:'علبة مجوهرات', region:'الصويرة', era:19, eraLabel:'القرن 19', origin:'الصويرة',
      img:'assets/market-jewelbox.jpg', forSale:true, price:850, seller:'سلمى — الصويرة', hero:true, fr:{ title:"Coffret à bijoux", era:"XIXe siècle", origin:"Essaouira", region:"Essaouira", story:"Coffret serti de pierres rouges et vertes et de filigrane doré, qui abritait les bijoux de la mariée." },
      story:'علبة مرصعة بأحجار حمراء وخضراء وخيوط ذهبية، كانت كتحفظ حلي العروس. القفل الأصلي ما زال خدام.' },
    { id:'p1', type:'picture', category:'photos', title:'صور باب بوجلود', region:'فاس', era:20, eraLabel:'أوائل القرن 20', origin:'فاس العتيقة',
      img:'assets/coll-photos.jpg', forSale:false, hero:false, fr:{ title:"Photos de Bab Bou Jeloud", era:"Début XXe siècle", origin:"Médina de Fès", region:"Fès", story:"Photographies anciennes des portes et ruelles de Fès : charrettes, marchands et passants en djellaba blanche." },
      story:'مجموعة صور فوتوغرافية قديمة لأبواب فاس وأزقتها، فيها عربات وتجار ومارة بجلابيب بيضاء. وثيقة بصرية على حياة المدينة قبل قرن.' },
    { id:'p2', museum:'c3', type:'picture', category:'jewelry', title:'حلي أمازيغية بالعنبر والمرجان', region:'مراكش', era:19, eraLabel:'القرن 19', origin:'الأطلس',
      img:'assets/coll-jewelry.jpg', forSale:true, price:4200, seller:'تعاونية الأطلس', hero:false, fr:{ title:"Bijoux amazighes ambre et corail", era:"XIXe siècle", origin:"Atlas", region:"Marrakech", story:"Bracelets, bagues et fibule en argent ciselé, sertis d’ambre et de corail : la richesse de la famille." },
      story:'أساور وخواتم وفيبولا (خلالة) من الفضة المنقوشة بأحجار العنبر والمرجان، كانت كتلبسها النساء فـ المناسبات وكتعتبر ثروة العائلة.' },
    { id:'p3', type:'picture', category:'historic', title:'أسطرلاب نحاسي', region:'الرباط', era:17, eraLabel:'القرن 17', origin:'العالم الأندلسي المغربي',
      img:'assets/room-3.jpg', forSale:false, hero:false, fr:{ title:"Astrolabe en laiton", era:"XVIIe siècle", origin:"Monde andalou-maghrébin", region:"Rabat", story:"Astrolabe servant à déterminer les heures de prière et les directions, posé près d’une boussole et d’une sphère armillaire." },
      story:'أسطرلاب كان كيستعمل لتحديد أوقات الصلاة والاتجاهات الفلكية، موضوع بجانب بوصلة وكرة فلكية فـ ركن مجمّع.' },
    { id:'p4', type:'picture', category:'clothes', title:'أقمشة وزرابي تقليدية', region:'طنجة', era:19, eraLabel:'القرن 19', origin:'شمال المغرب',
      img:'assets/coll-clothes.jpg', forSale:true, price:2100, seller:'دار الحرير — طنجة', hero:false, fr:{ title:"Tissus et tapis traditionnels", era:"XIXe siècle", origin:"Nord du Maroc", region:"Tanger", story:"Étoffes tissées main et tapis pliés sur des étagères de bois, en laine et soie aux motifs géométriques." },
      story:'أقمشة منسوجة يدويًا وزرابي مطوية على رفوف خشبية، من الصوف والحرير، بألوان طبيعية وزخارف هندسية.' },
    { id:'p5', type:'picture', category:'photos', title:'معلّم النحاس فـ الورشة', region:'فاس', era:20, eraLabel:'القرن 20', origin:'حي الصفارين، فاس',
      img:'assets/coll-crafts.jpg', forSale:false, hero:false, fr:{ title:"Maître dinandier à l’atelier", era:"XXe siècle", origin:"Quartier des Saffarine, Fès", region:"Fès", story:"Un maître cuivrier martèle un plateau sur l’enclume, avec les mêmes outils que son grand-père." },
      story:'لحظة من ورشة نحاس: المعلم كيطرق الصينية على السندان بنفس العدة اللي كان كيخدم بيها جدو.' },
    { id:'t2', museum:'c1', type:'picture', category:'clothes', title:'خزانة الزرابي', region:'فاس', era:19, eraLabel:'القرن 19', origin:'بيت فاسي عتيق',
      img:'assets/room-1.jpg', forSale:false, hero:false, fr:{ title:"Armoire aux tapis", era:"XIXe siècle", origin:"Maison fassie ancienne", region:"Fès", story:"Salle d’un musée personnel : étagères de tapis, cuivres et céramiques, et un fauteuil en cuir." },
      story:'غرفة فـ متحف شخصي فيها رفوف مليانة بالزرابي والأواني النحاسية والخزفية، وكرسي جلدي للاستراحة.' },
    { id:'x1', type:'picture', category:'manuscripts', title:'رفوف الخزانة', region:'فاس', era:19, eraLabel:'القرن 19', origin:'دار قديمة، فاس',
      img:'assets/room-2.jpg', forSale:false, hero:false, fr:{ title:"Étagères de la bibliothèque", era:"XIXe siècle", origin:"Ancienne demeure, Fès", region:"Fès", story:"Coin de bibliothèque décoré de zellige, avec céramiques, lampes et manuscrits exposés sur des étagères en bois." },
      story:'ركن خزانة بقاعة مزينة بالزليج، فيها أواني خزفية ومصابيح ومخطوطات معروضة على رفوف خشبية.' }
  ];

  /* أقسام المتحف 3D (ترتيبها فـ الممر) */
  M.SECTIONS = [
    { key:'jewelry', fr:'Bijoux traditionnels',     name:'الحلي التقليدية', items:['p2','m3'] },
    { key:'clothes', fr:'Vêtements',     name:'الألبسة',          items:['p4','t2'] },
    { key:'manuscripts', fr:'Manuscrits', name:'المخطوطات',        items:['m2','x1'] },
    { key:'crafts', fr:'Artisanat',      name:'الصناعة التقليدية', items:['a1','m1'] },
    { key:'historic', fr:'Pièces historiques',    name:'القطع التاريخية',   items:['a2','p3'] },
    { key:'photos', fr:'Photos anciennes',      name:'الصور القديمة',     items:['p1','p5'] }
  ];

  M.REGIONS = { tanger:'طنجة', rabat:'الرباط', fes:'فاس', marrakech:'مراكش', essaouira:'الصويرة', dakhla:'الداخلة' };

  /* متاحف المجتمع (كتبان فـ الصفحة الرئيسية، وأرقام الـ hero كتتحسب منها).
     غادي تتعوض بـ Supabase من بعد. */
  M.COMMUNITY = [
    { id:'c1', name:'متحف الحاج إدريس', fr:'Musée du Hadj Idriss', region:'فاس',     extra:47, cover:'assets/room-1.jpg', avatar:'assets/user-1.jpg' },
    { id:'c2', name:'خزانة سلمى',        fr:'Le cabinet de Salma',  region:'الصويرة', extra:30, cover:'assets/room-2.jpg', avatar:'assets/user-2.jpg' },
    { id:'c3', name:'ذاكرة الأطلس',      fr:'Mémoire de l’Atlas',   region:'ميدلت',   extra:66, cover:'assets/room-3.jpg', avatar:'assets/user-3.jpg' }
  ];
  /* متحف المجتمع: القطع ديالو = القطع اللي فيها museum:'<id>' + extra (قطع إضافية ما مدخلاش بعد فـ M.ARTIFACTS) */
  M.museumItems = id => M.ARTIFACTS.filter(a => a.museum === id);
  M.museumCount = c => M.museumItems(c.id).length + (c.extra || 0);
  M.byId = id => M.ARTIFACTS.find(a => a.id === id);

  /* ───── توحيد + تحقق (باش المقالات الحقيقية ديالك تخدم بلا مشاكل) ─────
     1) قطعة بلا type كتولي 'picture'.
     2) كل قطعة ما كاينة فـ حتى قسم كتتزاد أوتوماتيكيا للقسم اللي key ديالو = category (باش تبان فـ الجولة 3D).
     3) M.validate() كيطبع تحذيرات فـ console إلا كان شي حقل ناقص أو id مكرر. */
  M.ARTIFACTS.forEach(a => { a.type = a.type || 'picture'; });
  (function () {
    const inSec = new Set(); M.SECTIONS.forEach(s => s.items.forEach(i => inSec.add(i)));
    M.ARTIFACTS.forEach(a => { const s = !inSec.has(a.id) && M.SECTIONS.find(x => x.key === a.category); if (s) { s.items.push(a.id); inSec.add(a.id); } });
  })();
  M.validate = function () {
    const ids = new Set(), w = [], mus = new Set((M.COMMUNITY || []).map(c => c.id));
    M.ARTIFACTS.forEach(a => {
      ['id', 'title', 'category', 'region', 'eraLabel', 'img', 'story'].forEach(k => { if (!a[k]) w.push(`${a.id || '?'}: حقل ناقص «${k}»`); });
      if (ids.has(a.id)) w.push(`id مكرر: ${a.id}`); ids.add(a.id);
      if (a.category && !M.CATEGORIES[a.category]) w.push(`${a.id}: category غير معروفة «${a.category}»`);
      if (a.museum && !mus.has(a.museum)) w.push(`${a.id}: museum غير موجود «${a.museum}»`);
      if (a.forSale && !(a.price > 0)) w.push(`${a.id}: forSale بلا price`);
      if (!a.fr) w.push(`${a.id}: ما عندهاش ترجمة fr`);
    });
    w.forEach(x => console.warn('[mathafi data] ' + x)); return w;
  };
  M.validate();
})(window.MATHAFI);
