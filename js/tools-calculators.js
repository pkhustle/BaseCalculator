/* BaseCalculator — calculators: protein combiner, fiber gap, hidden sugar, grocery optimizer. */
(function () {
  'use strict';
  const D = window.HT_DATA, C = window.HT_CALC, UI = window.HT_UI, h = UI.h;

  /* ============ 01 Plant protein combiner ============ */
  function protein({ body, status }) {
    const st = { weight: 70, unit: 'kg', factor: 1.2, foods: ['lentils', 'oats', 'hemp', 'tofu'] };
    const out = h('div', { class: 'out', 'aria-live': 'polite' });

    const weight = h('input', { class: 'input', type: 'number', inputmode: 'decimal', min: '30', max: '550', step: '1', value: st.weight, id: 'pc-weight', 'aria-label': 'Body weight' });
    weight.addEventListener('input', () => { st.weight = parseFloat(weight.value); render(); });
    const unit = UI.seg('Weight unit', [{ label: 'kg', value: 'kg' }, { label: 'lb', value: 'lb' }], st.unit, (v) => {
      if (v === st.unit) return;
      const w = parseFloat(weight.value);
      if (w > 0) weight.value = Math.round(v === 'lb' ? w / 0.45359237 : w * 0.45359237);
      st.unit = v; st.weight = parseFloat(weight.value); render();
    });
    const goal = UI.seg('Protein goal', [
      { label: 'Everyday', value: 0.8 }, { label: 'Active', value: 1.2 }, { label: 'Building', value: 1.6 }
    ], st.factor, (v) => { st.factor = v; render(); }, 'full');

    const picks = h('div', { class: 'picks', role: 'group', 'aria-label': 'Foods you like' });
    const tiles = D.proteinFoods.map((f) => {
      const b = h('button', { type: 'button', class: 'pick', 'aria-pressed': String(st.foods.includes(f.id)) },
        h('span', { class: 'em', 'aria-hidden': 'true' }, f.emoji), f.name);
      b.addEventListener('click', () => {
        const on = st.foods.includes(f.id);
        if (on) st.foods = st.foods.filter((x) => x !== f.id);
        else if (st.foods.length < 6) st.foods.push(f.id);
        syncTiles(); render();
      });
      b.dataset.id = f.id;
      return b;
    });
    tiles.forEach((t) => picks.append(t));
    function syncTiles() {
      tiles.forEach((t) => {
        const on = st.foods.includes(t.dataset.id);
        t.setAttribute('aria-pressed', String(on));
        t.disabled = !on && st.foods.length >= 6;
      });
    }

    body.append(
      h('div', { class: 'row-2' },
        UI.field('Body weight', h('div', { class: 'unit-row' }, weight, unit)),
        UI.field('Goal', goal, st.factor + ' g per kg')),
      UI.field('Foods you like', picks, 'pick 2 to 6'),
      out
    );
    const goalHint = body.querySelectorAll('.fld .hint')[0];

    function render() {
      goalHint.textContent = st.factor + ' g per kg';
      const kgOk = st.unit === 'kg' ? st.weight >= 30 && st.weight <= 250 : st.weight >= 66 && st.weight <= 550;
      if (!kgOk) {
        out.replaceChildren(h('p', { class: 'callout' }, 'Enter a body weight between ' + (st.unit === 'kg' ? '30 and 250 kg.' : '66 and 550 lb.')));
        status.textContent = 'Daily plan'; return;
      }
      if (st.foods.length < 2) {
        out.replaceChildren(h('p', { class: 'callout info' }, 'Pick at least two foods. Pairs are where the amino acids balance out.'));
        return;
      }
      const target = C.proteinTarget(st.weight, st.unit, st.factor);
      const plan = C.planProtein(st.foods, target);
      status.textContent = target + ' g a day';
      status.className = 'chip ' + (plan.complete ? 'ok' : 'warn');

      const rows = h('div', { class: 'rows' });
      plan.items.forEach((it) => {
        rows.append(h('div', { class: 'r' },
          h('span', { class: 'em', 'aria-hidden': 'true' }, it.emoji),
          h('div', null,
            h('div', { class: 't' }, it.measure + ' ' + it.name.toLowerCase()),
            h('div', { class: 'm' }, it.grams + ' g ' + it.state),
            h('div', { class: 'share-bar' }, h('i', { style: { width: Math.round(it.share * 100) + '%' } }))),
          h('div', { class: 'v' }, it.protein + ' g', h('small', null, 'protein'))));
      });
      const scorePct = Math.round(plan.score * 100);
      const head = h('div', { class: 'out-head' },
        h('div', null, h('div', { class: 'big' }, UI.r1(plan.protein), h('small', null, 'g of ' + target + ' g protein')),
          h('div', { class: 'sub', style: { marginTop: '6px' } }, plan.complete ? 'Complete amino acid profile' : 'Short on ' + plan.limitingName + ' (' + scorePct + '%)')),
        h('span', { class: 'chip ' + (plan.complete ? 'ok' : 'warn') }, plan.complete ? 'Complete protein' : 'Incomplete'));
      const parts = [head];
      if (plan.shortfall > 0) {
        parts.push(h('p', { class: 'callout' }, 'These foods top out at ' + UI.r1(plan.protein) + ' g at sensible portions, ' + plan.shortfall + ' g short. Add tofu, edamame or lentils to close the gap.'));
      }
      parts.push(rows);
      parts.push(UI.kpis([['Calories', UI.int(plan.kcal)], ['Fiber', UI.r1(plan.fib) + ' g'], ['Amino score', scorePct + '%']]));
      if (plan.meals.length) {
        parts.push(h('div', { class: 'notes' }, plan.meals.map((m) => h('p', null, h('b', null, m.meal + ': '), C.listJoin(m.foods)))));
      }
      if (plan.notes.length) parts.push(h('div', { class: 'notes' }, plan.notes.map((n) => h('p', null, n))));
      out.replaceChildren(...parts);
    }
    syncTiles(); render();
  }

  /* ============ 02 Fiber gap ============ */
  function fiber({ body, status }) {
    const st = { counts: {}, sex: 'women', over50: false };
    const out = h('div', { class: 'out', 'aria-live': 'polite' });
    const sex = UI.seg('Target', [{ label: 'Women', value: 'women' }, { label: 'Men', value: 'men' }], st.sex, (v) => { st.sex = v; render(); });
    const age = h('button', { type: 'button', class: 'tab', 'aria-pressed': 'false' }, 'Over 50');
    age.addEventListener('click', () => { st.over50 = !st.over50; age.setAttribute('aria-pressed', String(st.over50)); render(); });
    const ageWrap = h('div', { class: 'tabs' }, age);
    const clear = h('button', { type: 'button', class: 'btn btn-soft btn-sm' }, 'Clear');
    clear.addEventListener('click', () => { st.counts = {}; syncTiles(); render(); });

    const grid = h('div', { class: 'picks dense', role: 'group', 'aria-label': 'What you ate yesterday' });
    const tiles = D.fiberFoods.map((f) => {
      const count = h('span', { class: 'count', hidden: true });
      const add = h('button', { type: 'button', class: 'pick', 'aria-pressed': 'false', 'aria-label': 'Add ' + f.name + ', ' + f.serving + ', ' + f.fib + ' g fiber' },
        h('span', { class: 'em', 'aria-hidden': 'true' }, f.emoji), h('span', { 'aria-hidden': 'true' }, f.name), count);
      const minus = h('button', { type: 'button', class: 'pick-minus', hidden: true, 'aria-label': 'Remove one ' + f.name }, '−');
      add.addEventListener('click', () => { st.counts[f.id] = Math.min(9, (st.counts[f.id] || 0) + 1); sync(); render(); });
      minus.addEventListener('click', () => { st.counts[f.id] = Math.max(0, (st.counts[f.id] || 0) - 1); sync(); render(); });
      function sync() {
        const c = st.counts[f.id] || 0;
        count.hidden = !c; count.textContent = c;
        minus.hidden = !c;
        add.setAttribute('aria-pressed', String(c > 0));
        add.setAttribute('aria-label', 'Add ' + f.name + ', ' + f.serving + ', ' + f.fib + ' g fiber' + (c ? '. ' + c + ' added' : ''));
      }
      return { el: h('div', { class: 'pick-wrap' }, add, minus), sync };
    });
    tiles.forEach((t) => grid.append(t.el));
    const syncTiles = () => tiles.forEach((t) => t.sync());

    body.append(
      h('div', { class: 'actions', style: { justifyContent: 'space-between' } }, h('div', { class: 'actions' }, sex, ageWrap), clear),
      UI.field('Tap everything you ate yesterday', grid, 'tap twice for two'),
      out
    );

    function render() {
      const key = st.sex + (st.over50 ? '51' : '');
      const target = D.fiberTargets[key];
      const rep = C.fiberReport(st.counts, target);
      const any = Object.values(st.counts).some((c) => c > 0);
      status.textContent = any ? rep.total + ' g' : 'Yesterday';
      status.className = 'chip' + (any ? (rep.deficit > 0 ? ' warn' : ' ok') : '');
      if (!any) {
        out.replaceChildren(h('p', { class: 'muted' }, 'Your total, the gap to ' + target + ' g and three swaps will show up here.'));
        return;
      }
      const head = h('div', { class: 'out-head' },
        h('div', null, h('div', { class: 'big' }, UI.r1(rep.total), h('small', null, 'g of ' + target + ' g fiber'))),
        h('span', { class: 'chip ' + (rep.deficit > 0 ? 'warn' : 'ok') }, rep.deficit > 0 ? UI.r1(rep.deficit) + ' g short' : 'Target hit'));
      const parts = [head, UI.meter(rep.pct, rep.deficit > 0 ? '' : 'ok')];
      if (rep.deficit > 0) {
        const rows = h('div', { class: 'rows' });
        rep.swaps.forEach((s, i) => rows.append(h('div', { class: 'r' },
          h('span', { class: 'em', 'aria-hidden': 'true' }, ['①', '②', '③'][i]),
          h('div', null, h('div', { class: 't' }, s.title), h('div', { class: 'm' }, s.detail)),
          h('div', { class: 'v' }, '+' + UI.r1(s.gain) + ' g'))));
        parts.push(h('div', { class: 'fld-label' }, h('span', null, '3 swaps for tomorrow'), h('span', { class: 'hint' }, '+' + UI.r1(rep.gain) + ' g total')), rows);
        if (rep.deficit > 10) parts.push(h('p', { class: 'callout' }, 'Go slowly: add about 5 g a week and drink an extra glass of water for each 5 g. Gut bacteria adjust in two to three weeks, and the bloating fades with them.'));
        else parts.push(h('p', { class: 'callout info' }, 'Drink an extra glass of water with the new fiber. It helps the fiber do its job without the bloat.'));
      } else {
        parts.push(h('p', { class: 'callout good' }, 'You hit your target. Fewer than one in ten adults do. Keep the mix of fruit, beans and whole grains going.'));
      }
      out.replaceChildren(...parts);
    }
    render();
  }

  /* ============ 03 Hidden sugar ============ */
  function sugar({ body, status }) {
    const st = { picks: ['granola', 'yogurt', 'oatmilk', 'bar'], per: {}, sex: 'women' };
    D.sugarStaples.forEach((s) => { st.per[s.id] = s.perWeek; });
    const out = h('div', { class: 'out', 'aria-live': 'polite' });
    const grid = h('div', { class: 'picks', role: 'group', 'aria-label': 'Pantry staples' });
    const tiles = D.sugarStaples.map((s) => {
      const b = h('button', { type: 'button', class: 'pick', 'aria-pressed': 'false' }, h('span', { class: 'em', 'aria-hidden': 'true' }, s.emoji), s.name);
      b.dataset.id = s.id;
      b.addEventListener('click', () => {
        if (st.picks.includes(s.id)) st.picks = st.picks.filter((x) => x !== s.id);
        else if (st.picks.length < 5) st.picks.push(s.id);
        sync(); render();
      });
      return b;
    });
    tiles.forEach((t) => grid.append(t));
    const freq = h('div', { class: 'rows' });
    const sex = UI.seg('Daily limit', [{ label: 'Women · 25 g', value: 'women' }, { label: 'Men · 36 g', value: 'men' }], st.sex, (v) => { st.sex = v; render(); });

    function sync() {
      tiles.forEach((t) => {
        const on = st.picks.includes(t.dataset.id);
        t.setAttribute('aria-pressed', String(on));
        t.disabled = !on && st.picks.length >= 5;
      });
      freq.replaceChildren(...st.picks.map((id) => {
        const s = C.byId(D.sugarStaples, id);
        const outp = h('output', { 'aria-live': 'polite' }, st.per[id]);
        const minus = h('button', { type: 'button', 'aria-label': 'Fewer ' + s.name + ' a week' }, '−');
        const plus = h('button', { type: 'button', 'aria-label': 'More ' + s.name + ' a week' }, '+');
        minus.addEventListener('click', () => { st.per[id] = Math.max(0, st.per[id] - 1); outp.textContent = st.per[id]; render(); });
        plus.addEventListener('click', () => { st.per[id] = Math.min(21, st.per[id] + 1); outp.textContent = st.per[id]; render(); });
        return h('div', { class: 'r' }, h('span', { class: 'em', 'aria-hidden': 'true' }, s.emoji),
          h('div', null, h('div', { class: 't' }, s.name), h('div', { class: 'm' }, s.serving + ' · ' + s.sugar + ' g sugar')),
          h('div', { class: 'stepper', role: 'group', 'aria-label': s.name + ' per week' }, minus, outp, plus));
      }));
    }

    body.append(
      UI.field('Pick 3 to 5 staples you buy every week', grid, st.picks.length + ' picked'),
      UI.field('Servings a week', freq),
      UI.field('Daily added-sugar limit', sex),
      out
    );
    const countHint = body.querySelector('.fld .hint');

    function render() {
      countHint.textContent = st.picks.length + ' of 5 picked';
      if (!st.picks.length) {
        status.textContent = 'Per week'; status.className = 'chip';
        out.replaceChildren(h('p', { class: 'muted' }, 'Pick a few staples to see the teaspoons add up.'));
        return;
      }
      const rep = C.sugarReport(st.picks.map((id) => ({ id, perWeek: st.per[id] })), st.sex);
      const over = rep.tsp > rep.limitWeekTsp;
      status.textContent = rep.tsp + ' tsp a week';
      status.className = 'chip ' + (over ? 'fail' : rep.pctOfLimit > 0.5 ? 'warn' : 'ok');
      const cubes = h('div', { class: 'cubes', 'aria-hidden': 'true' });
      const shown = Math.min(rep.tsp, 120);
      for (let i = 0; i < shown; i++) cubes.append(h('i', { class: 'cube' + (i >= rep.limitWeekTsp ? ' over' : '') }));
      const head = h('div', { class: 'out-head' },
        h('div', null,
          h('div', { class: 'big' }, rep.tsp, h('small', null, 'teaspoons a week')),
          h('div', { class: 'sub', style: { marginTop: '6px' } }, rep.weeklyG + ' g of sugar from these staples alone: ' + Math.round(rep.pctOfLimit * 100) + '% of the ' + rep.limitWeekTsp + '-teaspoon weekly limit.')),
        h('span', { class: 'chip ' + (over ? 'fail' : 'ok') }, over ? 'Over the limit' : 'Under the limit'));
      const swaps = h('div', { class: 'rows' });
      rep.rows.forEach((r) => {
        swaps.append(h('div', { class: 'r' }, h('span', { class: 'em', 'aria-hidden': 'true' }, r.emoji),
          h('div', null, h('div', { class: 't' }, r.alt), h('div', { class: 'm' }, 'Instead of ' + r.name.toLowerCase() + ' · NOVA ' + r.nova + (r.note ? '. ' + r.note : ''))),
          h('div', { class: 'v' }, r.saveTsp > 0 ? '−' + UI.r1(r.saveTsp) + ' tsp' : '—')));
      });
      const parts = [head, cubes,
        UI.kpis([['Ultra-processed score', rep.upfScore + '/100'], ['NOVA group 4', rep.upfCount + ' of ' + rep.rows.length], ['Swaps save', rep.saveTsp + ' tsp']]),
        h('div', { class: 'fld-label' }, h('span', null, 'Whole-food swaps')), swaps];
      if (st.picks.length < 3) parts.splice(1, 0, h('p', { class: 'callout info' }, 'Add at least three staples for a fair weekly picture.'));
      out.replaceChildren(...parts);
    }
    sync(); render();
  }

  /* ============ 04 Grocery budget to protein ============ */
  function grocery({ body, status }) {
    const st = { budget: 75, diet: 'vegetarian', people: 1, prices: {}, showAll: false };
    const out = h('div', { class: 'out', 'aria-live': 'polite' });
    const budget = h('input', { class: 'input', type: 'number', inputmode: 'decimal', min: '10', max: '1000', step: '5', value: st.budget, 'aria-label': 'Weekly budget in dollars' });
    budget.addEventListener('input', () => { st.budget = parseFloat(budget.value); render(); });
    const pplOut = h('output', null, st.people);
    const pMinus = h('button', { type: 'button', 'aria-label': 'Fewer people' }, '−');
    const pPlus = h('button', { type: 'button', 'aria-label': 'More people' }, '+');
    pMinus.addEventListener('click', () => { st.people = Math.max(1, st.people - 1); pplOut.textContent = st.people; render(); });
    pPlus.addEventListener('click', () => { st.people = Math.min(8, st.people + 1); pplOut.textContent = st.people; render(); });
    const diet = UI.seg('Diet', [
      { label: 'Vegan', value: 'vegan' }, { label: 'Vegetarian', value: 'vegetarian' },
      { label: 'Pescatarian', value: 'pescatarian' }, { label: 'Omnivore', value: 'omnivore' }
    ], st.diet, (v) => { st.diet = v; render(); }, 'full');

    body.append(
      h('div', { class: 'row-2' },
        UI.field('Weekly budget', h('div', { class: 'input-wrap pre' }, h('span', { class: 'unit' }, '$'), budget)),
        UI.field('People', h('div', { class: 'stepper', role: 'group', 'aria-label': 'People' }, pMinus, pplOut, pPlus))),
      UI.field('How you eat', diet),
      out
    );

    function render() {
      if (!(st.budget >= 10 && st.budget <= 1000)) {
        out.replaceChildren(h('p', { class: 'callout' }, 'Enter a weekly budget between $10 and $1,000.'));
        return;
      }
      const list = C.groceryList(st.budget, st.diet, st.prices, st.people);
      status.textContent = list.protein.toLocaleString('en-US') + ' g protein';
      status.className = 'chip ok';

      const rank = h('div', { class: 'rows' });
      const ranked = st.showAll ? list.ranked : list.ranked.slice(0, 5);
      ranked.forEach((it, i) => {
        const price = h('input', { class: 'input', type: 'number', inputmode: 'decimal', min: '0.1', step: '0.01', value: it.price.toFixed(2), style: { width: '84px', height: '34px', fontSize: '14px' }, 'aria-label': 'Price of ' + it.name + ', ' + it.unit });
        price.addEventListener('change', () => {
          const v = parseFloat(price.value);
          if (v > 0) st.prices[it.id] = v; else delete st.prices[it.id];
          render();
        });
        rank.append(h('div', { class: 'r' },
          h('span', { class: 'em', 'aria-hidden': 'true' }, it.emoji),
          h('div', null, h('div', { class: 't' }, (i + 1) + '. ' + it.name), h('div', { class: 'm' }, it.unit + ' · ' + Math.round(it.perDollar) + ' g protein per $ · ' + it.also.join(', '))),
          h('div', { class: 'input-wrap pre' }, h('span', { class: 'unit' }, '$'), price)));
      });
      const more = h('button', { type: 'button', class: 'btn btn-soft btn-sm' }, st.showAll ? 'Show top 5' : 'Show all ' + list.ranked.length + ' prices');
      more.addEventListener('click', () => { st.showAll = !st.showAll; render(); });

      const shopList = (lines) => h('ul', { class: 'shop' }, lines.map((l) => h('li', null,
        h('span', { 'aria-hidden': 'true' }, l.emoji), h('span', { class: 'q' }, l.qty + '×'),
        h('span', null, l.name, h('span', { class: 'muted' }, ' · ' + l.unit)), h('span', { class: 'c' }, UI.money(l.cost)))));

      const txt = C.groceryText(list);
      const copyBtn = h('button', { type: 'button', class: 'btn btn-dark btn-sm' }, UI.icon('copy'), 'Copy list');
      copyBtn.addEventListener('click', async () => { if (await UI.copy(txt)) UI.flash(copyBtn, 'Copied'); });
      const dlBtn = h('button', { type: 'button', class: 'btn btn-soft btn-sm' }, UI.icon('download'), 'Download .txt');
      dlBtn.addEventListener('click', () => UI.download('shopping-list.txt', txt));

      out.replaceChildren(
        h('div', { class: 'out-head' },
          h('div', null, h('div', { class: 'big' }, UI.money(list.cost), h('small', null, 'of $' + st.budget)),
            h('div', { class: 'sub', style: { marginTop: '6px' } }, list.protein.toLocaleString('en-US') + ' g of protein for the week' + (st.people > 1 ? ' for ' + st.people + ' people' : ''))),
          h('span', { class: 'chip label' }, list.perDay + ' g a day' + (st.people > 1 ? ' each' : ''))),
        UI.kpis([['Protein foods', UI.money(list.proteinCost)], ['Produce', UI.money(Math.round((list.cost - list.proteinCost) * 100) / 100)], ['Fiber', UI.int(list.fib) + ' g']]),
        h('div', { class: 'fld-label' }, h('span', null, 'Most protein per dollar'), h('span', { class: 'hint' }, 'edit any price')),
        rank, h('div', null, more),
        h('div', { class: 'fld-label' }, h('span', null, 'Shopping list · protein foods'), h('span', { class: 'hint' }, UI.money(list.proteinCost))),
        shopList(list.lines),
        list.produce.length ? h('div', { class: 'fld-label' }, h('span', null, 'Produce and basics'), h('span', { class: 'hint' }, UI.money(Math.round((list.cost - list.proteinCost) * 100) / 100))) : null,
        list.produce.length ? shopList(list.produce) : null,
        list.left >= 1 ? h('p', { class: 'muted' }, UI.money(list.left) + ' left over for oil, spices and anything else on your list.') : null,
        h('div', { class: 'actions' }, copyBtn, dlBtn)
      );
    }
    render();
  }

  document.addEventListener('DOMContentLoaded', () => {
    UI.mount('protein', protein);
    UI.mount('fiber', fiber);
    UI.mount('sugar', sugar);
    UI.mount('grocery', grocery);
  });
})();
