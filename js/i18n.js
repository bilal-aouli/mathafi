/* ═══════════════════════════════════════════════════════════
   متحفي — i18n.js : ترجمة AR ↔ FR لكل محتوى الصفحة الرئيسية.
   - القاموس FR كيتفتّح بالنص العربي الأصلي (المفتاح = النص بالعربية).
   - M.i18n.apply(lang) كيدوز على كل DOM (نصوص + alt/placeholder/aria-label/title/meta)
     وكيحفظ الأصل العربي، باش الرجوع لـ AR يكون مضبوط.
   - العناصر اللي محتواها كيتبنى بالـ JS (catalogue، dashboard…) عليها data-dyn
     وكيترجموها app.js بنفسو بـ T().
   - لإضافة ترجمة: زيد سطر فـ FR. لعنصر خاص: data-fr="Texte".
   ═══════════════════════════════════════════════════════════ */
window.MATHAFI = window.MATHAFI || {};
(function (M) {
  'use strict';
  const FR = {
    /* head */
    'متحفي — كل قطعة عندها حكاية': 'Mathafi — Chaque pièce a une histoire',
    'متحفي: متحف رقمي مغربي لاكتشاف التراث، التجوّل في معارض ثلاثية الأبعاد، إنشاء متحفك الخاص وتبادل القطع الحرفية.': 'Mathafi : un musée numérique marocain pour découvrir le patrimoine, visiter des expositions en 3D, créer votre propre musée et échanger des pièces artisanales.',
    'متحفي — MATHAFI': 'Mathafi — Musée numérique marocain',
    /* navbar */
    'العلم المغربي': 'Drapeau du Maroc',
    'مقدمة متحفي': 'Introduction de Mathafi',
    'متحف رقمي مغربي': 'Musée numérique marocain',
    'متحفي': 'Mathafi',
    'كل قطعة عندها حكاية… وكل واحد عندو متحف': 'Chaque pièce a une histoire… et chacun a son musée',
    'ادخل المتحف': 'Entrer dans le musée',
    'تخطَّ ›': 'Passer ›',
    'تخطَّ إلى المحتوى': 'Aller au contenu',
    'متحفي - الرئيسية': 'Mathafi – Accueil',
    'التنقل الرئيسي': 'Navigation principale',
    'اكتشف المتحف': 'Explorer le musée',
    'الترتيب': 'Trier', 'الافتراضي': 'Par défaut', 'الأحدث': 'Plus récentes',
    'السعر: من الأقل': 'Prix croissant', 'السعر: من الأعلى': 'Prix décroissant', 'الاسم': 'Nom',
    'الفئات': 'Catégories', 'الكل': 'Tout', 'للبيع': 'À vendre',
    '7 قاعات ثلاثية الأبعاد': '7 salles en 3D',
    'موسيقى مغربية أصلية': 'Musique marocaine authentique',
    'بالعربية والفرنسية': 'En arabe et en français',
    'مميزات المتحف': 'Atouts du musée',
    'اكتشف المزيد': 'Découvrir la suite',
    'الرجوع للأعلى': 'Retour en haut',
    'سوق التحف': 'Marché des antiquités',
    'المتاحف الشخصية': 'Musées personnels',
    'المجموعات': 'Collections',
    'التراث من كل جهة': 'Le patrimoine de chaque région',
    'اللعبة': 'Le jeu',
    'بحث': 'Rechercher',
    'ابحث عن قطعة…': 'Rechercher une pièce…',
    'تغيير اللغة': 'Changer de langue',
    'تبديل الوضع': 'Changer de thème',
    'المفضلة': 'Favoris',
    'دخول': 'Connexion',
    'أنشئ متحفي': 'Créer mon musée',
    'القائمة': 'Menu',
    /* hero */
    'كل قطعة عندها حكاية…': 'Chaque pièce a une histoire…',
    'وكل واحد عندو متحف': 'et chacun a son musée',
    'اكتشف التراث المغربي في قاعات ثلاثية الأبعاد، وثّق قطعك الخاصة، وشارك ذاكرتك مع العالم.': 'Découvrez le patrimoine marocain dans des salles en 3D, documentez vos propres pièces et partagez votre mémoire avec le monde.',
    'أرقام المنصة': 'Chiffres de la plateforme',
    'قطعة موثّقة': 'pièces documentées',
    'متحف شخصي': 'musées personnels',
    'جهة': 'régions',
    'إبريق فضي مغربي منقوش': 'Théière marocaine en argent ciselé',
    'بطاقة القطعة': 'Fiche de la pièce',
    'إبريق فضي مغربي': 'Théière en argent marocaine',
    'اكتشف القصة': 'Découvrir l’histoire',
    /* قطعة اليوم */
    'طبق خزفي أزرق من فاس': 'Plat en céramique bleue de Fès',
    'قطعة اليوم': 'Pièce du jour',
    'اختيار القيّمين': 'Choix des conservateurs',
    'طبق خزفي أزرق من ورشات فاس، رُسمت زخارفه يدويًا بالكوبالت، وتتوسطه نجمة ثمانية تحيط بها أوراق نباتية متشابكة. حافظت عليه أربعة أجيال من نفس العائلة.': 'Plat en céramique bleue des ateliers de Fès, au décor peint à la main au cobalt, orné en son centre d’une étoile à huit branches entourée de feuillages entrelacés. Il a traversé quatre générations de la même famille.',
    'الأصل': 'Origine',
    'الحقبة': 'Époque',
    'المادة': 'Matière',
    'خزف مطلي': 'Céramique émaillée',
    'الحالة': 'État',
    'جيدة جدًا': 'Très bon état',
    'اكتشف المزيد': 'En savoir plus',
    '♡ أضف للمفضلة': '♡ Ajouter aux favoris',
    '♥ فـ المفضلة': '♥ Dans mes favoris',
    /* tour */
    'ابدأ الجولة الافتراضية': 'Commencer la visite virtuelle',
    'ممر المتحف الرقمي': 'Couloir du musée numérique',
    'تجربة غامرة': 'Expérience immersive',
    'تجوّل داخل المتحف': 'Parcourez le musée',
    'اكتشف أروقة متحفنا الرقمي: قاعات، واجهات زجاجية مضيئة، وقطع تدور أمامك. تنقّل بالسكرول أو باللمس، واقترب من أي قطعة لتسمع حكايتها.': 'Découvrez les galeries de notre musée numérique : salles, vitrines lumineuses et pièces qui tournent devant vous. Naviguez au défilement ou au toucher et approchez-vous d’une pièce pour écouter son histoire.',
    'عرض 360° لكل قطعة مع بطاقة تاريخية': 'Vue à 360° de chaque pièce avec fiche historique',
    'يعمل على الهاتف والحاسوب': 'Fonctionne sur mobile et sur ordinateur',
    /* جولة مشتركة */
    'مع الأصدقاء': 'Avec des amis',
    'جولة مشتركة مع أصدقائك': 'Visite partagée avec vos amis',
    'اختر شخصيتك، أنشئ جولة، وابعث الرابط لصديقك لتزورا المتحف معًا في نفس الوقت وتريا بعضكما داخل القاعات.': 'Choisissez votre personnage, créez une visite et envoyez le lien à un ami pour visiter le musée ensemble, en même temps, et vous voir dans les salles.',
    'لا حاجة لحساب: الرابط وحده يكفي.': 'Aucun compte nécessaire : le lien suffit.',
    'اختر شخصيتك': 'Choisissez votre personnage',
    'رجل': 'Homme', 'امرأة': 'Femme',
    'سويتر أخضر غامق': 'Pull vert foncé', 'توب عنابي وشعر طويل': 'Haut bordeaux, cheveux longs',
    'اسمك في الجولة': 'Votre nom dans la visite',
    'مثال: خديجة': 'Exemple : Khadija',
    'أنشئ جولة مشتركة': 'Créer une visite partagée',
    'رمز الجولة:': 'Code de la visite :',
    'رابط الدعوة': 'Lien d’invitation',
    'نسخ الرابط': 'Copier le lien', 'مشاركة': 'Partager', 'ادخل الجولة': 'Entrer dans la visite',
    'عندك رمز أو رابط؟': 'Vous avez un code ou un lien ?',
    'انضم للجولة': 'Rejoindre la visite',
    /* collections */
    'اكتشف المجموعات': 'Découvrir les collections',
    'عرض جميع المجموعات ←': 'Voir toutes les collections →',
    'الصور القديمة': 'Photos anciennes',
    'الصناعة التقليدية': 'Artisanat traditionnel',
    'الألبسة': 'Vêtements',
    'المخطوطات': 'Manuscrits',
    'الحلي التقليدية': 'Bijoux traditionnels',
    'القطع التاريخية': 'Pièces historiques',
    /* community */
    'متاحف من المجتمع': 'Musées de la communauté',
    'متحفي الخاص ←': 'Mon musée →',
    'متحفي الخاص': 'Mon musée',
    /* market */
    'قطع تستحق حكاية جديدة': 'Des pièces qui méritent une nouvelle histoire',
    'عرض السوق ←': 'Voir le marché →',
    'صينية نحاسية، 1200 درهم': 'Plateau en cuivre, 1 200 MAD',
    'صينية نحاسية': 'Plateau en cuivre',
    'مخطوطة نادرة، 3500 درهم': 'Manuscrit rare, 3 500 MAD',
    'مخطوطة نادرة': 'Manuscrit rare',
    'علبة مجوهرات، 850 درهم': 'Coffret à bijoux, 850 MAD',
    'علبة مجوهرات': 'Coffret à bijoux',
    'أضف للمفضلة': 'Ajouter aux favoris',
    /* map */
    'خريطة التراث': 'Carte du patrimoine',
    'من الريف إلى الصحراء، لكل جهة قطعها وحكاياتها. اضغط على مدينة لتصفّح ما يحفظه أهلها.': 'Du Rif au Sahara, chaque région a ses pièces et ses histoires. Cliquez sur une ville pour parcourir ce que ses habitants préservent.',
    'اختر جهة من الخريطة': 'Choisissez une région sur la carte',
    'استكشف الخريطة': 'Explorer la carte',
    'خريطة المغرب': 'Carte du Maroc',
    'طنجة': 'Tanger', 'الرباط': 'Rabat', 'فاس': 'Fès', 'مراكش': 'Marrakech', 'الصويرة': 'Essaouira', 'الداخلة': 'Dakhla', 'ميدلت': 'Midelt',
    /* CTA + footer */
    'أنشئ متحفك اليوم': 'Créez votre musée aujourd’hui',
    'ابدأ بقطعة واحدة، وخلّي حكايتها توصل لكل من يهمّه التراث.': 'Commencez par une seule pièce et laissez son histoire parvenir à tous ceux que le patrimoine passionne.',
    'ابدأ الآن': 'Commencer maintenant',
    'منصة مغربية لحفظ التراث ومشاركته عبر متاحف رقمية شخصية وتجارب ثلاثية الأبعاد.': 'Une plateforme marocaine pour préserver et partager le patrimoine grâce à des musées numériques personnels et des expériences 3D.',
    'روابط سريعة': 'Liens rapides',
    'الجولة الافتراضية': 'Visite virtuelle',
    'معلومات': 'Informations',
    'عن متحفي': 'À propos de Mathafi',
    'اتصل بنا': 'Nous contacter',
    'الشروط والخصوصية': 'Conditions et confidentialité',
    'النشرة البريدية': 'Newsletter',
    'البريد الإلكتروني': 'E-mail',
    'بريدك الإلكتروني': 'Votre e-mail',
    'اشترك': 'S’abonner',
    '© 2026 متحفي — MATHAFI. جميع الحقوق محفوظة.': '© 2026 Mathafi — MATHAFI. Tous droits réservés.',
    'الموسيقى والحقوق': 'Musique et crédits',
    /* modals */
    'إغلاق': 'Fermer',
    'استكشف القطع': 'Explorer les pièces',
    'الفئة': 'Catégorie',
    'الكل': 'Tout',
    'الجهة': 'Région',
    'القرن 17': 'XVIIe siècle', 'القرن 18': 'XVIIIe siècle', 'القرن 19': 'XIXe siècle', 'القرن 20': 'XXe siècle',
    'غير محددة': 'Non datée',
    'للبيع فقط': 'À vendre uniquement',
    'إعادة ضبط': 'Réinitialiser',
    'أنشئ متحفك': 'Créez votre musée',
    'أضف قطعتك الأولى: صورة، عنوان وحكاية. تُحفظ على جهازك.': 'Ajoutez votre première pièce : une photo, un titre et une histoire. Elle est enregistrée sur votre appareil.',
    'صورة القطعة': 'Photo de la pièce',
    'معاينة الصورة': 'Aperçu de la photo',
    'عنوان القطعة': 'Titre de la pièce',
    'مثال: إبريق جدّي': 'Exemple : la théière de mon grand-père',
    'اختر…': 'Choisir…',
    'الحكاية': 'Histoire',
    'احكِ قصة هذه القطعة…': 'Racontez l’histoire de cette pièce…',
    'أضف إلى متحفي': 'Ajouter à mon musée',
    'فضائي الشخصي': 'Mon espace personnel',
    'أقسام الفضاء الشخصي': 'Sections de l’espace personnel',
    'عروضي': 'Mes annonces',
    'مفضلتي': 'Mes favoris',
    'إحصائيات': 'Statistiques',
    /* ── نصوص كتتبنى بالـ JS (app.js) ── */
    'متحف المستخدم': 'Musée personnel',
    'عضو متحفي': 'Membre de Mathafi',
    'البائع': 'Le vendeur',
    'تزادت للمفضلة ♥': 'Ajouté aux favoris ♥',
    'تحيدات من المفضلة': 'Retiré des favoris',
    'تزادت للسلة 🛒': 'Ajouté au panier 🛒',
    'هي أصلاً فـ السلة 🛒': 'Déjà dans le panier 🛒',
    'قريبًا ✦': 'Bientôt ✦',
    'دخّل سعر صحيح': 'Entrez un prix valide',
    'القطعة دابا معروضة للبيع': 'La pièce est maintenant en vente',
    'تزادت القطعة لمتحفك ✦': 'Pièce ajoutée à votre musée ✦',
    'شكرًا! تسجلتي فـ النشرة ✦': 'Merci ! Vous êtes inscrit(e) à la newsletter ✦',
    'اختار صورة (أقل من 12MB).': 'Choisissez une image (moins de 12 Mo).',
    'ما قدرناش نقراو هاد الصورة.': 'Impossible de lire cette image.',
    'عمّر كل الخانات (الحكاية 10 حروف على الأقل) وزيد صورة.': 'Remplissez tous les champs (histoire : 10 caractères minimum) et ajoutez une photo.',
    'الذاكرة ممتلئة. حيّد شي قطعة قديمة.': 'Mémoire pleine. Supprimez une ancienne pièce.',
    'ما لقينا حتى قطعة بهاد الفلاتر.': 'Aucune pièce ne correspond à ces filtres.',
    'بحث:': 'Recherche :',
    'الأصل:': 'Origine :',
    'البائع:': 'Vendeur :',
    '🛒 أضف للسلة': '🛒 Ajouter au panier',
    '💬 تواصل مع البائع': '💬 Contacter le vendeur',
    '🏛 شوفها فـ 3D': '🏛 La voir en 3D',
    '+ أضف قطعة': '+ Ajouter une pièce',
    'متحفك خاوي حتى دابا. زيد أول قطعة وكتب حكايتها.': 'Votre musée est encore vide. Ajoutez une première pièce et écrivez son histoire.',
    'ما عندك حتى عرض. من تاب «متحفي» حدد سعر لقطعة وكليكي «للبيع».': 'Vous n’avez aucune annonce. Dans l’onglet « Mon musée », fixez un prix pour une pièce et cliquez sur « Vendre ».',
    'ما زال ما زدتي حتى قطعة للمفضلة (♡).': 'Vous n’avez pas encore de favoris (♡).',
    'إلغاء العرض': 'Retirer l’annonce',
    'للبيع': 'Vendre',
    'حذف': 'Supprimer',
    'تأكيد الحذف؟': 'Confirmer la suppression ?',
    'السعر': 'Prix',
    'قطعة': 'pièces', 'عروض': 'annonces', 'مفضلة': 'favoris', 'مشاهدات': 'vues',
    'الإحصائيات غادي تبان ملي تزيد قطع.': 'Les statistiques apparaîtront quand vous aurez ajouté des pièces.',
    'تصفّح ←': 'Parcourir →'
  };
  const AR_RE = /[\u0600-\u06FF]/;
  const ATTRS = ['alt', 'aria-label', 'placeholder', 'title'];
  const split = s => { const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/); return [m[1], m[2], m[3]]; };

  function walk(node, lang) {
    if (node.nodeType === 3) {                                   // نص
      if (node.__ar === undefined) node.__ar = AR_RE.test(node.data) ? node.data : null;
      if (node.__ar === null) return;
      const [a, t, b] = split(node.__ar);
      node.data = a + (lang === 'fr' && FR[t] ? FR[t] : t) + b;
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = node.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || node.hasAttribute('data-dyn')) return;
    const attrs = tag === 'META' ? ['content'] : ATTRS;
    attrs.forEach(k => {
      if (!node.hasAttribute(k)) return;
      node.__a = node.__a || {};
      if (node.__a[k] === undefined) node.__a[k] = AR_RE.test(node.getAttribute(k)) ? node.getAttribute(k) : null;
      const o = node.__a[k]; if (o === null) return;
      node.setAttribute(k, lang === 'fr' && FR[o.trim()] ? FR[o.trim()] : o);
    });
    if (node.hasAttribute('data-fr')) {                          // ترجمة خاصة بعنصر
      if (node.__orig === undefined) node.__orig = node.textContent;
      node.textContent = lang === 'fr' ? node.dataset.fr : node.__orig;
      return;
    }
    [...node.childNodes].forEach(c => walk(c, lang));
  }

  M.i18n = { FR, apply(lang) { walk(document.documentElement, lang); } };
})(window.MATHAFI);
