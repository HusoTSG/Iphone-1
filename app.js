/* Stock — appli perso de suivi de produits (cosmétique, hygiène, Horace…)
   Tout est enregistré sur le téléphone (localStorage). */
(() => {
  'use strict';

  const KEY = 'stock-app-v1';
  const LEVELS = ['Vide', 'Bas', 'Moitié', 'Plein'];
  const LEVEL_PCT = ['0%', '25%', '50%', '100%'];
  const INKS = ['#3F6E5A', '#9A6B3A', '#4A5F86', '#8A4545', '#3E7A86', '#6A5A8C', '#5C5C66'];

  // ---------- Icônes ----------
  const I = {
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    scan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3M8 9v6M12 9v6M16 9v6"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="6" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18" cy="12" r="1.7"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 4h2l2.5 11h11L21 7H6.5"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    bottle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M10 2.5h4v3h-4zM8 5.5h8l-.7 16H8.7zM9.5 12h5"/></svg>',
    razor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="6" y="3" width="12" height="5" rx="1.5"/><path d="M12 8v13M8 5.5h8"/></svg>',
    brush: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 9v12.5"/><rect x="9.5" y="2.5" width="5" height="6.5" rx="1.5"/><path d="M9.5 5h5"/></svg>',
    tube: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M6 3h12l-2 14H8zM10 17h4v4h-4z"/></svg>',
    jar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="5" y="9" width="14" height="11" rx="3"/><rect x="6.5" y="4.5" width="11" height="4.5" rx="1.5"/></svg>'
  };

  // ---------- Données ----------
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function seed() {
    const s = { horace: uid(), rasage: uid(), sdb: uid() };
    const p = (name, stockId, level, where) => ({
      id: uid(), name, stockId, level, inList: level <= 1, where: where || '', link: '', price: '',
      barcode: '', photo: '', createdAt: Date.now(), boughtAt: 0
    });
    return {
      v: 1,
      stocks: [
        { id: s.horace, name: 'Horace' },
        { id: s.rasage, name: 'Rasage' },
        { id: s.sdb, name: 'Salle de bain' }
      ],
      products: [
        p('Gel douche', s.horace, 3, 'Site Horace'),
        p('Shampoing', s.horace, 1, 'Site Horace'),
        p('Déodorant', s.horace, 2, 'Site Horace'),
        p('Lames de rasoir', s.rasage, 0, ''),
        p('Dentifrice', s.sdb, 1, ''),
        p('Têtes de brosse à dents', s.sdb, 3, '')
      ],
      history: []
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && Array.isArray(d.products) && Array.isArray(d.stocks)) {
          d.history = d.history || [];
          return d;
        }
      }
    } catch (e) { /* données illisibles : on repart de zéro */ }
    return seed();
  }

  let db = load();
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch (e) {
      toast('Mémoire pleine : retire quelques photos');
    }
  }
  save();

  // ---------- État de l'interface ----------
  const ui = {
    view: 'stock',      // 'stock' | 'commande'
    filter: 'all',      // id de stock ou 'all'
    sheets: []          // pile de panneaux : {type, id}
  };

  // ---------- Utilitaires ----------
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const stockName = (id) => (db.stocks.find((s) => s.id === id) || {}).name || 'Sans stock';
  const product = (id) => db.products.find((p) => p.id === id);
  const toOrder = () => db.products.filter((p) => p.inList);
  const isLow = (p) => p.level <= 1;

  function inkFor(p) {
    const i = Math.max(0, db.stocks.findIndex((s) => s.id === p.stockId));
    return INKS[(i * 3 + p.name.length) % INKS.length];
  }
  function iconFor(name) {
    const n = name.toLowerCase();
    if (/(lame|rasoir|razor|tondeuse)/.test(n)) return I.razor;
    if (/(brosse|fil dentaire)/.test(n)) return I.brush;
    if (/(dentifrice|crème|creme|gel coiffant|baume|tube)/.test(n)) return I.tube;
    if (/(cire|pot|masque|coton)/.test(n)) return I.jar;
    return I.bottle;
  }
  function avatar(p, big) {
    if (p.photo) return `<div class="avatar"><img src="${p.photo}" alt=""></div>`;
    return `<div class="avatar" style="color:${inkFor(p)}">${iconFor(p.name)}</div>`;
  }
  function fmtDate(t) {
    return new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  // ---------- Actions métier ----------
  function setLevel(p, level) {
    p.level = level;
    p.inList = level <= 1;
    save();
  }
  function markBought(p) {
    p.level = 3;
    p.inList = false;
    p.boughtAt = Date.now();
    db.history.unshift({ id: uid(), productId: p.id, name: p.name, at: p.boughtAt, price: p.price || '' });
    db.history = db.history.slice(0, 200);
    save();
  }
  function undoBought(p) {
    p.inList = true;
    p.level = 0;
    p.boughtAt = 0;
    const i = db.history.findIndex((h) => h.productId === p.id);
    if (i >= 0) db.history.splice(i, 1);
    save();
  }

  async function shareList() {
    const items = toOrder();
    if (!items.length) { toast('Rien à commander pour le moment'); return; }
    const lines = items.map((p) => `• ${p.name}${p.where ? ' — ' + p.where : ''}${p.link ? ' (' + p.link + ')' : ''}`);
    const text = `À commander :\n${lines.join('\n')}`;
    if (navigator.share) {
      try { await navigator.share({ text }); } catch (e) { /* annulé */ }
      return;
    }
    try { await navigator.clipboard.writeText(text); toast('Liste copiée'); } catch (e) { toast('Partage indisponible'); }
  }

  // ---------- Photos ----------
  let photoTarget = null; // {draft} ou {productId}
  function pickPhoto(target) {
    photoTarget = target;
    const inp = $('#photo-input');
    inp.value = '';
    inp.click();
  }
  function resizeImage(file, max = 420) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const r = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * r);
        c.height = Math.round(img.height * r);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = reject;
      img.src = url;
    });
  }
  $('#photo-input').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f || !photoTarget) return;
    try {
      const data = await resizeImage(f);
      if (photoTarget.productId) {
        const p = product(photoTarget.productId);
        if (p) { p.photo = data; save(); }
      } else if (photoTarget.draft) {
        photoTarget.draft.photo = data;
      }
      render();
    } catch (err) { toast('Photo illisible'); }
  });

  // ---------- Sauvegarde / restauration ----------
  function exportData() {
    const blob = new Blob([JSON.stringify(db)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `stock-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  $('#import-input').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!d || !Array.isArray(d.products) || !Array.isArray(d.stocks)) throw new Error('format');
      d.history = d.history || [];
      db = d;
      save();
      ui.sheets = [];
      ui.filter = 'all';
      render();
      toast('Sauvegarde restaurée');
    } catch (err) { toast('Fichier non reconnu'); }
  });

  // ---------- Écrans ----------
  function rowProduct(p) {
    const low = isLow(p);
    return `<button class="row" data-action="open" data-id="${p.id}">
      ${avatar(p)}
      <span class="text"><span class="name">${esc(p.name)}</span><span class="meta">${esc(stockName(p.stockId))}</span></span>
      ${low ? '<span class="bang" aria-label="Stock bas">!</span>' : ''}
      <span class="pill-val${low ? ' low' : ''}">${LEVEL_PCT[p.level]}</span>
    </button>`;
  }

  function viewStock() {
    const list = db.products
      .filter((p) => ui.filter === 'all' || p.stockId === ui.filter)
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, 'fr'));
    const n = toOrder().length;
    const chips = [`<button class="chip${ui.filter === 'all' ? ' on' : ''}" data-action="filter" data-id="all">Tout</button>`]
      .concat(db.stocks.map((s) => `<button class="chip${ui.filter === s.id ? ' on' : ''}" data-action="filter" data-id="${s.id}">${esc(s.name)}</button>`))
      .concat(['<button class="chip add" data-action="new-stock" aria-label="Nouveau stock">+</button>']);

    return `<section class="screen">
      <div class="topbar">
        <button class="icon-btn badge-dot" data-action="go-commande" aria-label="À commander"${n ? ` data-count="${n}"` : ''}>${I.cart}</button>
        <div class="group">
          <button class="icon-btn" data-action="history" aria-label="Historique">${I.clock}</button>
          <button class="icon-btn" data-action="scan" aria-label="Scanner un code-barres">${I.scan}</button>
          <button class="icon-btn" data-action="menu" aria-label="Plus d'options">${I.more}</button>
        </div>
      </div>
      <div class="title-block"><h1>Mon stock</h1></div>
      <div class="chips">${chips.join('')}</div>
      ${list.length ? `<div class="list">${list.map(rowProduct).join('')}</div>` : `
        <div class="empty"><strong>Aucun produit ici</strong><span>Appuie sur + pour ajouter ton premier produit.</span></div>`}
    </section>
    <div class="bottom"><button class="fab" data-action="add" aria-label="Ajouter un produit">${I.plus}</button></div>`;
  }

  function viewCommande() {
    const items = toOrder().sort((a, b) => a.level - b.level);
    const recent = db.products
      .filter((p) => !p.inList && p.boughtAt && Date.now() - p.boughtAt < 14 * 864e5)
      .sort((a, b) => b.boughtAt - a.boughtAt)
      .slice(0, 6);
    const sub = items.length
      ? `${items.length} produit${items.length > 1 ? 's' : ''} · touche le rond quand c'est acheté`
      : 'Rien à racheter pour le moment';

    const rows = items.map((p) => `<div class="row">
      <button class="row-open" data-action="open" data-id="${p.id}" style="all:unset;display:flex;align-items:center;gap:14px;flex:1;min-width:0;cursor:pointer">
        ${avatar(p)}
        <span class="text"><span class="name">${esc(p.name)}</span><span class="meta">${esc([stockName(p.stockId), p.where].filter(Boolean).join(' · '))}</span></span>
      </button>
      <button class="check" data-action="bought" data-id="${p.id}" aria-label="Marquer ${esc(p.name)} comme acheté"></button>
    </div>`).join('');

    const recentRows = recent.map((p) => `<div class="row done">
      <button data-action="open" data-id="${p.id}" style="all:unset;display:flex;align-items:center;gap:14px;flex:1;min-width:0;cursor:pointer">
        ${avatar(p)}
        <span class="text"><span class="name">${esc(p.name)}</span><span class="meta">Acheté le ${fmtDate(p.boughtAt)}</span></span>
      </button>
      <button class="check done" data-action="unbought" data-id="${p.id}" aria-label="Annuler l'achat de ${esc(p.name)}">${I.check}</button>
    </div>`).join('');

    return `<section class="screen">
      <div class="topbar">
        <button class="icon-btn" data-action="go-stock" aria-label="Retour au stock">${I.back}</button>
        <button class="icon-btn" data-action="share" aria-label="Partager la liste">${I.share}</button>
      </div>
      <div class="title-block"><h1>À commander</h1><span class="subtitle">${sub}</span></div>
      ${items.length ? `<div class="list">${rows}</div>` : `
        <div class="empty"><strong>Tout est en stock 👌</strong><span>Quand un produit passe à « Bas » ou « Vide », il arrive ici tout seul.</span></div>`}
      ${recent.length ? `<div class="section-label">Acheté récemment</div><div class="list">${recentRows}</div>` : ''}
    </section>
    <div class="bottom"><button class="cta" data-action="share"${items.length ? '' : ' disabled'}>${I.share}Envoyer la liste</button></div>`;
  }

  // ---------- Panneaux ----------
  function sheetProduct(p) {
    const low = isLow(p);
    const hint = low
      ? (p.inList ? 'Ajouté automatiquement à la liste « À commander »' : 'Stock bas, mais retiré de la liste')
      : (p.inList ? 'Ajouté à la liste « À commander »' : 'Tout va bien, pas besoin de racheter');
    const link = p.link ? (/^https?:\/\//i.test(p.link) ? p.link : 'https://' + p.link) : '';
    return `<section class="screen">
      <div class="topbar">
        <button class="icon-btn" data-action="edit" data-id="${p.id}" aria-label="Modifier">${I.edit}</button>
        <button class="icon-btn" data-action="close" aria-label="Fermer">${I.close}</button>
      </div>
      <div class="title-block"><h1>${esc(p.name)}</h1><span class="subtitle">${esc(stockName(p.stockId))}</span></div>
      <button class="hero" data-action="photo-product" data-id="${p.id}" aria-label="Prendre une photo du produit">
        ${avatar(p, true)}
        <span class="hint-cam">${I.camera}${p.photo ? 'Changer' : 'Photo'}</span>
      </button>
      <div class="block">
        <span class="block-title">Il m'en reste…</span>
        <div class="levels">${LEVELS.map((l, i) => `<button class="level${p.level === i ? ' on' : ''}" data-action="level" data-id="${p.id}" data-level="${i}" aria-pressed="${p.level === i}">${l}</button>`).join('')}</div>
        <span class="level-hint ${p.inList ? 'low' : 'good'}">${hint}</span>
      </div>
      <div class="info">
        ${link ? `<a class="info-row" href="${esc(link)}" target="_blank" rel="noopener"><span class="k">Où acheter</span><span class="v">${esc(p.where || 'Ouvrir le lien')} ↗</span></a>`
               : `<div class="info-row"><span class="k">Où acheter</span><span class="v">${esc(p.where || '—')}</span></div>`}
        <div class="info-row"><span class="k">Dernier prix</span><span class="v">${p.price ? esc(p.price) + ' €' : '—'}</span></div>
        <div class="info-row"><span class="k">Dernier achat</span><span class="v">${p.boughtAt ? fmtDate(p.boughtAt) : '—'}</span></div>
        <div class="info-row"><span class="k">Code-barres</span><span class="v">${p.barcode ? esc(p.barcode) : 'Bientôt (scan)'}</span></div>
      </div>
    </section>
    <div class="bottom">
      <button class="cta${p.inList ? ' light' : ''}" data-action="toggle-list" data-id="${p.id}">${p.inList ? 'Retirer de la liste' : 'Ajouter à la liste'}</button>
    </div>`;
  }

  let draft = null;
  function sheetForm(id) {
    const editing = id ? product(id) : null;
    if (!draft || draft._for !== (id || 'new')) {
      const firstStock = ui.filter !== 'all' ? ui.filter : (db.stocks[0] || {}).id || '';
      draft = editing
        ? { ...editing, _for: id }
        : { _for: 'new', name: '', stockId: firstStock, where: '', link: '', price: '', level: 3, photo: '' };
    }
    const d = draft;
    const fake = { name: d.name || 'x', stockId: d.stockId, photo: d.photo };
    return `<section class="screen">
      <div class="topbar">
        <span></span>
        <button class="icon-btn" data-action="close" aria-label="Annuler">${I.close}</button>
      </div>
      <div class="title-block"><h1>${editing ? 'Modifier' : 'Nouveau produit'}</h1></div>
      <button class="hero" data-action="photo-draft" aria-label="Prendre une photo">
        ${avatar(fake, true)}
        <span class="hint-cam">${I.camera}${d.photo ? 'Changer' : 'Photo'}</span>
      </button>
      <form class="form" id="product-form" autocomplete="off" style="padding-top:22px">
        <div class="field"><label for="f-name">Nom</label>
          <input class="input" id="f-name" name="name" value="${esc(d.name)}" placeholder="Ex. Gel douche" required></div>
        <div class="field"><label>Stock</label>
          <div class="chips in-form">${db.stocks.map((s) => `<button type="button" class="chip${d.stockId === s.id ? ' on' : ''}" data-action="draft-stock" data-id="${s.id}">${esc(s.name)}</button>`).join('')}
            <button type="button" class="chip add" data-action="new-stock" aria-label="Nouveau stock">+</button></div></div>
        <div class="field"><label>Il m'en reste…</label>
          <div class="levels">${LEVELS.map((l, i) => `<button type="button" class="level${d.level === i ? ' on' : ''}" data-action="draft-level" data-level="${i}">${l}</button>`).join('')}</div></div>
        <div class="field"><label for="f-where">Où acheter</label>
          <input class="input" id="f-where" name="where" value="${esc(d.where)}" placeholder="Ex. Site Horace, Carrefour…"></div>
        <div class="field"><label for="f-link">Lien (facultatif)</label>
          <input class="input" id="f-link" name="link" value="${esc(d.link)}" placeholder="horace.co/…" inputmode="url" autocapitalize="off"></div>
        <div class="field"><label for="f-price">Prix en € (facultatif)</label>
          <input class="input" id="f-price" name="price" value="${esc(d.price)}" placeholder="Ex. 12,90" inputmode="decimal"></div>
        ${editing ? `<button type="button" class="info-row danger" data-action="delete" data-id="${editing.id}" style="margin-top:6px"><span class="k">Supprimer ce produit</span></button>` : ''}
      </form>
    </section>
    <div class="bottom"><button class="cta" data-action="save-product">${editing ? 'Enregistrer' : 'Ajouter'}</button></div>`;
  }

  function sheetMenu() {
    return `<section class="screen">
      <div class="topbar"><span></span><button class="icon-btn" data-action="close" aria-label="Fermer">${I.close}</button></div>
      <div class="title-block"><h1>Options</h1></div>
      <div class="menu">
        <button class="info-row" data-action="stocks"><span class="k" style="color:var(--ink);font-weight:500">Gérer mes stocks</span><span class="v">${db.stocks.length}</span></button>
        <button class="info-row" data-action="export"><span class="k" style="color:var(--ink);font-weight:500">Sauvegarder mes données</span><span class="v">Fichier</span></button>
        <button class="info-row" data-action="import"><span class="k" style="color:var(--ink);font-weight:500">Restaurer une sauvegarde</span><span class="v">Fichier</span></button>
        <button class="info-row danger" data-action="reset"><span class="k">Tout effacer</span></button>
      </div>
      <p class="subtitle" style="padding:18px 22px;line-height:1.45">Tes données restent sur ce téléphone. Pense à faire une sauvegarde de temps en temps.</p>
    </section>`;
  }

  function sheetStocks() {
    return `<section class="screen">
      <div class="topbar"><button class="icon-btn" data-action="close" aria-label="Retour">${I.back}</button><span></span></div>
      <div class="title-block"><h1>Mes stocks</h1><span class="subtitle">Touche un stock pour le renommer ou le supprimer</span></div>
      <div class="menu">
        ${db.stocks.map((s) => {
          const n = db.products.filter((p) => p.stockId === s.id).length;
          return `<button class="info-row" data-action="stock-edit" data-id="${s.id}"><span class="k" style="color:var(--ink);font-weight:500">${esc(s.name)}</span><span class="v">${n} produit${n > 1 ? 's' : ''}</span></button>`;
        }).join('')}
      </div>
    </section>
    <div class="bottom"><button class="cta" data-action="new-stock">${I.plus}Nouveau stock</button></div>`;
  }

  function sheetHistory() {
    const h = db.history;
    return `<section class="screen">
      <div class="topbar"><span></span><button class="icon-btn" data-action="close" aria-label="Fermer">${I.close}</button></div>
      <div class="title-block"><h1>Historique</h1><span class="subtitle">${h.length ? 'Tes derniers achats' : 'Aucun achat enregistré pour l\'instant'}</span></div>
      <div class="menu">
        ${h.slice(0, 60).map((e) => `<div class="info-row"><span class="k" style="color:var(--ink);font-weight:500">${esc(e.name)}</span><span class="v" style="color:var(--muted);font-weight:400">${fmtDate(e.at)}${e.price ? ' · ' + esc(e.price) + ' €' : ''}</span></div>`).join('')}
      </div>
    </section>`;
  }

  // ---------- Rendu ----------
  function render() {
    const app = $('#app');
    app.innerHTML = ui.view === 'stock' ? viewStock() : viewCommande();
    const root = $('#sheet-root');
    const top = ui.sheets[ui.sheets.length - 1];
    const prevScroll = root.firstElementChild ? root.firstElementChild.scrollTop : 0;
    const prevKey = root.dataset.key || '';
    if (!top) { root.innerHTML = ''; root.dataset.key = ''; document.body.style.overflow = ''; return; }
    let html = '';
    if (top.type === 'product') {
      const p = product(top.id);
      if (!p) { ui.sheets.pop(); return render(); }
      html = sheetProduct(p);
    } else if (top.type === 'form') html = sheetForm(top.id);
    else if (top.type === 'menu') html = sheetMenu();
    else if (top.type === 'stocks') html = sheetStocks();
    else if (top.type === 'history') html = sheetHistory();
    const key = top.type + ':' + (top.id || '');
    root.innerHTML = `<div class="sheet"${key === prevKey ? ' style="animation:none"' : ''}>${html}</div>`;
    root.dataset.key = key;
    if (key === prevKey) root.firstElementChild.scrollTop = prevScroll;
    document.body.style.overflow = 'hidden';
  }

  function openSheet(type, id) { ui.sheets.push({ type, id }); render(); }
  function closeSheet() {
    const top = ui.sheets.pop();
    if (top && top.type === 'form') draft = null;
    render();
  }

  function readDraftInputs() {
    const f = $('#product-form');
    if (!f || !draft) return;
    draft.name = f.name.value.trim();
    draft.where = f.where.value.trim();
    draft.link = f.link.value.trim();
    draft.price = f.price.value.trim().replace('.', ',');
  }

  function createStock(afterCreate) {
    const name = (prompt('Nom du nouveau stock (ex. Courses, Voyage…)') || '').trim();
    if (!name) return;
    const s = { id: uid(), name };
    db.stocks.push(s);
    save();
    if (afterCreate) afterCreate(s);
    render();
  }

  // ---------- Clics ----------
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    const id = el.dataset.id;
    const p = id ? product(id) : null;

    switch (a) {
      case 'filter': ui.filter = id; render(); break;
      case 'go-commande': ui.view = 'commande'; render(); window.scrollTo(0, 0); break;
      case 'go-stock': ui.view = 'stock'; render(); window.scrollTo(0, 0); break;
      case 'open': openSheet('product', id); break;
      case 'close': closeSheet(); break;
      case 'add': draft = null; openSheet('form', null); break;
      case 'edit': draft = null; openSheet('form', id); break;
      case 'level': if (p) { setLevel(p, +el.dataset.level); render(); } break;
      case 'toggle-list': if (p) { p.inList = !p.inList; save(); render(); toast(p.inList ? 'Ajouté à la liste' : 'Retiré de la liste'); } break;
      case 'bought': if (p) { markBought(p); render(); toast(`${p.name} : acheté ✓`); } break;
      case 'unbought': if (p) { undoBought(p); render(); } break;
      case 'share': shareList(); break;
      case 'scan': toast('Le scan de code-barres arrive dans la prochaine version'); break;
      case 'history': openSheet('history'); break;
      case 'menu': openSheet('menu'); break;
      case 'stocks': openSheet('stocks'); break;
      case 'photo-product': pickPhoto({ productId: id }); break;
      case 'photo-draft': readDraftInputs(); pickPhoto({ draft }); break;
      case 'draft-stock': readDraftInputs(); draft.stockId = id; render(); break;
      case 'draft-level': readDraftInputs(); draft.level = +el.dataset.level; render(); break;
      case 'new-stock':
        if (draft) readDraftInputs();
        createStock((s) => { if (draft && ui.sheets.some((x) => x.type === 'form')) draft.stockId = s.id; });
        break;
      case 'stock-edit': {
        const s = db.stocks.find((x) => x.id === id);
        if (!s) break;
        const n = db.products.filter((x) => x.stockId === id).length;
        const name = prompt(`Renommer « ${s.name} »\n(laisse vide pour le supprimer)`, s.name);
        if (name === null) break;
        if (name.trim()) { s.name = name.trim(); save(); render(); break; }
        if (confirm(n ? `Supprimer « ${s.name} » et ses ${n} produit${n > 1 ? 's' : ''} ?` : `Supprimer « ${s.name} » ?`)) {
          db.stocks = db.stocks.filter((x) => x.id !== id);
          db.products = db.products.filter((x) => x.stockId !== id);
          if (ui.filter === id) ui.filter = 'all';
          save(); render();
        }
        break;
      }
      case 'save-product': {
        readDraftInputs();
        if (!draft.name) { toast('Donne un nom au produit'); $('#f-name') && $('#f-name').focus(); break; }
        if (!draft.stockId) {
          if (!db.stocks.length) { toast('Crée d\'abord un stock'); break; }
          draft.stockId = db.stocks[0].id;
        }
        const { _for, ...data } = draft;
        if (_for === 'new') {
          db.products.push({ id: uid(), barcode: '', createdAt: Date.now(), boughtAt: 0, ...data, inList: data.level <= 1 });
          toast('Produit ajouté');
        } else {
          const cur = product(_for);
          if (cur) {
            const levelChanged = cur.level !== data.level;
            Object.assign(cur, data);
            if (levelChanged) cur.inList = cur.level <= 1;
          }
          toast('Enregistré');
        }
        save();
        draft = null;
        ui.sheets.pop();
        render();
        break;
      }
      case 'delete':
        if (p && confirm(`Supprimer « ${p.name} » ?`)) {
          db.products = db.products.filter((x) => x.id !== id);
          save();
          draft = null;
          ui.sheets = ui.sheets.filter((s) => s.id !== id);
          render();
          toast('Produit supprimé');
        }
        break;
      case 'export': exportData(); break;
      case 'import': $('#import-input').value = ''; $('#import-input').click(); break;
      case 'reset':
        if (confirm('Tout effacer ? Tes produits, stocks et historique seront supprimés.')) {
          db = { v: 1, stocks: [{ id: uid(), name: 'Horace' }], products: [], history: [] };
          save(); ui.sheets = []; ui.filter = 'all'; render();
        }
        break;
    }
  });

  document.addEventListener('submit', (e) => { e.preventDefault(); });

  render();

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
