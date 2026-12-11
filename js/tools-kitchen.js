/* BaseCalculator — kitchen tools: fridge-to-plate, craving swap, label decoder. */
(function () {
  'use strict';
  const D = window.HT_DATA, C = window.HT_CALC, UI = window.HT_UI, h = UI.h;

  /* Set this to your weekly meal planner page to show a "Plan the whole week" link under each recipe. */
  const MEAL_PLANNER_URL = '';
  /* OCR runs in the browser; the photo never leaves the device. Pinned version. */
  const TESSERACT_SRC = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';

  /* ============ 05 Fridge to plate ============ */
  function fridge({ body, status }) {
    const QUICK = ['eggs', 'chicken', 'tofu', 'chickpeas', 'blackbeans', 'salmon', 'yogurt', 'spinach', 'broccoli', 'pepper', 'tomatoes', 'mushrooms', 'sweetpotato', 'avocado', 'rice', 'pasta', 'tortillas', 'bread'];
    const st = { items: ['chickpeas', 'spinach', 'rice', 'feta'], extras: [], goal: 'fiber', made: true };
    const out = h('div', { class: 'out', 'aria-live': 'polite' });
    const listId = 'fridge-options';
    const datalist = h('datalist', { id: listId }, D.fridgeItems.map((f) => h('option', { value: f.name })));
    const input = h('input', { class: 'input', type: 'text', list: listId, placeholder: 'Type an ingredient, e.g. zucchini', autocomplete: 'off', 'aria-label': 'Add an ingredient' });
    const addBtn = h('button', { type: 'button', class: 'btn btn-soft btn-sm' }, 'Add');
    const chosen = h('div', { class: 'actions', 'aria-live': 'polite' });
    const grid = h('div', { class: 'picks dense', role: 'group', 'aria-label': 'Common ingredients' });
    const tiles = QUICK.map((id) => {
      const f = C.byId(D.fridgeItems, id);
      const b = h('button', { type: 'button', class: 'pick', 'aria-pressed': 'false' }, h('span', { class: 'em', 'aria-hidden': 'true' }, f.emoji), f.name);
      b.dataset.id = id;
      b.addEventListener('click', () => toggle(id));
      return b;
    });
    tiles.forEach((t) => grid.append(t));
    const goal = UI.seg('Goal', [
      { label: 'High-fiber', value: 'fiber' }, { label: 'Anti-inflammatory', value: 'inflammation' }, { label: 'High-protein', value: 'protein' }
    ], st.goal, (v) => { st.goal = v; if (st.made) render(); }, 'full');

    function total() { return st.items.length + st.extras.length; }
    function toggle(id) {
      if (st.items.includes(id)) st.items = st.items.filter((x) => x !== id);
      else if (total() < 4) st.items.push(id);
      sync(); if (st.made) render();
    }
    function addTyped() {
      const v = input.value.trim();
      if (!v || total() >= 4) return;
      const low = v.toLowerCase();
      const esc = low.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const word = new RegExp('(^|\\s)' + esc);
      const match = D.fridgeItems.find((f) => f.name.toLowerCase() === low || f.id === low) ||
        D.fridgeItems.find((f) => word.test(f.name.toLowerCase()));
      if (match) { if (!st.items.includes(match.id)) st.items.push(match.id); }
      else if (!st.extras.includes(v)) st.extras.push(v);
      input.value = '';
      sync(); if (st.made) render();
    }
    addBtn.addEventListener('click', addTyped);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addTyped(); } });

    function sync() {
      tiles.forEach((t) => {
        const on = st.items.includes(t.dataset.id);
        t.setAttribute('aria-pressed', String(on));
        t.disabled = !on && total() >= 4;
      });
      chosen.replaceChildren(...st.items.map((id) => C.byId(D.fridgeItems, id)).map((f) => chip(f.emoji + ' ' + f.name, () => toggle(f.id))),
        ...st.extras.map((x) => chip('🛒 ' + x, () => { st.extras = st.extras.filter((y) => y !== x); sync(); if (st.made) render(); })));
      if (!total()) chosen.append(h('span', { class: 'muted' }, 'Nothing picked yet.'));
      status.textContent = total() + ' of 4';
      status.className = 'chip' + (total() >= 2 ? ' ok' : '');
      input.disabled = total() >= 4;
      addBtn.disabled = total() >= 4;
    }
    function chip(text, onRemove) {
      const x = h('button', { type: 'button', class: 'btn btn-soft btn-sm', 'aria-label': 'Remove ' + text.replace(/^\S+ /, '') }, text, h('span', { 'aria-hidden': 'true', style: { color: 'var(--text-3)' } }, '×'));
      x.addEventListener('click', onRemove);
      return x;
    }

    body.append(
      UI.field('What is in your fridge?', h('div', { class: 'unit-row' }, input, addBtn, datalist), 'up to 4'),
      chosen, grid,
      UI.field('Goal', goal),
      out
    );

    function render() {
      const r = C.makeRecipe(st.items, st.goal, st.extras);
      if (!r) {
        out.replaceChildren(h('p', { class: 'muted' }, 'Pick at least two ingredients and your recipe appears here.'));
        return;
      }
      const boost = r.boost;
      const parts = [
        h('div', { class: 'out-head' },
          h('div', null, h('div', { class: 'recipe-title' }, r.title)),
          h('span', { class: 'chip label' }, '⏱ ' + r.minutes + ' min')),
        h('ul', { class: 'ing', 'aria-label': 'Ingredients' }, r.ingredients.map((i) => h('li', null, h('span', { class: 'em', 'aria-hidden': 'true' }, i.emoji), h('span', null, i.name), h('span', null, i.amount)))),
        h('ol', { class: 'steps' }, r.steps.map((s) => h('li', null, s))),
        UI.kpis([['Calories', r.macro.kcal], ['Protein', r.macro.p + ' g'], ['Carbs', r.macro.c + ' g'], ['Fat', r.macro.f + ' g'], ['Fiber', r.macro.fib + ' g']]),
        h('p', { class: 'callout ' + (r.check.ok ? 'good' : '') }, (r.check.ok ? '✓ ' : '') + cap(r.check.text) + '. Boost it with ' + boost.name + ' for ' + boost.gain + '. ' + boost.note)
      ];
      if (MEAL_PLANNER_URL) parts.push(h('a', { class: 'link', href: MEAL_PLANNER_URL }, 'Plan the whole week', UI.icon('arrow')));
      out.replaceChildren(...parts);
    }
    sync(); render();
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* Sponsored card from the page's <template id="promo-tpl"> (set in scripts/build-pages.mjs), or nothing. */
  function promo() {
    const tpl = document.getElementById('promo-tpl');
    return tpl ? tpl.content.firstElementChild.cloneNode(true) : null;
  }

  /* ============ 06 Craving swap ============ */
  function craving({ body, status }) {
    const st = { id: 'salty', idx: 0 };
    const out = h('div', { class: 'out', 'aria-live': 'polite' });
    const grid = h('div', { class: 'picks', role: 'group', 'aria-label': 'What are you craving?' });
    const tiles = D.cravings.map((c) => {
      const b = h('button', { type: 'button', class: 'pick', 'aria-pressed': String(c.id === st.id) }, h('span', { class: 'em', 'aria-hidden': 'true' }, c.emoji), c.name);
      b.addEventListener('click', () => { st.id = c.id; st.idx = 0; tiles.forEach((t) => t.setAttribute('aria-pressed', String(t === b))); render(); });
      return b;
    });
    tiles.forEach((t) => grid.append(t));
    body.append(UI.field('What are you craving?', grid), out);

    function render() {
      const c = C.byId(D.cravings, st.id);
      const fix = c.fixes[st.idx % c.fixes.length];
      status.textContent = c.emoji + ' ' + c.name;
      const next = h('button', { type: 'button', class: 'btn btn-soft btn-sm' }, UI.icon('refresh'), 'Show another fix');
      next.addEventListener('click', () => { st.idx = (st.idx + 1) % c.fixes.length; render(); });
      /* Photo of the fix: assets/img/cravings/<craving>-<1..3>.webp. The 4:3 frame holds its space; a missing file removes it. */
      const src = (i) => 'assets/img/cravings/' + c.id + '-' + (i + 1) + '.webp';
      const img = h('img', { alt: fix.title + ' made with ' + fix.items.join(', ').toLowerCase(), width: '1200', height: '900', decoding: 'async' });
      const photo = h('div', { class: 'swap-photo' }, img);
      img.addEventListener('error', () => photo.remove());
      img.addEventListener('load', () => { new Image().src = src((st.idx + 1) % c.fixes.length); }, { once: true });
      img.src = src(st.idx);
      out.replaceChildren(
        photo,
        h('div', { class: 'out-head' },
          h('div', null, h('div', { class: 'sub' }, 'Fix ' + (st.idx + 1) + ' of ' + c.fixes.length + ' for ' + c.name.toLowerCase()),
            h('div', { class: 'recipe-title', style: { marginTop: '4px' } }, fix.title)),
          h('span', { class: 'chip label' }, '⏱ ' + fix.mins + ' min')),
        h('ol', { class: 'steps', 'aria-label': 'Three ingredients' }, fix.items.map((i) => h('li', null, i))),
        h('p', { style: { fontSize: '14.5px', lineHeight: '1.55' } }, fix.method),
        promo(),
        h('p', { class: 'callout info' }, h('b', null, 'Why it works: '), fix.why),
        UI.kpis([['About', fix.kcal + ' kcal'], ['Time', fix.mins + ' min'], ['Ingredients', '3']]),
        h('div', null, next)
      );
    }
    render();
  }

  /* ============ 07 Label decoder ============ */
  function label({ body, status }) {
    const out = h('div', { class: 'out', 'aria-live': 'polite' });
    const ta = h('textarea', { class: 'input', rows: '5', id: 'label-text', placeholder: 'Ingredients: whole grain oats, cane sugar, canola oil, natural flavor…', 'aria-label': 'Ingredient list' });
    const gradeBtn = h('button', { type: 'button', class: 'btn btn-dark' }, 'Grade this label', UI.icon('arrow'));
    gradeBtn.addEventListener('click', () => grade());
    const examples = h('div', { class: 'actions' }, h('span', { class: 'muted' }, 'Try:'), D.labelExamples.map((e) => {
      const b = h('button', { type: 'button', class: 'btn btn-soft btn-sm' }, e.name);
      b.addEventListener('click', () => { ta.value = e.text; grade(); });
      return b;
    }));

    const file = h('input', { type: 'file', accept: 'image/*', capture: 'environment', class: 'sr-only', id: 'label-photo', tabindex: '-1' });
    const photoBtn = h('label', { class: 'btn btn-light', for: 'label-photo' }, UI.icon('camera'), 'Snap or upload a photo');
    const ocrMsg = h('p', { class: 'muted', 'aria-live': 'polite' }, 'Hold the camera close so the ingredient list fills the frame.');
    const photoPanel = h('div', { class: 'fld', hidden: true }, h('div', { class: 'actions' }, photoBtn, file), ocrMsg);
    photoBtn.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } });
    photoBtn.setAttribute('tabindex', '0');
    photoBtn.setAttribute('role', 'button');
    const textPanel = h('div', { class: 'fld' }, ta, examples, h('div', null, gradeBtn));
    const mode = UI.seg('Input', [{ label: 'Paste text', value: 'text' }, { label: 'Snap a photo', value: 'photo' }], 'text', (v) => {
      textPanel.hidden = v !== 'text'; photoPanel.hidden = v !== 'photo';
    }, 'full');

    file.addEventListener('change', async () => {
      const f = file.files && file.files[0];
      if (!f) return;
      ocrMsg.textContent = 'Loading the text reader…';
      try {
        await loadScript(TESSERACT_SRC);
        const worker = await window.Tesseract.createWorker('eng', 1, {
          logger: (m) => { if (m.status === 'recognizing text') ocrMsg.textContent = 'Reading the label… ' + Math.round(m.progress * 100) + '%'; }
        });
        const res = await worker.recognize(f);
        await worker.terminate();
        const text = (res.data.text || '').trim();
        if (text.length < 8) { ocrMsg.textContent = 'Could not read any text. Try a sharper, closer photo, or paste the list instead.'; return; }
        ta.value = text;
        mode.set('text'); textPanel.hidden = false; photoPanel.hidden = true;
        ocrMsg.textContent = 'Hold the camera close so the ingredient list fills the frame.';
        grade();
      } catch (e) {
        ocrMsg.textContent = 'The photo reader could not load. Check your connection, or paste the ingredient list instead.';
      } finally { file.value = ''; }
    });

    body.append(mode, textPanel, photoPanel, out);

    function grade() {
      const r = C.decodeLabel(ta.value);
      if (!r) {
        status.textContent = 'A to F'; status.className = 'chip';
        out.replaceChildren(h('p', { class: 'callout info' }, 'Paste an ingredient list first, or tap one of the examples.'));
        return;
      }
      const flags = r.oils.length + r.sugars.length + r.additives.length;
      status.textContent = 'Grade ' + r.grade;
      status.className = 'chip ' + (r.grade <= 'B' ? 'ok' : r.grade === 'C' ? 'warn' : 'fail');
      const verdict = { A: 'Close to whole food.', B: 'Mostly clean, a flag or two.', C: 'Fine sometimes; check the flags.', D: 'Heavily processed.', F: 'An ultra-processed formula.' }[r.grade];
      const groups = [
        ['🫗', 'Oils to watch', r.oils],
        ['🍬', 'Hidden sugars', r.sugars],
        ['🧪', 'Additives', r.additives]
      ].filter((g) => g[2].length).map(([em, title, list]) => h('div', { class: 'flag-group' },
        h('h4', null, h('span', { 'aria-hidden': 'true' }, em), title + ' · ' + list.length),
        list.map((f) => h('div', { class: 'flag' },
          h('div', null, h('span', { class: 'fn' }, f.name), ' ', h('span', { class: 'fm' }, '“' + f.match + '”')),
          h('span', { class: 'chip ' + (f.sev >= 8 ? 'fail' : f.sev >= 4 ? 'warn' : '') }, '−' + f.sev),
          h('p', { class: 'fx-note' }, f.note)))));
      const extra = [];
      if (r.topSugar) extra.push('Sugar is one of the first three ingredients: −10.');
      if (r.count > 10) extra.push(r.count + ' ingredients: −' + (r.count > 20 ? 10 : 5) + '.');
      out.replaceChildren(
        h('div', { class: 'out-head', style: { alignItems: 'center', justifyContent: 'flex-start' } },
          h('div', { class: 'grade grade-' + r.grade, role: 'img', 'aria-label': 'Grade ' + r.grade }, r.grade),
          h('div', null, h('div', { class: 'recipe-title' }, verdict),
            h('div', { class: 'sub', style: { marginTop: '4px' } }, r.score + '/100 · ' + r.count + (r.count === 1 ? ' ingredient' : ' ingredients') + ' · ' + flags + (flags === 1 ? ' flag' : ' flags')))),
        ...(groups.length ? groups : [h('p', { class: 'callout good' }, 'No refined oils, added sugars or additives found.')]),
        extra.length ? h('p', { class: 'muted' }, extra.join(' ')) : null,
        h('p', { class: 'muted' }, 'Sugars cost 8 points each (40 at most), oils and additives cost the points shown.')
      );
    }
    ta.value = D.labelExamples[1].text;
    grade();
  }

  const loaded = {};
  function loadScript(src) {
    if (loaded[src]) return loaded[src];
    loaded[src] = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.async = true; s.crossOrigin = 'anonymous';
      s.onload = res; s.onerror = () => { delete loaded[src]; rej(new Error('load failed')); };
      document.head.append(s);
    });
    return loaded[src];
  }

  document.addEventListener('DOMContentLoaded', () => {
    UI.mount('fridge', fridge);
    UI.mount('craving', craving);
    UI.mount('label', label);
  });
})();
