/* BaseCalculator — shared UI helpers, nav and entrance motion. */
(function () {
  'use strict';
  const UI = (window.HT_UI = {});

  /* Element builder. Strings become text nodes, so data never becomes markup. */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'style' && typeof v === 'object') { for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv; } }
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k === 'value') el.value = v;
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid.nodeType ? kid : String(kid));
    }
    return el;
  }
  UI.h = h;

  const ICONS = {
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg>',
    arrow: '<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>'
  };
  UI.icon = function (name) {
    const s = document.createElement('span');
    s.setAttribute('aria-hidden', 'true');
    s.style.display = 'contents';
    s.innerHTML = ICONS[name] || '';
    return s;
  };

  /* Segmented choice: buttons with aria-pressed inside a labelled group. */
  UI.seg = function (label, options, value, onChange, extraClass) {
    const wrap = h('div', { class: 'tabs' + (extraClass ? ' ' + extraClass : ''), role: 'group', 'aria-label': label });
    const btns = options.map((o) => {
      const b = h('button', { type: 'button', class: 'tab', 'aria-pressed': String(o.value === value), 'data-v': o.value }, o.label);
      b.addEventListener('click', () => {
        btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        onChange(o.value);
      });
      return b;
    });
    btns.forEach((b) => wrap.append(b));
    wrap.set = (v) => btns.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === String(v))));
    return wrap;
  };

  UI.field = function (label, control, hint) {
    return h('div', { class: 'fld' }, h('div', { class: 'fld-label' }, h('span', null, label), hint ? h('span', { class: 'hint' }, hint) : null), control);
  };

  UI.meter = function (pct, cls, markPct) {
    const m = h('div', { class: 'meter' + (cls ? ' ' + cls : ''), role: 'presentation' });
    const i = h('i');
    m.append(i);
    if (markPct != null) m.append(h('span', { class: 'mark', style: { left: Math.min(100, markPct * 100) + '%' } }));
    requestAnimationFrame(() => { i.style.width = Math.max(0, Math.min(1, pct)) * 100 + '%'; });
    return m;
  };

  UI.kpis = function (list) {
    const k = h('div', { class: 'kpis', style: { '--k': list.length } });
    list.forEach(([label, val]) => k.append(h('div', { class: 'kpi' }, h('span', null, label), h('b', null, val))));
    return k;
  };

  UI.store = {
    get(key, fallback) { try { const v = localStorage.getItem('bc:' + key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; } },
    set(key, val) { try { localStorage.setItem('bc:' + key, JSON.stringify(val)); } catch (e) { /* storage blocked */ } }
  };

  UI.copy = async function (text) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch (e) { /* fall through */ }
    try {
      const ta = h('textarea', { style: { position: 'fixed', top: '-1000px', opacity: '0' } });
      ta.value = text;
      document.body.append(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  };

  UI.download = function (filename, data, mime) {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: filename });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  /* Dark share box with a copy button (the tasteskill install bar). */
  UI.codebox = function (text, label) {
    const live = h('span', { class: 'sr-only', 'aria-live': 'polite' });
    const ico = h('span', { class: 'copy-ico' }, UI.icon('copy'));
    const btn = h('button', { type: 'button', class: 'codebox', 'data-copied': 'false', 'aria-label': (label || 'Copy') + ': ' + text.replace(/\n/g, ' ') }, h('code', null, text), ico, live);
    btn.addEventListener('click', async () => {
      const ok = await UI.copy(text);
      btn.dataset.copied = String(ok);
      ico.replaceChildren(UI.icon(ok ? 'check' : 'copy'));
      live.textContent = ok ? 'Copied to clipboard' : 'Copy failed. Select the text instead.';
      setTimeout(() => { btn.dataset.copied = 'false'; ico.replaceChildren(UI.icon('copy')); }, 1800);
    });
    return btn;
  };

  UI.flash = function (btn, okText) {
    const old = btn.dataset.label || btn.textContent;
    btn.dataset.label = old;
    btn.replaceChildren(UI.icon('check'), okText);
    setTimeout(() => btn.replaceChildren(document.createTextNode(old)), 1600);
  };

  UI.mount = function (name, fn) {
    const frag = document.querySelector('.frag[data-tool="' + name + '"]');
    if (!frag) return;
    const body = frag.querySelector('[data-body]');
    const status = frag.querySelector('[data-status]');
    body.replaceChildren();
    try { fn({ frag, body, status }); } catch (e) {
      body.replaceChildren(h('p', { class: 'callout' }, 'Something went wrong loading this tool. Reload the page to try again.'));
      console.error(e);
    }
  };

  UI.r1 = (n) => (Math.round(n * 10) / 10).toLocaleString('en-US');
  UI.int = (n) => Math.round(n).toLocaleString('en-US');
  UI.money = (n) => '$' + n.toFixed(2);
  UI.prefersReduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Nav ---------- */
  function initNav() {
    const nav = document.getElementById('nav');
    const hero = document.getElementById('hero-top');
    if (!nav || !hero) return;
    let ticking = false;
    const update = () => {
      ticking = false;
      const limit = hero.offsetHeight * 0.62;
      nav.classList.toggle('on-light', window.scrollY > limit);
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();

    const btn = nav.querySelector('.nav-menu-btn');
    const panel = document.getElementById('nav-panel');
    const set = (open) => {
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      panel.dataset.open = String(open);
    };
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    panel.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.dataset.open === 'true') { set(false); btn.focus(); } });
    document.addEventListener('click', (e) => { if (panel.dataset.open === 'true' && !nav.contains(e.target)) set(false); });
  }

  /* ---------- Entrance (once, on load) ---------- */
  function initEnter() {
    const go = () => requestAnimationFrame(() => document.documentElement.classList.add('enter-ready'));
    if (document.fonts && document.fonts.ready) {
      Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 500))]).then(go);
    } else go();
  }

  document.addEventListener('DOMContentLoaded', () => { initNav(); initEnter(); });
})();
