/* Ishavya: shared behaviour for every page. */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const qp = k => new URLSearchParams(location.search).get(k);
  const store = {
    get: (k, d) => { try { const v = JSON.parse(localStorage.getItem('ish_' + k)); return v ?? d; } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem('ish_' + k, JSON.stringify(v)); } catch (e) {} },
  };

  /* Header: border on scroll, mobile menu */
  const header = $('#header');
  if (header) addEventListener('scroll', () => header.classList.toggle('scrolled', scrollY > 10), { passive: true });
  const burger = $('#burger');
  if (burger) burger.addEventListener('click', () => {
    const open = header.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
  });

  /* Reveal on scroll */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
  function reveal(root = document) {
    $$('.rv:not(.in)', root).forEach((el, i) => {
      if (el.closest('.astro-grid,.products,.blog-grid,.rev-grid,.reel-track,.grid-stagger')) el.style.transitionDelay = (i % 4) * 70 + 'ms';
      io.observe(el);
    });
  }
  reveal();

  /* Toast */
  let toastEl;
  function toast(msg, link) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.innerHTML = msg + (link ? ` <a href="${link[1]}">${link[0]} →</a>` : '');
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 3200);
  }

  /* Cart: items = [{key, type:'product'|'puja', id, qty, opts}] */
  const cart = {
    items: () => store.get('cart', []),
    save(items) { store.set('cart', items); this.badge(true); },
    count() { return this.items().reduce((n, i) => n + i.qty, 0); },
    add(type, id, qty = 1, opts = {}) {
      const items = this.items();
      const key = type + ':' + id + ':' + JSON.stringify(opts);
      const f = items.find(i => i.key === key);
      if (f && type === 'product') f.qty += qty; else if (!f) items.push({ key, type, id, qty, opts });
      this.save(items);
      const name = type === 'puja' ? ISH.puja(id).name : ISH.product(id).name;
      toast(`<b>${name}</b> added to your cart.`, ['View cart', 'cart.html']);
    },
    setQty(key, qty) { const items = this.items(); const f = items.find(i => i.key === key); if (f) f.qty = Math.max(1, qty); this.save(items); },
    remove(key) { this.save(this.items().filter(i => i.key !== key)); },
    clear() { this.save([]); },
    line(i) {
      if (i.type === 'puja') { const p = ISH.puja(i.id); const pk = ISH.PACKAGES.find(x => x.id === (i.opts.pkg || 'single')); return { name: p.name, img: p.img, sub: `${pk.name} · ${i.opts.date || ''} · ${p.city}${i.opts.name ? ' · for ' + i.opts.name : ''}${i.opts.dak ? ' · dakshina ₹' + i.opts.dak : ''}`, price: p.price + pk.add + (i.opts.dak || 0), href: 'puja.html?id=' + p.id }; }
      const p = ISH.product(i.id); const o = i.opts || {}; return { name: p.name, img: p.img, sub: [o.setting, o.energise ? 'Energised for ' + o.energise : '', o.setting ? '' : p.sub].filter(Boolean).join(' · '), price: p.price + (o.add || 0), href: 'product.html?id=' + p.id };
    },
    total() { return this.items().reduce((t, i) => t + this.line(i).price * i.qty, 0); },
    badge(bump) {
      const el = $('#cartCount'); if (!el) return;
      el.textContent = this.count();
      if (bump) { el.classList.add('bump'); setTimeout(() => el.classList.remove('bump'), 250); }
    },
  };
  cart.badge();

  /* Favourites: saved product ids in localStorage */
  const favs = {
    ids() { return store.get('favs', []); },
    has(id) { return this.ids().includes(id); },
    toggle(id) { const a = this.ids(), i = a.indexOf(id); i < 0 ? a.push(id) : a.splice(i, 1); store.set('favs', a); this.sync(); return i < 0; },
    sync() {
      const n = this.ids().length, el = $('#favCount');
      if (el) { el.textContent = n; el.hidden = !n; }
      $$('[data-fav]').forEach(b => { const on = this.has(b.dataset.fav); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', (on ? 'Remove from favourites: ' : 'Add to favourites: ') + (b.dataset.name || '')); });
    },
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-fav]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const on = favs.toggle(b.dataset.fav);
    toast(on ? 'Saved to your favourites' : 'Removed from favourites');
    b.classList.add('pop'); setTimeout(() => b.classList.remove('pop'), 350);
    document.dispatchEvent(new CustomEvent('favschange', { detail: { id: b.dataset.fav, on } }));
  });
  // cards are rendered by page scripts after load, so re-sync when the DOM changes
  new MutationObserver(() => { clearTimeout(favs._t); favs._t = setTimeout(() => favs.sync(), 30); }).observe(document.body, { childList: true, subtree: true });
  addEventListener('DOMContentLoaded', () => favs.sync());
  favs.sync();

  /* Wallet */
  const wallet = {
    bal: () => store.get('wallet', 0),
    txns: () => store.get('txns', []),
    add(amt, label) { store.set('wallet', this.bal() + amt); store.set('txns', [{ t: label, amt, when: Date.now() }, ...this.txns()]); this.badge(); },
    badge() { const el = $('#walletBal'); if (el) el.textContent = inr(this.bal()).replace('₹', '₹ '); },
  };
  wallet.badge();

  /* Saved delivery addresses, shared by checkout and My account. Exactly one is the default. */
  const addresses = {
    list() {
      let L = store.get('addrs', []); if (!Array.isArray(L)) L = [];
      // older checkouts kept a single address under "addr": move it across once
      const old = store.get('addr', null);
      if (old) {
        if (old.line && !L.some(a => a.line === old.line && a.pin === old.pin)) L.push({ id: 'a1', label: 'Home', ...old });
        localStorage.removeItem('ish_addr'); store.set('addrs', L);
      }
      if (L.length && !L.some(a => a.def)) L[0].def = true;
      return L.sort((a, b) => !!b.def - !!a.def);
    },
    save(a) {
      const L = this.list(), id = a.id || 'a' + Date.now() + Math.floor(Math.random() * 1000);
      const i = L.findIndex(x => x.id === id), next = { ...L[i], ...a, id, def: a.def || !L.length || !!(L[i] && L[i].def) };
      if (next.def) L.forEach(x => x.def = false);
      i < 0 ? L.push(next) : L[i] = next;
      store.set('addrs', L); return id;
    },
    remove(id) { const L = this.list().filter(a => a.id !== id); if (L.length && !L.some(a => a.def)) L[0].def = true; store.set('addrs', L); },
    setDefault(id) { store.set('addrs', this.list().map(a => ({ ...a, def: a.id === id }))); },
  };
  const STATES = ['Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu & Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Other'];
  const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* Delivery estimate. PLACEHOLDER: there is no courier service yet, so this derives a date from the
     PIN code's first digit. Replace the body of estimateDelivery with the real courier call; it must
     resolve to a Date, resolve to null when the PIN can't be estimated, or reject if the call fails. */
  const TRANSIT_DAYS = { 1: 4, 2: 4, 3: 5, 4: 4, 5: 5, 6: 6, 7: 7, 8: 6 };
  function estimateDelivery(pin) {
    return new Promise(resolve => setTimeout(() => {
      // no estimate for army post (9xxxxx) or island PIN codes (Andaman 744, Lakshadweep 6825)
      let left = /^(744|6825)/.test(pin) ? 0 : TRANSIT_DAYS[pin[0]];
      if (!left) return resolve(null);
      const d = new Date();
      while (left) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0) left--; } // couriers don't deliver on Sundays
      resolve(d);
    }, 700));
  }

  /* User */
  const user = { get: () => store.get('user', null), set: u => store.set('user', u), out: () => localStorage.removeItem('ish_user') };

  /* Dates */
  const DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function nextDays(weekday, n = 3) {
    const out = [], d = new Date(); let add = (weekday - d.getDay() + 7) % 7; if (add === 0 && d.getHours() >= 10) add = 7;
    d.setDate(d.getDate() + add);
    for (let i = 0; i < n; i++) { const x = new Date(d); x.setDate(d.getDate() + i * 7); out.push(x); }
    return out;
  }
  const fmtDate = d => DN[d.getDay()] + ', ' + d.getDate() + ' ' + d.toLocaleDateString('en-IN', { month: 'short' });

  /* Shared card renderers */
  const stars = r => '★★★★★'.slice(0, Math.round(r)) + '<span class="off">' + '★★★★★'.slice(Math.round(r)) + '</span>';
  function statusOf(a) {
    if (a.status === 'online') return ['', '● Online', 'Call now'];
    if (a.status === 'busy') return ['busy', `● Wait ~${a.wait} min`, 'Join queue'];
    return ['off', `● Back at ${a.back}`, 'Notify me'];
  }
  function astroCard(a) {
    const [cls, label, cta] = statusOf(a);
    return `<article class="astro rv" data-id="${a.id}">
      <div class="astro-top"><a href="astrologer.html?id=${a.id}" class="mono ${cls}"><img src="${ISH.U(a.img, 160, 160, 1)}" alt="${a.name}" loading="lazy"></a><div class="rating"><b>${a.rating} <i>★</i></b>${a.reviews.toLocaleString('en-IN')} reviews</div></div>
      <h4><a href="astrologer.html?id=${a.id}">${a.name}</a></h4>
      <div class="skills">${a.skills.map(s => ISH.SKILLS[s]).join(' · ')}</div>
      <div class="langs">${a.langs.join(', ')} · ${a.exp} yrs</div>
      <div class="row"><span class="price">${a.was ? `<s>₹${a.was}</s>` : ''}<b>₹${a.price}</b>/min</span><span class="status ${cls}">${label}</span></div>
      <div class="acts"><a class="pri" href="${a.status === 'offline' ? 'astrologer.html?id=' + a.id : 'astrologer.html?id=' + a.id + '&start=1'}">${cta}</a><a href="astrologer.html?id=${a.id}">Profile</a></div>
    </article>`;
  }
  function productCard(p) {
    return `<div class="product rv" data-id="${p.id}">
      <div class="p-img"><a href="product.html?id=${p.id}" class="p-link" aria-label="${p.name}"><img src="${ISH.U(p.img, 600, 750)}" alt="${p.name}" loading="lazy"></a>${p.tag ? `<span class="p-tag${p.tag === "Astrologer's pick" ? ' rec' : ''}">${p.tag}</span>` : ''}
      <button class="p-fav" data-fav="${p.id}" data-name="${p.name}" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 20.5s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7.7a4.2 4.2 0 0 1 7.5 2.5c0 5.7-7.5 10.3-7.5 10.3Z"/></svg></button></div>
      <a href="product.html?id=${p.id}" class="p-info"><div><h4>${p.name}</h4><div class="sub">${p.sub}</div></div><span class="pr">${inr(p.price)}</span></a>
      <button class="p-add" data-add="${p.id}" aria-label="Add ${p.name} to cart">Add to cart</button>
    </div>`;
  }
  // delegated add-to-cart for any [data-add]
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    e.preventDefault();
    cart.add('product', b.dataset.add, 1);
    const t = b.innerHTML; b.textContent = 'Added ✓'; b.classList.add('done');
    setTimeout(() => { b.innerHTML = t; b.classList.remove('done'); }, 1500);
  });

  /* Modal helper: <div class="modal" id="x"><div class="modal-box">…<button data-close>…</button></div></div> */
  function openModal(id) { const m = document.getElementById(id); m.classList.add('open'); document.body.style.overflow = 'hidden'; const f = m.querySelector('input,select,textarea,button'); f && setTimeout(() => f.focus(), 50); }
  function closeModal(m) { m.classList.remove('open'); document.body.style.overflow = ''; }
  document.addEventListener('click', e => {
    const m = e.target.closest('.modal'); if (!m) return;
    if (e.target === m || e.target.closest('[data-close]')) closeModal(m);
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') $$('.modal.open').forEach(closeModal); });


  /* Site search: header icon or "/" key */
  const sBtn = $('.icon-btn[aria-label="Search"]');
  if (sBtn) {
    const ov = document.createElement('div'); ov.className = 'srch'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Search Ishavya');
    ov.innerHTML = `<div class="srch-box"><label class="srch-in"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" placeholder="Search astrologers, gemstones, pujas, articles…" aria-label="Search"><kbd>Esc</kbd></label><div class="srch-res"></div></div>`;
    document.body.appendChild(ov);
    const inp = $('input', ov), res = $('.srch-res', ov);
    const SUGG = ['Rudraksha', 'Neelam', 'Shani', 'Tarot', 'Marriage', 'Rudrabhishek', 'Vastu'];
    const has = (q, ...f) => f.join(' ').toLowerCase().includes(q);
    function run() {
      const q = inp.value.trim().toLowerCase();
      if (!q) { res.innerHTML = `<h6>Popular searches</h6><div class="srch-sugg">${SUGG.map(x => `<button class="chip" data-q="${x}">${x}</button>`).join('')}</div>`; return; }
      const A = ISH.ASTROS.filter(a => has(q, a.name, a.skills.map(k => ISH.SKILLS[k]).join(' '), a.langs.join(' '), a.concerns.join(' '), a.city)).slice(0, 4);
      const P = ISH.PRODUCTS.filter(p => has(q, p.name, p.sub, p.planet || '', ISH.CATS[p.cat], (p.for || []).join(' '))).slice(0, 5);
      const J = ISH.PUJAS.filter(p => has(q, p.name, p.temple, p.city, p.for)).slice(0, 4);
      const B = ISH.POSTS.filter(p => has(q, p.title, p.cat)).slice(0, 3);
      const sec = (t, L, f) => L.length ? `<h6>${t}</h6>` + L.map(f).join('') : '';
      res.innerHTML = sec('Astrologers', A, a => `<a href="astrologer.html?id=${a.id}"><img class="r" src="${ISH.U(a.img, 88, 88, 1)}" alt=""><div><b>${a.name}</b><small>${a.skills.map(k => ISH.SKILLS[k]).join(' · ')} · ${a.exp} yrs</small></div><span class="pr">₹${a.price}/min</span></a>`)
        + sec('Shop', P, p => `<a href="product.html?id=${p.id}"><img src="${ISH.U(p.img, 88, 88)}" alt=""><div><b>${p.name}</b><small>${ISH.CATS[p.cat]} · ${p.sub}</small></div><span class="pr">${inr(p.price)}</span></a>`)
        + sec('Pujas', J, p => `<a href="puja.html?id=${p.id}"><img src="${ISH.U(p.img, 88, 88)}" alt=""><div><b>${p.name}</b><small>${p.temple} · ${p.city}</small></div><span class="pr">${inr(p.price)}</span></a>`)
        + sec('Blog', B, p => `<a href="article.html?id=${p.id}"><img src="${ISH.U(p.img, 88, 88)}" alt=""><div><b>${p.title}</b><small>${p.cat} · ${p.mins} min read</small></div><span></span></a>`)
        || `<p style="padding:24px 10px;color:var(--muted)">Nothing found for “${inp.value.replace(/</g, '&lt;')}”. Try <a href="astrologers.html" style="display:inline;padding:0;text-decoration:underline">asking an astrologer</a>.</p>`;
    }
    const open = () => { ov.classList.add('open'); document.body.style.overflow = 'hidden'; run(); setTimeout(() => inp.focus(), 30); };
    const close = () => { ov.classList.remove('open'); document.body.style.overflow = ''; };
    sBtn.addEventListener('click', open);
    inp.addEventListener('input', run);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { const a = $('.srch-res a[href]', ov); if (a) location.href = a.getAttribute('href'); } });
    ov.addEventListener('click', e => { const c = e.target.closest('[data-q]'); if (c) { inp.value = c.dataset.q; run(); inp.focus(); return; } if (e.target === ov) close(); });
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && ov.classList.contains('open')) close();
      if (e.key === '/' && !ov.classList.contains('open') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); open(); }
    });
  }

  Object.assign(window.ISH, { favs, addresses, STATES, esc, estimateDelivery, $, $$, inr, qp, store, toast, cart, wallet, user, reveal, nextDays, fmtDate, stars, statusOf, astroCard, productCard, openModal, closeModal });
})();
