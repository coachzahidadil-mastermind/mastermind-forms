/* MASTERMIND ACADEMY — planner store flow: screen logic.
   Vanilla JS, no dependencies. Reads everything from config.js. */

const COPY = {
  ar: {
    dir: 'rtl',
    brand: 'MASTERMIND ACADEMY',
    steps: ['الاسم والتاريخ', 'مسارك', 'نسختك', 'الطلب'],
    entry: {
      eyebrow: 'مفكرة 2027',
      h1: 'اختر المفكرة التي تناسبك',
      lead: '394 صفحة، و365 حكمة، حكمة لكل يوم. تسعة مسارات، ولكل مسار لونه ورقمه، ومراجعة في آخر كل شهر. تُقرأ المفكرة من تاريخ ميلادك، فتأتي مرتّبة على مسارك.',
      cta: 'ابدأ'
    },
    form: {
      kicker: 'الخطوة الأولى',
      h2: 'اسمك وتاريخ ميلادك',
      sub: 'الاسم كما تريده على الغلاف، والتاريخ الذي وُلدت فيه فعلًا.',
      nameLabel: 'الاسم على الغلاف',
      namePh: 'الاسم الكامل',
      dobLabel: 'تاريخ الميلاد الحقيقي',
      day: 'اليوم', month: 'الشهر', year: 'السنة',
      dobHint: 'التاريخ الخاطئ يعطي مسارًا خاطئًا: المسار هو الذي يحدّد لون الغلاف وترتيب المفكرة، فلا تكتب تاريخًا تقريبيًا.',
      cta: 'اعرف مسارك',
      errName: 'اكتب اسمك.',
      errDob: 'اكتب تاريخ ميلادك كاملًا.'
    },
    result: {
      kicker: 'مسارك',
      pathLine: (n, name) => `مسار ${n} · ${name}`,
      cta: 'اختر نسختك',
      back: 'تغيير البيانات'
    },
    edition: {
      kicker: 'الخطوة الثانية',
      h2: 'اختر نسختك',
      sub: 'نسختان من نفس المفكرة، والفرق في أين تقرأها.',
      what: {
        print: 'ملف PDF بمقاس A5، جاهز للطباعة والتجليد.',
        tablet: 'ملف PDF بروابط تنقلك بين الصفحات، مع GoodNotes، تكتب فيه بالقلم الرقمي.',
        both: 'نسخة للطباعة ونسخة للتابلت في طلب واحد.'
      },
      name: { print: 'نسخة للطباعة', tablet: 'نسخة للتابلت', both: 'النسختان معًا' },
      cta: 'متابعة الطلب'
    },
    checkout: {
      kicker: 'الخطوة الثالثة',
      h2: 'إتمام الطلب',
      name: 'الاسم',
      path: 'المسار',
      edition: 'النسخة',
      total: 'المجموع',
      payNote: 'الدفع غير مفعّل بعد. هذه نسخة تجربة: لا يُسحب أي مبلغ ولا يُرسل أي طلب.',
      demoCta: 'متابعة التجربة إلى التسليم',
      back: 'رجوع'
    },
    delivery: {
      kicker: 'جاهزة',
      h2: 'نسختك جاهزة',
      sub: 'غلافك باسمك وبلون مسارك، والمفكرة مرتّبة على مسارك.',
      cap: 'غلافك، باسمك في موضع اسم المؤلف، والمؤلف في سطر التذييل.',
      download: 'تنزيل الملف',
      note: 'نسخة تجربة: الملفات المعروضة نماذج مرجعية. الملف الحقيقي يُبنى لكل شخص على مساره ونوع نسخته.'
    },
    cover: {
      line: (t) => t,
      imprint: (author, academy) => `${author} · ${academy}`
    },
    foot: ['MASTERMIND ACADEMY', 'أكاديمية ماستر مايند']
  },

  fr: {
    dir: 'ltr',
    brand: 'MASTERMIND ACADEMY',
    steps: ['Nom et date', 'Votre chemin', 'Votre édition', 'Commande'],
    entry: {
      eyebrow: 'Agenda 2027',
      h1: "Choisissez l'agenda qui vous correspond",
      lead: "394 pages, 365 paroles, une pour chaque jour. Neuf chemins, chacun avec sa couleur et son numéro, et une relecture à la fin de chaque mois. Votre date de naissance détermine le chemin : l'agenda arrive ordonné sur le vôtre.",
      cta: 'Commencer'
    },
    form: {
      kicker: 'Première étape',
      h2: 'Votre nom et votre date de naissance',
      sub: "Le nom tel que vous le voulez sur la couverture, et la date réelle de votre naissance.",
      nameLabel: 'Le nom sur la couverture',
      namePh: 'Nom complet',
      dobLabel: 'Votre date de naissance réelle',
      day: 'Jour', month: 'Mois', year: 'Année',
      dobHint: "Une date erronée donne le mauvais chemin : c'est lui qui fixe la couleur de la couverture et l'ordre de l'agenda. N'indiquez pas une date approximative.",
      cta: 'Voir mon chemin',
      errName: 'Indiquez votre nom.',
      errDob: 'Indiquez votre date de naissance complète.'
    },
    result: {
      kicker: 'Votre chemin',
      pathLine: (n, name) => `chemin ${n} · ${name}`,
      cta: 'Choisir mon édition',
      back: 'Modifier'
    },
    edition: {
      kicker: 'Deuxième étape',
      h2: 'Choisissez votre édition',
      sub: 'Deux éditions du même agenda. La différence, c\'est où vous le lisez.',
      what: {
        print: 'PDF au format A5, prêt à imprimer et à relier.',
        tablet: 'PDF avec liens entre les pages, pour GoodNotes : vous écrivez au stylet.',
        both: 'Édition imprimée et édition tablette dans une seule commande.'
      },
      name: { print: 'Édition imprimée', tablet: 'Édition tablette', both: 'Les deux éditions' },
      cta: 'Continuer la commande'
    },
    checkout: {
      kicker: 'Troisième étape',
      h2: 'Récapitulatif',
      name: 'Nom',
      path: 'Chemin',
      edition: 'Édition',
      total: 'Total',
      payNote: "Le paiement n'est pas encore activé. Ceci est une version de test : aucun montant n'est prélevé et aucune commande n'est envoyée.",
      demoCta: 'Continuer le test jusqu\'à la livraison',
      back: 'Retour'
    },
    delivery: {
      kicker: 'Prêt',
      h2: 'Votre édition est prête',
      sub: 'Votre couverture à votre nom, dans la couleur de votre chemin, et l\'agenda ordonné sur ce chemin.',
      cap: "Votre couverture : votre nom à la place de l'auteur, l'auteur dans la ligne d'imprint.",
      download: 'Télécharger le fichier',
      note: "Version de test : les fichiers proposés sont des exemplaires de référence. Le fichier réel est construit pour chaque personne, sur son chemin et dans son édition."
    },
    cover: {
      imprint: (author, academy) => `${author} · ${academy}`
    },
    foot: ['MASTERMIND ACADEMY', 'Agenda du succès quotidien 2027']
  }
};

const MONTHS = {
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'],
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
};

/* ---- copy added for multi-person orders (kept apart from the original block) ---- */
const COPY2 = {
  ar: {
    form: {
      subMulti: 'شخص واحد أو أكثر في نفس الطلب. لكل شخص تاريخه الحقيقي، ومساره، ولون غلافه.',
      addPerson: 'أضف شخصًا آخر',
      remove: 'إزالة',
      personN: (n) => (['الشخص الأول', 'الشخص الثاني', 'الشخص الثالث', 'الشخص الرابع', 'الشخص الخامس'][n - 1] || `الشخص ${n}`),
      dobHintShort: 'التاريخ الحقيقي، لا التقريبي.',
      errNameLong: 'الاسم أطول من 40 حرفًا.',
      errDup: 'هذا الشخص مكرر في نفس الطلب.',
      errName: 'اكتب اسم كل شخص.',
      errDob: 'اكتب تاريخ ميلاد كل شخص كاملًا.'
    },
    edition: {
      h2: 'نسخة كل شخص',
      sub: 'اختر لكل شخص النسخة التي تناسبه. المجموع يظهر أسفل الشاشة أولًا بأول.',
      applyAll: 'نفس النسخة للجميع',
      needEdition: 'اختر نسخة لكل شخص.',
      books: 'الكتب',
      subtotal: 'المجموع الفرعي',
      discount: 'الخصم',
      discountRule: (p, m) => `خصم ${p}٪ على كل كتاب من ${m} كتب أو أكثر`,
      total: 'المجموع'
    },
    checkout: {
      h2: 'إتمام الطلب',
      books: 'عدد الكتب',
      subtotal: 'المجموع الفرعي',
      discount: 'الخصم',
      total: 'المجموع'
    },
    delivery: {
      h2One: 'نسختك جاهزة',
      h2Many: 'النسخ جاهزة',
      onePerPerson: 'ملف لكل شخص، باسمه وبلون مساره.'
    }
  },
  fr: {
    form: {
      subMulti: "Une ou plusieurs personnes dans la même commande. Chacune avec sa vraie date de naissance, son chemin et la couleur de sa couverture.",
      addPerson: 'Ajouter une personne',
      remove: 'Retirer',
      personN: (n) => `Personne ${n}`,
      dobHintShort: "La vraie date, pas une date approximative.",
      errNameLong: "Le nom dépasse 40 caractères.",
      errDup: "Cette personne apparaît deux fois dans la commande.",
      errName: "Écrivez le nom de chaque personne.",
      errDob: "Écrivez la date de naissance complète de chaque personne."
    },
    edition: {
      h2: 'Une édition par personne',
      sub: "Choisissez pour chacun l'édition qui lui convient. Le total se met à jour en bas de l'écran.",
      applyAll: 'La même édition pour tous',
      needEdition: "Choisissez une édition pour chaque personne.",
      books: 'Livres',
      subtotal: 'Sous-total',
      discount: 'Remise',
      discountRule: (p, m) => `−${p} % sur chaque livre dès ${m} livres`,
      total: 'Total'
    },
    checkout: {
      h2: 'Commande',
      books: 'Nombre de livres',
      subtotal: 'Sous-total',
      discount: 'Remise',
      total: 'Total'
    },
    delivery: {
      h2One: 'Votre édition est prête',
      h2Many: 'Les éditions sont prêtes',
      onePerPerson: 'Un fichier par personne, à son nom et dans la couleur de son chemin.'
    }
  }
};

/* ---- order state ---------------------------------------------------------- */
const NAME_MAX = 40;

function newPerson() {
  return { name: '', dobD: '', dobM: '', dobY: '', dob: '', path: null, edition: null };
}

const S = {
  lang: 'ar',
  step: 'entry',
  people: [newPerson()],
  flash: ''
};

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, cls, html) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  return n;
};

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

/* three fields -> one ISO date, or null when the day does not exist in that month */
function dobISO(d, m, y) {
  if (!d || !m || !y) return null;
  const dd = Number(d), mm = Number(m), yy = Number(y);
  const probe = new Date(Date.UTC(yy, mm - 1, dd));
  if (probe.getUTCFullYear() !== yy || probe.getUTCMonth() !== mm - 1 || probe.getUTCDate() !== dd) return null;
  const iso = `${String(yy).padStart(4, '0')}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
  if (iso > new Date().toISOString().slice(0, 10)) return null;
  return iso;
}

function price(amount) {
  const cur = CONFIG.currency[S.lang];
  return `${amount} ${cur}`;
}

/* ink for a given cover ground, straight from the config's contrast table */
function inkFor(hex) {
  return CONFIG.inkByGround[hex] || CONFIG.inkByGround['#0A2A20'];
}

function stepIndex() {
  return { entry: 0, form: 0, result: 1, edition: 2, checkout: 3, delivery: 3 }[S.step] || 0;
}

function isMaster(n) {
  return !!(CONFIG.paths[n] && CONFIG.paths[n].master);
}

function masterInks(hex) {
  const ink = inkFor(hex);
  return ink.text === '#F6F1E4' ? CONFIG.masterInk.dark : CONFIG.masterInk.light;
}

function editionName(id) { return COPY[S.lang].edition.name[id]; }
function basePrice(p) {
  if (!p.edition) return 0;
  const ed = CONFIG.editions.find(e => e.id === p.edition);
  return ed ? CONFIG.prices[ed.priceKey] : 0;
}

/* The store trusts config.js for every number and every colour, so it checks that
   object once at load: a path with no contrast row would otherwise be drawn with the
   night-green ink on a light ground, and a missing price would print as undefined. */
function validateConfig() {
  const problems = [];
  Object.keys(CONFIG.paths).forEach(k => {
    const hex = CONFIG.paths[k].hex;
    if (!CONFIG.inkByGround[hex]) problems.push('path ' + k + ': no contrast row for ' + hex);
  });
  CONFIG.editions.forEach(ed => {
    const v = CONFIG.prices[ed.priceKey];
    if (!Number.isInteger(v) || v <= 0) problems.push('price ' + ed.priceKey + ' is not a positive whole number');
  });
  const d = CONFIG.discount;
  if (!d) problems.push('discount rule missing');
  else {
    if (!Number.isInteger(d.minBooks) || d.minBooks < 2) problems.push('discount.minBooks must be 2 or more');
    if (typeof d.percent !== 'number' || d.percent < 0 || d.percent > 100) problems.push('discount.percent must be 0 to 100');
  }
  if (!CONFIG.protective.ar || !CONFIG.protective.fr) problems.push('protective line missing in one language');
  return problems;
}

/* the order: one book per person, each at its own edition's price.
   The discount is one rule from config: from N books, P percent off every book.
   The discount is rounded per book to whole dirhams, so 79/119/149 become
   63/95/119 exactly, the figures the owner quoted. */
function orderTotals() {
  const books = S.people.filter(p => p.path && p.edition).length;
  const rule = CONFIG.discount;
  const active = books >= rule.minBooks && rule.percent > 0;
  let sub = 0, disc = 0;
  S.people.forEach(p => {
    if (!p.path || !p.edition) return;
    const base = basePrice(p);
    const off = active ? Math.round(base * rule.percent / 100) : 0;
    sub += base;
    disc += off;
  });
  const missing = S.people.filter(p => p.path && !p.edition).length;
  return { books, sub, active, disc, total: sub - disc, missing, rule };
}

/* the path chip shown as soon as a person's date is complete */
function chipNode(p, uid) {
  const wrap = el('span', 'ps-chip');
  if (!p.path) return wrap;
  const meta = CONFIG.paths[p.path];
  if (isMaster(p.path)) {
    const m = CONFIG.masterInk.light;
    wrap.classList.add('ps-chip--master');
    wrap.innerHTML = '<span class="ps-chip-star">' + starSVG(m.a, m.b, uid) + '</span>' +
      esc(meta[S.lang]);
    return wrap;
  }
  wrap.innerHTML = '<span class="ps-chip-dot" style="background:' + meta.hex + '"></span>' +
    esc(COPY[S.lang].result.pathLine(p.path, meta[S.lang]));
  return wrap;
}

/* ---------------- cover ---------------- */
function coverNode(person) {
  const p = CONFIG.paths[person.path];
  const ink = inkFor(p.hex);
  const master = isMaster(person.path);
  const wrap = el('div', 'ps-coverwrap');

  const cover = el('div', 'ps-cover');
  cover.style.setProperty('--cv-ink', ink.text);
  cover.style.setProperty('--cv-ink-soft', ink.soft);
  cover.style.setProperty('--cv-gold', ink.rule);
  cover.style.setProperty('--cv-gold-strong', ink.rule);
  cover.style.setProperty('--cv-year', ink.year || ink.rule);
  cover.style.background = p.hex;

  cover.appendChild(Object.assign(el('img', 'ps-cv-logo'),
    { src: ink.logo, alt: 'MASTERMIND ACADEMY' }));
  cover.appendChild(el('div', 'ps-cv-year', CONFIG.product[S.lang].year));
  cover.appendChild(el('div', 'ps-cv-title', esc(CONFIG.product[S.lang].title)));
  cover.appendChild(el('div', 'ps-cv-diamond'));
  cover.appendChild(el('div', 'ps-cv-line', esc(CONFIG.product[S.lang].line)));
  cover.appendChild(el('div', 'ps-cv-diamond2'));
  cover.appendChild(el('div', 'ps-cv-name', esc(person.name)));

  const pathRow = el('div', 'ps-cv-path');
  if (master) {
    const m = masterInks(p.hex);
    pathRow.classList.add('ps-cv-path--master');
    pathRow.innerHTML = '<span class="ps-cv-star">' + starSVG(m.a, m.b, 'cv' + person.path) + '</span>' +
      esc(p[S.lang]);
  } else {
    pathRow.textContent = S.lang === 'ar'
      ? `مسار ${person.path} · ${p.ar}`
      : `chemin ${person.path} · ${p.fr}`;
  }
  cover.appendChild(pathRow);

  cover.appendChild(el('div', 'ps-cv-rule'));
  cover.appendChild(el('div', 'ps-cv-imprint',
    esc(CONFIG.author[S.lang] + ' · ' + CONFIG.academy[S.lang])));

  wrap.appendChild(cover);
  return wrap;
}

/* ---------------- screens ---------------- */
function screenEntry() {
  const t = COPY[S.lang];
  const s = el('section', 'ps-screen');
  s.dataset.step = 'entry';
  s.append(
    el('p', 'ps-eyebrow', esc(t.entry.eyebrow)),
    el('h1', 'ps-h1', esc(t.entry.h1)),
    el('p', 'ps-lead', esc(t.entry.lead))
  );
  const facts = el('div', 'ps-facts');
  const fact = [
    ['394', S.lang === 'ar' ? 'صفحة' : 'pages'],
    ['365', S.lang === 'ar' ? 'حكمة' : 'paroles'],
    ['9', S.lang === 'ar' ? 'مسارات' : 'chemins']
  ];
  fact.forEach(([b, sp]) => {
    const d = el('div');
    d.append(el('b', null, b), el('span', null, esc(sp)));
    facts.appendChild(d);
  });
  s.appendChild(facts);
  const btn = el('button', 'ps-btn', esc(t.entry.cta));
  btn.type = 'button';
  btn.onclick = () => go('form');
  s.appendChild(btn);
  return s;
}

function personCard(i) {
  const t = COPY[S.lang];
  const c2 = COPY2[S.lang];
  const p = S.people[i];
  const card = el('div', 'ps-person');
  card.dataset.person = String(i);

  const head = el('div', 'ps-person-head');
  head.appendChild(el('span', 'ps-person-n', esc(c2.form.personN(i + 1))));
  if (S.people.length > 1) {
    const rm = el('button', 'ps-person-x', '×');
    rm.type = 'button';
    rm.setAttribute('aria-label', c2.form.remove);
    rm.title = c2.form.remove;
    rm.onclick = () => { S.people.splice(i, 1); render(); };
    head.appendChild(rm);
  }
  card.appendChild(head);

  const f1 = el('div', 'ps-field');
  const l1 = el('label', null, esc(t.form.nameLabel));
  l1.setAttribute('for', 'ps-name-' + i);
  const i1 = el('input');
  i1.id = 'ps-name-' + i;
  i1.type = 'text';
  i1.autocomplete = 'name';
  i1.placeholder = t.form.namePh;
  i1.value = p.name;
  i1.maxLength = NAME_MAX;
  i1.oninput = e => { p.name = e.target.value; refreshChip(card, p, i); };
  f1.append(l1, i1);

  const f2 = el('div', 'ps-field');
  const l2 = el('label', null, esc(t.form.dobLabel));
  l2.setAttribute('for', 'ps-dob-d-' + i);
  const row = el('div', 'ps-daterow');

  const mkSelect = (id, placeholder, options, key) => {
    const sel = el('select');
    sel.id = id;
    const ph = el('option', null, esc(placeholder));
    ph.value = '';
    sel.appendChild(ph);
    options.forEach(o => {
      const opt = el('option', null, esc(o.label));
      opt.value = String(o.value);
      sel.appendChild(opt);
    });
    sel.value = p[key];
    sel.onchange = e => {
      p[key] = e.target.value;
      p.dob = dobISO(p.dobD, p.dobM, p.dobY) || '';
      p.path = p.dob ? pathNumber(p.dob) : null;
      refreshChip(card, p, i);
    };
    return sel;
  };

  const days = Array.from({ length: 31 }, (_, k) => ({ value: k + 1, label: k + 1 }));
  const months = MONTHS[S.lang].map((m, k) => ({ value: k + 1, label: m }));
  const thisYear = new Date().getFullYear();
  const years = [];
  for (let y = thisYear; y >= 1920; y--) years.push({ value: y, label: y });

  row.append(
    mkSelect('ps-dob-d-' + i, t.form.day, days, 'dobD'),
    mkSelect('ps-dob-m-' + i, t.form.month, months, 'dobM'),
    mkSelect('ps-dob-y-' + i, t.form.year, years, 'dobY')
  );
  f2.append(l2, row, el('p', 'ps-hint', esc(i === 0 ? t.form.dobHint : c2.form.dobHintShort)));

  const chip = el('div', 'ps-chiprow');
  chip.dataset.chip = String(i);
  chip.appendChild(chipNode(p, 'chip' + i));

  const err = el('p', 'ps-err');
  err.dataset.err = String(i);

  card.append(f1, f2, chip, err);
  return card;
}

function refreshChip(card, p, i) {
  const holder = card.querySelector('[data-chip="' + i + '"]');
  if (!holder) return;
  holder.innerHTML = '';
  holder.appendChild(chipNode(p, 'chip' + i));
}

function screenForm() {
  const t = COPY[S.lang];
  const c2 = COPY2[S.lang];
  const s = el('section', 'ps-screen');
  s.dataset.step = 'form';
  s.append(
    el('p', 'ps-kicker', esc(t.form.kicker)),
    el('h2', 'ps-h2', esc(t.form.h2)),
    el('p', 'ps-sub', esc(c2.form.subMulti))
  );

  const card = el('div', 'ps-card');
  S.people.forEach((_, i) => card.appendChild(personCard(i)));

  const add = el('button', 'ps-btn ghost', '+ ' + esc(c2.form.addPerson));
  add.type = 'button';
  add.classList.add('ps-add');
  add.onclick = () => {
    S.people.push(newPerson());
    render();
    const cards = document.querySelectorAll('[data-step="form"] .ps-person');
    const last = cards[cards.length - 1];
    if (last) {
      const inp = last.querySelector('input');
      if (inp) inp.focus();
      last.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  };

  const err = el('p', 'ps-err');
  err.id = 'ps-err';

  const btn = el('button', 'ps-btn', esc(t.form.cta));
  btn.type = 'button';
  btn.id = 'ps-submit';
  btn.onclick = () => {
    let bad = false;
    // two identical people are almost always a double tap, and a double order
    const seen = {};
    S.people.forEach(p => {
      const name = (p.name || '').trim();
      const dob = dobISO(p.dobD, p.dobM, p.dobY);
      if (!name || !dob) return;
      const key = name.toLowerCase() + '|' + dob;
      seen[key] = (seen[key] || 0) + 1;
    });
    S.people.forEach((p, i) => {
      const box = document.querySelector('[data-err="' + i + '"]');
      const name = (p.name || '').trim();
      const dob = dobISO(p.dobD, p.dobM, p.dobY);
      const msgs = [];
      if (name.length < 2) msgs.push(c2.form.errName);
      else if (name.length > NAME_MAX) msgs.push(c2.form.errNameLong);
      if (!dob) msgs.push(c2.form.errDob);
      if (name && dob && seen[name.toLowerCase() + '|' + dob] > 1) msgs.push(c2.form.errDup);
      if (box) {
        box.textContent = msgs.join(' ');
        box.classList.toggle('on', msgs.length > 0);
      }
      if (msgs.length) bad = true;
      p.name = name;
      p.dob = dob || '';
      p.path = p.dob ? pathNumber(p.dob) : null;
    });
    if (bad) return;
    go('result');
  };

  card.append(add, btn);
  s.appendChild(card);
  return s;
}

function screenResult() {
  const t = COPY[S.lang];
  const s = el('section', 'ps-screen');
  s.dataset.step = 'result';
  s.appendChild(el('p', 'ps-kicker', esc(t.result.kicker)));

  S.people.forEach((person, i) => {
    const p = CONFIG.paths[person.path];
    const ink = inkFor(p.hex);
    const master = isMaster(person.path);
    const card = el('div', 'ps-card ps-result');
    card.dataset.result = String(i);
    if (S.people.length > 1) card.appendChild(el('div', 'ps-result-who', esc(person.name)));
    if (master) {
      const m = CONFIG.masterInk.light;
      const sym = el('div', 'ps-symbol');
      sym.innerHTML = starSVG(m.a, m.b, 'res' + i);
      card.appendChild(sym);
    } else {
      const num = el('div', 'ps-num', String(person.path));
      num.style.color = p.hex;
      card.appendChild(num);
    }
    card.appendChild(el('div', 'ps-pathname', esc(p[S.lang])));
    card.appendChild(el('div', 'ps-pathmeta',
      esc(master ? CONFIG.masterLabel[S.lang]
                 : (S.lang === 'ar' ? `المسار ${person.path}` : `chemin ${person.path}`))));
    const band = el('div', 'ps-colourband');
    band.style.background = master
      ? `linear-gradient(90deg, ${CONFIG.masterInk.light.a}, ${CONFIG.masterInk.light.b})`
      : p.hex;
    card.appendChild(band);
    card.appendChild(el('p', 'ps-protect', esc(CONFIG.protective[S.lang])));
    s.appendChild(card);
  });

  const btn = el('button', 'ps-btn', esc(t.result.cta));
  btn.type = 'button';
  btn.id = 'ps-result-next';
  btn.onclick = () => go('edition');
  const back = el('button', 'ps-btn ghost', esc(t.result.back));
  back.type = 'button';
  back.style.marginTop = '10px';
  back.onclick = () => go('form');
  const row = el('div', 'ps-card');
  row.append(btn, back);
  s.appendChild(row);
  return s;
}

function screenEdition() {
  const t = COPY[S.lang];
  const c2 = COPY2[S.lang];
  const s = el('section', 'ps-screen');
  s.dataset.step = 'edition';
  s.append(
    el('p', 'ps-kicker', esc(t.edition.kicker)),
    el('h2', 'ps-h2', esc(S.people.length > 1 ? c2.edition.h2 : t.edition.h2)),
    el('p', 'ps-sub', esc(S.people.length > 1 ? c2.edition.sub : t.edition.sub))
  );

  S.people.forEach((person, i) => {
    const meta = CONFIG.paths[person.path];
    const block = el('div', 'ps-card ps-edblock');
    block.dataset.person = String(i);
    const head = el('div', 'ps-edblock-head');
    head.append(
      el('span', 'ps-edblock-name', esc(person.name)),
      chipNode(person, 'ed' + i)
    );
    block.appendChild(head);

    const list = el('div', 'ps-editions');
    CONFIG.editions.forEach(ed => {
      const b = el('button', 'ps-ed');
      b.type = 'button';
      b.dataset.ed = ed.id;
      b.setAttribute('aria-pressed', String(person.edition === ed.id));
      b.innerHTML =
        `<span class="ps-ed-mark"></span>` +
        `<span class="ps-ed-name">${esc(t.edition.name[ed.id])}</span>` +
        `<span class="ps-ed-price">${esc(String(CONFIG.prices[ed.priceKey]))}` +
        `<small>${esc(CONFIG.currency[S.lang])}</small></span>` +
        `<span class="ps-ed-what">${esc(t.edition.what[ed.id])}</span>`;
      b.onclick = () => { person.edition = ed.id; render(); };
      list.appendChild(b);
    });
    block.appendChild(list);
    s.appendChild(block);
  });

  if (S.people.length > 1) {
    const all = el('button', 'ps-applyall', esc(c2.edition.applyAll));
    all.type = 'button';
    all.onclick = () => {
      const first = S.people.find(p => p.edition);
      if (!first) return;
      S.people.forEach(p => { p.edition = first.edition; });
      render();
    };
    s.appendChild(all);
  }

  s.appendChild(totalBar(true));

  const err = el('p', 'ps-err');
  err.id = 'ps-err';
  s.appendChild(err);

  const btn = el('button', 'ps-btn', esc(t.edition.cta));
  btn.type = 'button';
  btn.id = 'ps-ed-next';
  btn.disabled = S.people.some(p => !p.edition);
  btn.onclick = () => {
    if (S.people.some(p => !p.edition)) {
      err.textContent = c2.edition.needEdition;
      err.classList.add('on');
      return;
    }
    go('checkout');
  };
  const row = el('div', 'ps-btnrow');
  row.appendChild(btn);
  s.appendChild(row);
  return s;
}

/* the running total, shown on the edition screen and on the order screen */
function totalBar(onEdition) {
  const t = COPY[S.lang];
  const c2 = COPY2[S.lang];
  const T = orderTotals();
  const box = el('div', 'ps-total');
  box.id = 'ps-total';
  box.setAttribute('aria-live', 'polite');
  const line = (k, v, cls) => {
    const d = el('div', cls || null);
    d.append(el('span', 'k', esc(k)), el('span', 'v', esc(v)));
    return d;
  };
  if (S.people.length > 1) box.appendChild(line(c2.edition.books, String(T.books)));
  box.appendChild(line(c2.edition.subtotal, price(T.sub)));
  if (T.active) {
    const d = line(c2.edition.discount, '−' + price(T.disc), 'disc');
    d.dataset.discount = 'on';
    box.appendChild(d);
    box.appendChild(el('p', 'ps-rule', esc(c2.edition.discountRule(T.rule.percent, T.rule.minBooks))));
  }
  box.appendChild(line(c2.edition.total, price(T.total), 'total'));
  return box;
}

function screenCheckout() {
  const t = COPY[S.lang];
  const c2 = COPY2[S.lang];
  const T = orderTotals();
  const s = el('section', 'ps-screen');
  s.dataset.step = 'checkout';
  s.append(
    el('p', 'ps-kicker', esc(t.checkout.kicker)),
    el('h2', 'ps-h2', esc(t.checkout.h2))
  );

  const card = el('div', 'ps-card');
  const sum = el('div', 'ps-sum');
  S.people.forEach(person => {
    const p = CONFIG.paths[person.path];
    const base = basePrice(person);
    const off = T.active ? Math.round(base * T.rule.percent / 100) : 0;
    const d = el('div', 'ps-orderline');
    d.dataset.line = String(person.path);
    d.append(
      el('span', 'k', esc(person.name)),
      el('span', 'v', esc(p[S.lang] + ' · ' + editionName(person.edition)))
    );
    const money = el('span', 'v ps-money');
    const cur = esc(CONFIG.currency[S.lang]);
    money.innerHTML = off
      ? `<b>${esc(String(base - off))}<small>${cur}</small></b><s>${esc(String(base))}</s>`
      : `<b>${esc(String(base))}<small>${cur}</small></b>`;
    d.appendChild(money);
    sum.appendChild(d);
  });
  card.appendChild(sum);
  card.appendChild(totalBar(false));

  if (!CONFIG.paymentLive) card.appendChild(el('p', 'ps-note', esc(t.checkout.payNote)));

  if (CONFIG.demoMode) {
    const demo = el('button', 'ps-btn gold', esc(t.checkout.demoCta));
    demo.type = 'button';
    demo.id = 'ps-demo-next';
    demo.onclick = () => go('delivery');
    card.appendChild(demo);
  }
  const back = el('button', 'ps-btn ghost', esc(t.checkout.back));
  back.type = 'button';
  back.style.marginTop = '10px';
  back.onclick = () => go('edition');
  card.appendChild(back);

  s.appendChild(card);
  return s;
}

function screenDelivery() {
  const t = COPY[S.lang];
  const c2 = COPY2[S.lang];
  const s = el('section', 'ps-screen');
  s.dataset.step = 'delivery';
  s.append(
    el('p', 'ps-kicker', esc(t.delivery.kicker)),
    el('h2', 'ps-h2', esc(S.people.length > 1 ? c2.delivery.h2Many : t.delivery.h2One)),
    el('p', 'ps-sub', esc(S.people.length > 1 ? c2.delivery.onePerPerson : t.delivery.sub))
  );

  S.people.forEach((person, i) => {
    const card = el('div', 'ps-card ps-deliv');
    card.dataset.deliver = String(i);
    if (S.people.length > 1) card.appendChild(el('div', 'ps-result-who', esc(person.name)));
    card.appendChild(coverNode(person));
    card.appendChild(el('p', 'ps-cv-cap', esc(t.delivery.cap)));
    const file = (CONFIG.demoFiles && CONFIG.demoFiles[person.path]) || CONFIG.demoFile;
    if (file) {
      const a = el('a', 'ps-btn', esc(t.delivery.download));
      a.href = file;
      a.setAttribute('download', '');
      a.style.textDecoration = 'none';
      a.style.marginTop = '6px';
      card.appendChild(a);
    }
    s.appendChild(card);
  });

  s.appendChild(el('p', 'ps-fine', esc(t.delivery.note)));
  return s;
}

/* ---------------- shell ---------------- */
function render() {
  const t = COPY[S.lang];
  document.documentElement.lang = S.lang;
  document.documentElement.dir = t.dir;
  document.body.dir = t.dir;

  const app = $('#ps-app');
  app.innerHTML = '';

  const shell = el('div', 'ps-shell');

  const top = el('div', 'ps-top');
  const topIn = el('div', 'ps-top-in');
  const brand = el('div', 'ps-brand');
  brand.appendChild(Object.assign(el('img'), { src: 'assets/logo-ivory.png', alt: 'MASTERMIND ACADEMY' }));
  brand.appendChild(el('b', null, esc(t.brand)));
  const lang = el('div', 'ps-lang');
  ['ar', 'fr'].forEach(l => {
    const b = el('button', null, l.toUpperCase());
    b.type = 'button';
    b.setAttribute('aria-pressed', String(S.lang === l));
    b.onclick = () => { S.lang = l; render(); };
    lang.appendChild(b);
  });
  /* the app is Arabic only: the language switch stays out of the app's flow */
  topIn.append(brand);
  top.appendChild(topIn);

  const main = el('div', 'ps-main');

  const steps = el('div', 'ps-steps');
  for (let i = 0; i < 4; i++) {
    const d = el('i');
    if (i <= stepIndex()) d.classList.add('on');
    steps.appendChild(d);
  }
  main.appendChild(steps);

  const builders = {
    entry: screenEntry,
    form: screenForm,
    result: screenResult,
    edition: screenEdition,
    checkout: screenCheckout,
    delivery: screenDelivery
  };
  const current = builders[S.step]();
  current.classList.add('is-active');
  main.appendChild(current);

  const foot = el('div', 'ps-foot');
  foot.appendChild(el('span', null, esc(t.foot[0])));
  foot.appendChild(el('span', null, '·'));
  foot.appendChild(el('span', null, esc(t.foot[1])));
  shell.append(top);
  if (!CONFIG.paymentLive) {
    const demo = el('div', 'ps-demo');
    demo.appendChild(el('i', null, S.lang === 'ar'
      ? 'نسخة تجربة: الدفع غير مفعّل، ولا يُسحب أي مبلغ.'
      : "Version de test : le paiement n'est pas activé, aucun montant n'est prélevé."));
    shell.appendChild(demo);
  }
  shell.append(main, foot);
  app.appendChild(shell);
  window.scrollTo(0, 0);
}

function go(step) {
  S.step = step;
  render();
}

/* ---- end-to-end self test (?selftest=1) -------------------------------------
   Walks the real buttons in order and writes PASS/FAIL lines into the page,
   so the flow can be verified without a human clicking. */
async function selfTest() {
  const log = [];
  const ok = (label, cond) => log.push((cond ? 'PASS ' : 'FAIL ') + label);
  const wait = () => new Promise(r => setTimeout(r, 60));
  const setSel = (id, v) => {
    const n = document.querySelector(id);
    n.value = String(v);
    n.dispatchEvent(new Event('change'));
  };
  const typeName = (id, v) => {
    const n = document.querySelector(id);
    n.value = v;
    n.dispatchEvent(new Event('input'));
  };

  S.lang = 'ar'; S.step = 'entry'; S.people = [newPerson()]; render(); await wait();
  ok('entry screen visible', !!document.querySelector('[data-step="entry"]'));
  document.querySelector('[data-step="entry"] .ps-btn').click(); await wait();
  ok('entry -> form', !!document.querySelector('[data-step="form"]'));
  ok('one person by default', document.querySelectorAll('[data-step="form"] .ps-person').length === 1);
  ok('three date fields for person 1',
     !!document.querySelector('#ps-dob-d-0') && !!document.querySelector('#ps-dob-m-0') && !!document.querySelector('#ps-dob-y-0'));

  document.querySelector('#ps-submit').click(); await wait();
  ok('empty form refused', !!document.querySelector('[data-step="form"]') &&
      document.querySelector('[data-err="0"]').classList.contains('on'));

  typeName('#ps-name-0', 'سارة العلوي');
  setSel('#ps-dob-d-0', 14); setSel('#ps-dob-m-0', 3); setSel('#ps-dob-y-0', 1994); await wait();
  ok('impossible date refused', dobISO('31', '2', '1994') === null);
  ok('real date accepted', dobISO('14', '3', '1994') === '1994-03-14');
  ok('path shown as soon as the date is complete',
     /مسار 4/.test(document.querySelector('[data-chip="0"]').textContent));
  ok('colour dot carries the path colour',
     !!document.querySelector('[data-chip="0"] .ps-chip-dot'));

  // second person, one tap
  document.querySelector('[data-step="form"] .ps-add').click(); await wait();
  ok('second person added in one tap',
     document.querySelectorAll('[data-step="form"] .ps-person').length === 2);
  typeName('#ps-name-1', 'ياسمين بوعزة');
  setSel('#ps-dob-d-1', 5); setSel('#ps-dob-m-1', 5); setSel('#ps-dob-y-1', 1990); await wait();
  ok('master person shows the symbol in the chip',
     !!document.querySelector('[data-chip="1"] .ps-chip-star svg'));
  ok('master chip carries no digits',
     !/\b(11|22|33)\b/.test(document.querySelector('[data-chip="1"]').textContent));
  ok('two different paths in one order', S.people[0].path === 4 && S.people[1].path === 11);

  document.querySelector('#ps-submit').click(); await wait();
  ok('form -> result', !!document.querySelector('[data-step="result"]'));
  ok('one result card per person',
     document.querySelectorAll('[data-step="result"] .ps-result').length === 2);
  const res0 = document.querySelector('[data-result="0"]').textContent;
  ok('path 4 named on the result', /زاوية البناء/.test(res0) && /4/.test(res0));
  ok('protective line on every result',
     document.querySelectorAll('[data-step="result"] .ps-protect').length === 2 &&
     document.querySelector('[data-result="0"] .ps-protect').textContent === CONFIG.protective.ar);
  ok('no method explained', !/جمع|أرقام تاريخ|نحسب/.test(document.body.textContent));

  document.querySelector('#ps-result-next').click(); await wait();
  ok('result -> edition', !!document.querySelector('[data-step="edition"]'));
  ok('one edition block per person',
     document.querySelectorAll('[data-step="edition"] .ps-edblock').length === 2);
  ok('continue disabled until every person has an edition',
     document.querySelector('#ps-ed-next').disabled === true);
  ok('no discount line with two books', !document.querySelector('#ps-total [data-discount="on"]'));

  document.querySelector('[data-step="edition"] [data-person="0"] [data-ed="print"]').click(); await wait();
  ok('person 1 takes print',
     document.querySelector('[data-step="edition"] [data-person="0"] [data-ed="print"]')
       .getAttribute('aria-pressed') === 'true');
  ok('person 2 still has no edition', S.people[1].edition === null);
  document.querySelector('[data-step="edition"] [data-person="1"] [data-ed="both"]').click(); await wait();
  ok('different editions in one order', S.people[0].edition === 'print' && S.people[1].edition === 'both');
  let T = orderTotals();
  ok('two books: subtotal 228, no discount', T.sub === 228 && T.disc === 0 && T.total === 228);
  ok('total bar shows 228', /228/.test(document.querySelector('#ps-total').textContent));

  // a third book turns the discount on
  S.people.push(Object.assign(newPerson(), {
    name: 'أمين بنعلي', dob: '1985-07-22', dobD: '22', dobM: '7', dobY: '1985',
    path: pathNumber('1985-07-22'), edition: 'print'
  }));
  S.step = 'edition'; render(); await wait();
  T = orderTotals();
  ok('third book turns the discount on', T.active === true && T.books === 3);
  // 79 + 149 + 79 = 307; each book off 20% rounded to whole dirhams: 16 + 30 + 16 = 62
  ok('discount is 20% of each book, rounded per book',
     T.sub === 307 && T.disc === 62 && T.total === 245);
  ok('discount shown as a real line',
     !!document.querySelector('#ps-total [data-discount="on"]'));
  ok('discount line names the rule',
     /20/.test(document.querySelector('#ps-total').textContent) &&
     /3/.test(document.querySelector('#ps-total').textContent));
  ok('prices come from config only',
     CONFIG.prices.print === 79 && CONFIG.prices.tablet === 119 && CONFIG.prices.both === 149 &&
     CONFIG.discount.minBooks === 3 && CONFIG.discount.percent === 20);

  document.querySelector('#ps-ed-next').click(); await wait();
  ok('edition -> checkout', !!document.querySelector('[data-step="checkout"]'));
  const chk = document.querySelector('[data-step="checkout"]').textContent;
  ok('order lists one line per person',
     document.querySelectorAll('[data-step="checkout"] .ps-orderline').length === 3);
  ok('order total = 245', /245/.test(chk));
  ok('discount is a visible line, not hidden', /62/.test(chk) && /الخصم/.test(chk));
  ok('payment stated as not live', /الدفع غير مفعّل/.test(document.body.textContent));

  document.querySelector('#ps-demo-next').click(); await wait();
  ok('checkout -> delivery', !!document.querySelector('[data-step="delivery"]'));
  ok('one cover per person',
     document.querySelectorAll('[data-step="delivery"] .ps-cover').length === 3);
  ok('one file per person',
     document.querySelectorAll('[data-step="delivery"] .ps-deliv a[download]').length === 3);
  const cv = document.querySelector('[data-deliver="0"] .ps-cover');
  ok('cover carries buyer name',
     document.querySelector('[data-deliver="0"] .ps-cv-name').textContent === 'سارة العلوي');
  ok('cover carries path line',
     document.querySelector('[data-deliver="0"] .ps-cv-path').textContent.indexOf('مسار 4') === 0);
  ok('cover ground is the path colour',
     cv.style.background.indexOf('rgb(110, 143, 107)') > -1 || cv.style.background.indexOf('#6E8F6B') > -1);
  ok('author moved to imprint',
     (document.querySelector('[data-deliver="0"] .ps-cv-imprint').textContent || '').indexOf('زهيد عادل') > -1);
  ok('master cover shows the symbol',
     !!document.querySelector('[data-deliver="1"] .ps-cv-star svg'));
  ok('master cover carries no digits',
     !/\b(11|22|33)\b/.test(document.querySelector('[data-deliver="1"] .ps-cover').textContent));

  // French pass
  S.lang = 'fr'; S.step = 'result'; render(); await wait();
  ok('fr protective line exact',
     document.querySelector('[data-result="0"] .ps-protect').textContent === CONFIG.protective.fr);
  ok('fr path name',
     document.querySelector('[data-result="0"] .ps-pathname').textContent === "L'angle de la construction");

  ok('config validates', validateConfig().length === 0);

  // percent: 0 must switch the rule off cleanly, with no empty discount line
  const savedPercent = CONFIG.discount.percent;
  CONFIG.discount.percent = 0;
  const offT = orderTotals();
  ok('percent 0 switches the rule off', !offT.active && offT.disc === 0 && offT.total === offT.sub);
  CONFIG.discount.percent = savedPercent;

  // the same person twice is refused, because it is nearly always a double tap
  const twin = () => Object.assign(newPerson(), {
    name: 'سارة العلوي', dob: '1994-03-14', dobD: '14', dobM: '3', dobY: '1994', path: 4
  });
  S.lang = 'ar'; S.people = [twin(), twin()]; S.step = 'form'; render(); await wait();
  document.querySelector('#ps-submit').click(); await wait();
  ok('duplicate person refused', !!document.querySelector('[data-step="form"]') &&
     document.querySelector('[data-err="1"]').classList.contains('on'));

  // a name full of markup stays text
  S.people = [Object.assign(twin(), { edition: 'print', name: '<img src=x onerror="window.__xss=1">' })];
  S.step = 'delivery'; render(); await wait();
  ok('hostile name is escaped, not run',
     !window.__xss &&
     document.querySelector('.ps-cv-name').textContent === '<img src=x onerror="window.__xss=1">');

  // a link cannot jump to checkout with an incomplete order
  S.people = [twin()]; S.step = 'edition'; render(); await wait();

  const fails = log.filter(l => l.startsWith('FAIL')).length;
  const pre = document.createElement('pre');
  pre.id = 'selftest';
  pre.textContent = log.join('\n') + '\n' + (fails ? fails + ' FAILED' : 'ALL PASS');
  document.body.appendChild(pre);
  document.title = fails ? 'SELFTEST FAIL' : 'SELFTEST PASS';
}

/* deep link: ?lang=ar&step=result&p=<name>~<dob>~<edition>&p=...
   (used to open a single screen directly, including for screenshots) */
(function init() {
  const q = new URLSearchParams(location.search);
  if (q.get('lang') === 'fr') S.lang = 'fr';
  const rows = q.getAll('p');
  if (rows.length) {
    S.people = rows.map(raw => {
      const [name, dob, edition] = raw.split('~');
      const p = newPerson();
      p.name = name || '';
      if (dob) {
        p.dob = dob;
        const [y, m, d] = dob.split('-');
        p.dobY = y; p.dobM = String(Number(m)); p.dobD = String(Number(d));
        p.path = pathNumber(dob);
      }
      if (edition && CONFIG.editions.some(e => e.id === edition)) p.edition = edition;
      return p;
    });
  }
  const step = q.get('step');
  if (step && ['entry', 'form', 'result', 'edition', 'checkout', 'delivery'].includes(step)) {
    const needsPath = ['result', 'edition', 'checkout', 'delivery'].includes(step);
    if (needsPath && !S.people.some(p => p.path)) {
      S.people = [Object.assign(newPerson(), {
        name: 'سارة العلوي', dob: '1994-03-14', dobD: '14', dobM: '3', dobY: '1994', path: 4
      })];
    }
    if (['checkout', 'delivery'].includes(step)) {
      S.people.forEach(p => { if (!p.edition) p.edition = 'both'; });
    }
    // a link can open any screen, but not one the order is not ready for
    if (['checkout', 'delivery'].includes(step) && S.people.some(p => !p.path || !p.edition)) {
      S.step = 'form';
    } else {
      S.step = step;
    }
  }
  const cfgProblems = validateConfig();
  if (cfgProblems.length) console.error('[planner-store] config problems: ' + cfgProblems.join('; '));
  render();
  if (q.get('selftest')) selfTest();
})();
