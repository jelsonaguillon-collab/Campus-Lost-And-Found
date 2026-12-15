/* CSU Lost and Found: script.js
   Works with index.html + style.css. No libraries.
   Data is saved in the browser (localStorage). Swap the load/save
   functions for a real backend later. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Config (edit freely) ---------- */
  const CATEGORIES = [
    { name: 'IDs & Cards', icon: '🪪' },
    { name: 'Keys', icon: '🔑' },
    { name: 'Phones & Gadgets', icon: '📱' },
    { name: 'Wallets & Bags', icon: '👜' },
    { name: 'Books & Notebooks', icon: '📓' },
    { name: 'Clothing', icon: '🧥' },
    { name: 'Umbrellas & Bottles', icon: '☂️' },
    { name: 'Other', icon: '📦' }
  ];
  const LOCATIONS = [
    'Main Gate', 'Library', 'Canteen', 'Gymnasium', 'Admin Building',
    'College of Computing and Information Sciences',
    'College of Engineering and Geosciences',
    'College of Education', 'Other'
  ];
  const KEY = 'csu-lf-items-v1';
  const HEADLINE = "Lost something on campus? Let's get it back to you.";

  /* ---------- Helpers ---------- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const iconOf = cat => (CATEGORIES.find(c => c.name === cat) || {}).icon || '📦';
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => ymd(new Date());
  const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d); };
  const fmtDate = s => new Date(s + 'T00:00:00').toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  /* ---------- Data ---------- */
  const seed = () => [
    { id: uid(), type: 'Lost', status: 'Lost', name: 'Black wallet', cat: 'Wallets & Bags', desc: 'Black leather wallet with a blue ID lace attached. Has a school ID inside.', loc: 'Canteen', date: daysAgo(1), who: 'Maria S.', contact: 'maria@example.com', photo: '' },
    { id: uid(), type: 'Found', status: 'Found', name: 'Set of keys', cat: 'Keys', desc: 'Three keys on a red ring with a small turtle keychain.', loc: 'Library', date: daysAgo(2), who: 'Security Office', contact: '09123 456 789', photo: '' },
    { id: uid(), type: 'Found', status: 'Found', name: 'Blue umbrella', cat: 'Umbrellas & Bottles', desc: 'Large blue folding umbrella, wooden handle.', loc: 'Main Gate', date: daysAgo(4), who: 'Jun R.', contact: 'jun@example.com', photo: '' },
    { id: uid(), type: 'Lost', status: 'Claimed', name: 'Scientific calculator', cat: 'Phones & Gadgets', desc: 'Casio fx-991, name sticker on the back.', loc: 'College of Engineering and Geosciences', date: daysAgo(9), who: 'Ana P.', contact: 'ana@example.com', photo: '' }
  ];
  const load = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(raw)) return raw;
    } catch (e) { /* storage blocked or corrupt */ }
    return seed();
  };
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(items)); }
    catch (e) { toast('Could not save. The photo may be too large.'); }
  };
  let items = load();

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('on'), 2800);
  }

  /* ---------- Navbar ---------- */
  const nav = $('#nav'), burger = $('#burger'), menu = $('#menu');
  const onScroll = () => nav.classList.toggle('solid', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  const setMenu = open => {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
  };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Typed headline ---------- */
  const typed = $('#typed');
  if (reduceMotion) typed.textContent = HEADLINE;
  else {
    let i = 0;
    (function type() {
      typed.textContent = HEADLINE.slice(0, ++i);
      if (i < HEADLINE.length) setTimeout(type, 45);
    })();
  }

  /* ---------- Stats count-up ---------- */
  const statValues = () => ({
    total: items.length,
    claimed: items.filter(i => i.status === 'Claimed').length,
    open: items.filter(i => i.status !== 'Claimed').length
  });
  function updateStats(animate = true) {
    const v = statValues();
    $$('[data-count]').forEach(el => {
      const to = v[el.dataset.count] ?? 0;
      const from = parseInt(el.textContent, 10) || 0;
      if (!animate || reduceMotion || from === to) { el.textContent = to; return; }
      const start = performance.now(), dur = 900;
      const step = now => {
        const p = Math.min((now - start) / dur, 1);
        el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  /* ---------- Fill selects ---------- */
  const opts = list => list.map(v => `<option>${esc(v)}</option>`).join('');
  $('#fCat').insertAdjacentHTML('beforeend', opts(CATEGORIES.map(c => c.name)));
  $('#fLoc').insertAdjacentHTML('beforeend', opts(LOCATIONS));
  $('#catSel').innerHTML = opts(CATEGORIES.map(c => c.name));
  $('#locSel').innerHTML = opts(LOCATIONS);
  $('#dateIn').value = today();
  $('#dateIn').max = today();
  $('#fDate').max = today();

  /* ---------- Render gallery ---------- */
  const grid = $('#grid'), countEl = $('#count');
  const admin = $('#admin');

  function filtered() {
    const q = $('#q').value.trim().toLowerCase();
    const cat = $('#fCat').value, st = $('#fStatus').value;
    const loc = $('#fLoc').value, since = $('#fDate').value;
    return items
      .filter(i =>
        (!q || [i.name, i.desc, i.cat, i.loc].join(' ').toLowerCase().includes(q)) &&
        (!cat || i.cat === cat) &&
        (!st || i.status === st) &&
        (!loc || i.loc === loc) &&
        (!since || i.date >= since))
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  function cardHTML(i, idx) {
    const media = i.photo
      ? `<img src="${esc(i.photo)}" alt="${esc(i.name)}" loading="lazy">`
      : `<span aria-hidden="true">${iconOf(i.cat)}</span>`;
    return `<article class="card" style="animation-delay:${Math.min(idx, 8) * 50}ms">
      <div class="ph">${media}</div>
      <div class="cb">
        <span class="badge b-${i.status}">${i.status}</span>
        <h3>${esc(i.name)}</h3>
        <p>${esc(i.desc.length > 90 ? i.desc.slice(0, 90) + '…' : i.desc)}</p>
        <p>${esc(i.loc)} · ${fmtDate(i.date)}</p>
      </div>
      <button class="btn line" type="button" data-id="${i.id}">View details</button>
    </article>`;
  }

  function draw() {
    const list = filtered();
    grid.innerHTML = list.length
      ? list.map(cardHTML).join('')
      : `<div class="empty"><p><b>No items match your search.</b></p><p class="muted">Try clearing a filter, or report the item yourself.</p></div>`;
    countEl.textContent = `${list.length} of ${items.length} item${items.length === 1 ? '' : 's'} shown`;
  }

  function render(fade = false) {
    if (fade && !reduceMotion) {
      grid.classList.add('swap');
      setTimeout(() => { draw(); grid.classList.remove('swap'); }, 150);
    } else draw();
  }

  let ft;
  $('#filters').addEventListener('input', () => { clearTimeout(ft); ft = setTimeout(() => render(true), 120); });
  $('#filters').addEventListener('change', () => render(true));

  /* ---------- Modal ---------- */
  const modal = $('#modal'), mBody = $('#mBody');
  function openItem(id) {
    const i = items.find(x => x.id === id);
    if (!i) return;
    const media = i.photo
      ? `<img src="${esc(i.photo)}" alt="${esc(i.name)}">`
      : `<div class="ph" aria-hidden="true">${iconOf(i.cat)}</div>`;
    mBody.innerHTML = `
      ${media}
      <span class="badge b-${i.status}">${i.status}</span>
      <h3 id="mTitle">${esc(i.name)}</h3>
      <p>${esc(i.desc)}</p>
      <p class="muted"><b>Category:</b> ${esc(i.cat)}<br>
        <b>${i.type === 'Found' ? 'Found' : 'Lost'} at:</b> ${esc(i.loc)}<br>
        <b>Date:</b> ${fmtDate(i.date)}<br>
        <b>Posted by:</b> ${esc(i.who)}<br>
        <b>Contact:</b> ${esc(i.contact)}</p>
      <div class="mrow">
        ${i.status !== 'Claimed' ? `<button class="btn green" type="button" data-act="claim" data-id="${i.id}">Mark as claimed</button>` : ''}
        ${admin.checked ? `<button class="btn line" type="button" data-act="del" data-id="${i.id}">Delete post</button>` : ''}
        <button class="btn line" type="button" data-act="close">Close</button>
      </div>`;
    modal.showModal();
  }

  grid.addEventListener('click', e => {
    const b = e.target.closest('button[data-id]');
    if (b) openItem(b.dataset.id);
  });

  modal.addEventListener('click', e => {
    if (e.target === modal) return modal.close();          // backdrop click
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const act = b.dataset.act, id = b.dataset.id;
    if (act === 'close') return modal.close();
    const i = items.find(x => x.id === id);
    if (!i) return;
    if (act === 'claim') {
      i.status = 'Claimed';
      toast('Marked as claimed. Thank you!');
    }
    if (act === 'del') {
      if (!admin.checked) return;
      items = items.filter(x => x.id !== id);
      toast('Post deleted.');
    }
    save(); modal.close(); render(); updateStats();
  });

  /* ---------- Report form ---------- */
  const form = $('#form'), preview = $('#preview'), photoIn = $('#photo');
  let photoData = '';

  // Hero buttons preselect Lost / Found
  $$('.cta [data-type]').forEach(a => a.addEventListener('click', () => {
    const r = $(`input[name="type"][value="${a.dataset.type}"]`);
    if (r) r.checked = true;
  }));

  // Photo preview + downscale so it fits in localStorage
  photoIn.addEventListener('change', () => {
    const f = photoIn.files[0];
    photoData = ''; preview.hidden = true;
    if (!f) return;
    if (!f.type.startsWith('image/')) { toast('Please choose an image file.'); photoIn.value = ''; return; }
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 640, s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        photoData = c.toDataURL('image/jpeg', 0.72);
        preview.src = photoData; preview.hidden = false;
      };
      img.onerror = () => toast('That image could not be read.');
      img.src = fr.result;
    };
    fr.readAsDataURL(f);
  });

  const validContact = v => {
    v = v.trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || v.replace(/\D/g, '').length >= 10;
  };

  function setErr(field, msg) {
    const small = field.parentElement.querySelector('.err');
    if (small) small.textContent = msg;
    field.classList.toggle('bad', !!msg);
    field.setAttribute('aria-invalid', !!msg);
  }

  function validate() {
    const f = form.elements;
    let ok = true;
    const need = (el, msg, test = el.value.trim()) => {
      const bad = !test; setErr(el, bad ? msg : ''); if (bad) ok = false; return !bad;
    };
    need(f.name, 'Enter the item name.');
    need(f.desc, 'Add a short description.');
    need(f.who, 'Enter your name.');
    if (need(f.date, 'Pick a date.')) {
      if (f.date.value > today()) { setErr(f.date, 'Date cannot be in the future.'); ok = false; }
    }
    if (need(f.contact, 'Enter an email or phone number.')) {
      if (!validContact(f.contact.value)) { setErr(f.contact, 'Use a valid email or phone number.'); ok = false; }
    }
    return ok;
  }

  // Clear an error as soon as the user edits the field
  form.addEventListener('input', e => { if (e.target.classList.contains('bad')) setErr(e.target, ''); });

  let okTimer;
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!validate()) { const first = $('.bad', form); if (first) first.focus(); return; }
    const f = form.elements;
    const type = f.type.value; // RadioNodeList value
    items.unshift({
      id: uid(), type, status: type,
      name: f.name.value.trim(), cat: f.cat.value, desc: f.desc.value.trim(),
      loc: f.loc.value, date: f.date.value,
      who: f.who.value.trim(), contact: f.contact.value.trim(), photo: photoData
    });
    save();
    form.reset();
    photoData = ''; preview.hidden = true;
    $('#dateIn').value = today();
    $$('.err', form).forEach(s => s.textContent = '');
    // clear filters so the new post is visible
    $('#filters').reset();
    render(); updateStats();
    const ok = $('#ok'); ok.hidden = false;
    clearTimeout(okTimer); okTimer = setTimeout(() => ok.hidden = true, 6000);
    toast(`${type} report posted.`);
  });

  /* ---------- Button ripple ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('.btn');
    if (!b || reduceMotion) return;
    const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height);
    const s = document.createElement('span');
    s.className = 'ripple';
    s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    b.appendChild(s);
    s.addEventListener('animationend', () => s.remove());
  });

  /* ---------- Scroll reveal ---------- */
  const rv = $$('.rv');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { threshold: 0.12 });
    rv.forEach(el => io.observe(el));
  } else rv.forEach(el => el.classList.add('in'));

  /* ---------- Admin mode ---------- */
  admin.addEventListener('change', () =>
    toast(admin.checked ? 'Admin mode on: you can delete posts.' : 'Admin mode off.'));

  /* ---------- Init ---------- */
  render();
  // start stats from 0 and count up when the hero is on screen
  updateStats(true);
})();