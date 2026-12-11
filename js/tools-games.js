/* BaseCalculator — games: higher or lower, balanced plate, myth or fact blitz. */
(function () {
  'use strict';
  const D = window.HT_DATA, C = window.HT_CALC, UI = window.HT_UI, h = UI.h;
  const DAY = C.dayNumber();

  /* Each game has its own page, so the share link is the page itself. */
  function pageLink() {
    return /^https?:/.test(location.protocol) ? '\n' + location.origin + location.pathname : '';
  }
  function fmtVal(food, m) {
    const v = food[m];
    return m === 'kcal' ? Math.round(v) + ' kcal' : UI.r1(v) + ' g';
  }

  /* ============ 08 Higher or lower ============ */
  function higherLower({ body, status }) {
    const st = { mode: 'daily', streak: 0, hist: [], best: UI.store.get('hl-best', 0), next: null, pair: null, locked: false };
    const head = h('div', { class: 'game-head' });
    const stage = h('div', { class: 'fld' });
    body.append(head, stage);

    function start(mode) {
      st.mode = mode; st.streak = 0; st.hist = []; st.locked = false;
      st.next = C.hlGame(mode === 'daily' ? DAY * 7919 + 13 : (Date.now() % 1e9), mode === 'daily');
      ask();
    }
    function header() {
      head.replaceChildren(
        h('span', { class: 'chip label' }, st.mode === 'daily' ? 'Daily run #' + DAY : 'Practice run'),
        h('span', { class: 'sub' }, 'Streak ', h('b', null, st.streak), ' · Best ', h('b', null, st.best)));
      status.textContent = 'Streak ' + st.streak;
    }
    function ask() {
      st.pair = st.next();
      st.locked = false;
      header();
      const { a, b, m } = st.pair;
      const q = h('p', { class: 'game-q', id: 'hl-q' }, 'Which has more ' + D.hlMetrics[m].label + '?');
      const cardA = card(a), cardB = card(b);
      const streakRow = h('div', { class: 'streak', 'aria-hidden': 'true' }, st.hist.map((ok) => h('i', { class: ok ? '' : 'miss' })));
      stage.replaceChildren(q, h('div', { class: 'vs', role: 'group', 'aria-labelledby': 'hl-q' }, cardA.el, h('span', { class: 'vs-mid', 'aria-hidden': 'true' }, 'VS'), cardB.el), streakRow);
      cardA.el.addEventListener('click', () => pick(a, cardA, cardB));
      cardB.el.addEventListener('click', () => pick(b, cardB, cardA));
    }
    function card(food) {
      const val = h('span', { class: 'fv', 'aria-live': 'polite' });
      const el = h('button', { type: 'button', class: 'food-card' },
        h('span', { class: 'em', 'aria-hidden': 'true' }, food.emoji),
        h('span', { class: 'ft' }, h('span', { class: 'fn' }, food.name), h('span', { class: 'fs' }, food.serving)),
        val);
      return { el, val, food };
    }
    function pick(food, mine, other) {
      if (st.locked) return;
      st.locked = true;
      const { m } = st.pair;
      const ok = food[m] > other.food[m];
      mine.val.textContent = fmtVal(mine.food, m);
      other.val.textContent = fmtVal(other.food, m);
      mine.el.disabled = true; other.el.disabled = true;
      (ok ? mine : other).el.classList.add('right');
      if (!ok) mine.el.classList.add('wrong');
      st.hist.push(ok);
      if (ok) {
        st.streak++;
        if (st.streak > st.best) { st.best = st.streak; UI.store.set('hl-best', st.best); }
        header();
        setTimeout(ask, UI.prefersReduced() ? 600 : 1100);
      } else {
        setTimeout(() => over(), 1100);
      }
    }
    function scorecard(streak, hist, mode) {
      const squares = hist.slice(-20).map((ok) => (ok ? '🟩' : '🟥')).join('');
      return '🥗 Higher or Lower ' + (mode === 'daily' ? '#' + DAY : '(practice)') + '\n' + squares + '\nStreak: ' + streak + ' | ' + C.hlTier(streak) + pageLink('#higher-lower');
    }
    function over(saved) {
      const res = saved || { streak: st.streak, hist: st.hist.slice(), mode: st.mode };
      if (!saved && st.mode === 'daily') UI.store.set('hl-day-' + DAY, res);
      st.streak = res.streak; header();
      const again = h('button', { type: 'button', class: 'btn btn-dark' }, 'Practice run', UI.icon('arrow'));
      again.addEventListener('click', () => start('practice'));
      stage.replaceChildren(
        h('div', { class: 'out' },
          h('div', { class: 'out-head' },
            h('div', null, h('div', { class: 'big' }, res.streak, h('small', null, res.streak === 1 ? 'in a row' : 'in a row')),
              h('div', { class: 'sub', style: { marginTop: '6px' } }, C.hlTier(res.streak) + (res.mode === 'daily' ? ' · come back tomorrow for a new daily run' : ''))),
            h('span', { class: 'chip ' + (res.streak >= 6 ? 'ok' : 'warn') }, C.hlTier(res.streak))),
          h('div', { class: 'fld-label' }, h('span', null, 'Your spoiler-free scorecard'), h('span', { class: 'hint' }, 'tap to copy')),
          UI.codebox(scorecard(res.streak, res.hist, res.mode), 'Copy scorecard'),
          h('div', { class: 'actions' }, again)));
      again.focus({ preventScroll: true });
    }
    const today = UI.store.get('hl-day-' + DAY, null);
    if (today) { st.mode = 'daily'; over(today); } else start('daily');
  }

  /* ============ 09 Balanced plate ============ */
  function plate({ body, status }) {
    const G = D.plateGoals;
    const st = { mode: 'calories', running: false, ended: false, left: G.seconds, items: [], timer: null, startAt: 0 };
    const mode = UI.seg('Cap', [{ label: 'Calorie cap · ' + G.kcalCap, value: 'calories' }, { label: 'Budget cap · $' + G.budgetCap, value: 'budget' }], st.mode, (v) => { st.mode = v; if (!st.running) reset(); });
    const timer = h('span', { class: 'timer', 'aria-live': 'off' }, G.seconds.toFixed(1) + ' s');
    const startBtn = h('button', { type: 'button', class: 'btn btn-dark btn-sm' }, 'Start');
    startBtn.addEventListener('click', () => (st.running ? serve() : go()));
    const plateEl = h('div', { class: 'plate', role: 'group', 'aria-label': 'Your plate' });
    const plateItems = h('div', { class: 'plate-items' });
    plateEl.append(plateItems);
    const bars = h('div', { class: 'bars', 'aria-live': 'polite' });
    const tray = h('div', { class: 'picks dense tray', role: 'group', 'aria-label': 'Foods' });
    const msg = h('div');
    const tiles = D.plateFoods.map((f) => {
      const b = h('button', { type: 'button', class: 'pick', disabled: true, 'aria-label': 'Add ' + f.name + ', ' + f.portion },
        h('span', { class: 'em', 'aria-hidden': 'true' }, f.emoji), h('span', { 'aria-hidden': 'true' }, f.name));
      b.dataset.id = f.id;
      b.addEventListener('click', () => { if (b._dragged) { b._dragged = false; return; } add(f.id); });
      dragify(b, f);
      return b;
    });
    tiles.forEach((t) => tray.append(t));

    body.append(
      h('div', { class: 'game-head' }, mode, h('div', { class: 'actions' }, timer, startBtn)),
      h('div', { class: 'progress-line', 'aria-hidden': 'true' }, h('i', { id: 'plate-progress' })),
      h('div', { class: 'plate-zone' }, plateEl, bars),
      UI.field('Drag or tap foods onto the plate', tray, 'up to ' + G.maxItems),
      msg
    );
    const progress = body.querySelector('#plate-progress');

    function dragify(b, f) {
      let sx = 0, sy = 0, ghost = null, id = null;
      b.addEventListener('pointerdown', (e) => {
        if (!st.running || e.button > 0) return;
        sx = e.clientX; sy = e.clientY; id = e.pointerId;
        b.setPointerCapture(id);
      });
      b.addEventListener('pointermove', (e) => {
        if (id !== e.pointerId) return;
        if (!ghost && Math.hypot(e.clientX - sx, e.clientY - sy) > 6) {
          ghost = h('div', { class: 'drag-ghost', 'aria-hidden': 'true' }, f.emoji);
          document.body.append(ghost);
        }
        if (ghost) {
          ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px';
          plateEl.classList.toggle('drop-on', over(e));
        }
      });
      const end = (e) => {
        if (id !== e.pointerId) return;
        if (ghost) {
          if (e.type === 'pointerup' && over(e)) add(f.id);
          ghost.remove(); ghost = null; b._dragged = true;
          setTimeout(() => { b._dragged = false; }, 50);
        }
        plateEl.classList.remove('drop-on');
        id = null;
      };
      b.addEventListener('pointerup', end);
      b.addEventListener('pointercancel', end);
    }
    function over(e) {
      const r = plateEl.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    }
    function add(id) {
      if (!st.running || st.items.length >= G.maxItems) return;
      st.items.push(id); draw();
    }
    function draw() {
      plateItems.replaceChildren(...st.items.map((id, i) => {
        const f = C.byId(D.plateFoods, id);
        const b = h('button', { type: 'button', class: 'plate-item', 'aria-label': 'Remove ' + f.name, title: f.name, disabled: !st.running }, f.emoji);
        b.addEventListener('click', () => { if (!st.running) return; st.items.splice(i, 1); draw(); });
        return b;
      }));
      if (!st.items.length) plateItems.append(h('p', { class: 'plate-empty' }, st.running ? 'Drop food here' : 'Press Start'));
      const t = C.plateTotals(st.items), s = C.plateScore(t, st.mode);
      const capVal = st.mode === 'budget' ? t.price : t.kcal, capMax = st.mode === 'budget' ? G.budgetCap : G.kcalCap;
      const row = (label, val, goal, pct, cls) => h('div', { class: 'bar-row' }, h('div', { class: 'bl' }, h('span', null, label), h('b', null, val + ' / ' + goal)), UI.meter(pct, cls));
      bars.replaceChildren(
        row('Protein', UI.r1(t.p) + ' g', G.p + ' g', t.p / G.p, s.bars.p ? 'ok' : ''),
        row('Fiber', UI.r1(t.fib) + ' g', G.fib + ' g', t.fib / G.fib, s.bars.fib ? 'ok' : ''),
        row('Micronutrients', t.micros.length, G.micros, t.micros.length / G.micros, s.bars.micros ? 'ok' : ''),
        row(st.mode === 'budget' ? 'Budget' : 'Calories', st.mode === 'budget' ? UI.money(capVal) : capVal, st.mode === 'budget' ? UI.money(capMax) : capMax + ' max', capVal / capMax, s.capOk ? '' : 'over'),
        h('p', { class: 'muted' }, t.micros.length ? 'Covered: ' + t.micros.join(', ') : 'Micronutrients: Vitamin A, C and K, folate, iron, calcium, magnesium, B12.')
      );
      tiles.forEach((tl) => { tl.disabled = !st.running || st.items.length >= G.maxItems; });
      status.textContent = s.greens + ' of 3 green';
      status.className = 'chip' + (s.win ? ' ok' : '');
    }
    function reset() {
      clearInterval(st.timer);
      st.running = false; st.ended = false; st.items = []; st.left = G.seconds;
      timer.textContent = G.seconds.toFixed(1) + ' s';
      progress.style.transform = 'scaleX(1)';
      startBtn.textContent = 'Start';
      tray.classList.remove('running');
      msg.replaceChildren(h('p', { class: 'muted' }, 'Press Start, then turn all three bars green without going over the ' + (st.mode === 'budget' ? '$' + G.budgetCap + ' budget.' : G.kcalCap + '-calorie cap.')));
      draw();
    }
    function go() {
      reset();
      st.running = true; st.startAt = performance.now();
      startBtn.textContent = 'Serve the plate';
      tray.classList.add('running');
      msg.replaceChildren();
      draw();
      st.timer = setInterval(() => {
        st.left = Math.max(0, G.seconds - (performance.now() - st.startAt) / 1000);
        timer.textContent = st.left.toFixed(1) + ' s';
        progress.style.transform = 'scaleX(' + (st.left / G.seconds) + ')';
        if (st.left <= 0) serve();
      }, 100);
    }
    function serve() {
      clearInterval(st.timer);
      st.running = false; st.ended = true;
      tray.classList.remove('running');
      startBtn.textContent = 'Play again';
      const used = Math.min(G.seconds, (performance.now() - st.startAt) / 1000);
      draw();
      const t = C.plateTotals(st.items), s = C.plateScore(t, st.mode);
      const misses = [];
      if (!s.bars.p) misses.push('protein ' + UI.r1(t.p) + ' of ' + G.p + ' g');
      if (!s.bars.fib) misses.push('fiber ' + UI.r1(t.fib) + ' of ' + G.fib + ' g');
      if (!s.bars.micros) misses.push(t.micros.length + ' of ' + G.micros + ' micronutrients');
      if (!s.capOk) misses.push('over the ' + (st.mode === 'budget' ? 'budget' : 'calorie cap'));
      const capTxt = st.mode === 'budget' ? UI.money(t.price) : t.kcal + ' kcal';
      const share = '🍽️ Balanced Plate #' + DAY + '\n' + ['p', 'fib', 'micros'].map((k) => (s.bars[k] ? '🟩' : '🟥')).join('') + (s.capOk ? ' ✅ ' : ' ❌ ') + capTxt + '\nServed in ' + Math.round(used) + ' s' + pageLink('#plate');
      msg.replaceChildren(h('div', { class: 'out' },
        h('div', { class: 'out-head' },
          h('div', null, h('div', { class: 'recipe-title' }, s.win ? 'Balanced. All three bars green, under the cap.' : s.greens + ' of 3 bars green'),
            misses.length ? h('div', { class: 'sub', style: { marginTop: '4px' } }, 'Missed: ' + misses.join(', ') + '.') : null),
          h('span', { class: 'chip ' + (s.win ? 'ok' : 'warn') }, s.win ? 'Win' : 'Try again')),
        !s.win ? h('p', { class: 'muted' }, 'Hint: lentils carry iron and folate, sardines or tofu bring calcium, and pumpkin seeds bring magnesium.') : null,
        UI.codebox(share, 'Copy result')));
    }
    reset();
  }

  /* ============ 10 Myth or fact blitz ============ */
  function blitz({ body, status }) {
    const SECONDS = 10;
    const st = { qs: [], i: 0, answers: [], practice: false, raf: 0 };
    body.classList.add('blitz-body');

    function intro() {
      const saved = UI.store.get('blitz-' + DAY, null);
      if (saved) return finish(saved);
      status.textContent = 'Daily #' + DAY;
      const go = h('button', { type: 'button', class: 'btn btn-dark' }, 'Start today\'s blitz', UI.icon('arrow'));
      go.addEventListener('click', () => begin(false));
      body.replaceChildren(h('div', { class: 'blitz-card' },
        h('div', { class: 'badge-art', 'aria-hidden': 'true' }, badgeSvg({ emoji: '🧠', name: 'Daily blitz' }, null)),
        h('p', { class: 'game-q' }, 'Five claims. Ten seconds each. Myth or fact?'),
        h('p', { class: 'muted' }, 'Blitz #' + DAY + ' · everyone gets the same five today.'),
        h('div', null, go)));
    }
    function begin(practice) {
      st.practice = practice; st.i = 0; st.answers = [];
      st.qs = practice ? C.blitzSet(Math.floor(Math.random() * 1e6)) : C.blitzSet(DAY);
      question();
    }
    function question() {
      const q = st.qs[st.i];
      status.textContent = 'Question ' + (st.i + 1) + ' of 5';
      const bar = h('i');
      const myth = h('button', { type: 'button', class: 'btn btn-light' }, 'Myth');
      const fact = h('button', { type: 'button', class: 'btn btn-dark' }, 'Fact');
      const why = h('div', { 'aria-live': 'polite' });
      const t0 = performance.now();
      let done = false;
      const answer = (guess) => {
        if (done) return;
        done = true;
        cancelAnimationFrame(st.raf);
        const ok = guess === q.fact;
        st.answers.push(ok);
        myth.disabled = true; fact.disabled = true;
        (q.fact ? fact : myth).classList.add('right');
        if (guess !== null && !ok) (guess ? fact : myth).classList.add('wrong');
        const next = h('button', { type: 'button', class: 'btn btn-dark' }, st.i < 4 ? 'Next question' : 'See my badge', UI.icon('arrow'));
        next.addEventListener('click', () => { st.i++; st.i < 5 ? question() : finish(); });
        why.replaceChildren(h('div', { class: 'out', style: { textAlign: 'left' } },
          h('p', null, h('b', null, (guess === null ? 'Time\'s up. ' : ok ? 'Right. ' : 'Not quite. ') + 'It\'s a ' + (q.fact ? 'fact.' : 'myth.'))),
          h('p', { class: 'sub' }, q.why),
          h('div', null, next)));
        next.focus({ preventScroll: true });
        dots.replaceChildren(...dotList());
      };
      myth.addEventListener('click', () => answer(false));
      fact.addEventListener('click', () => answer(true));
      const dots = h('div', { class: 'dots', 'aria-hidden': 'true' }, dotList());
      body.replaceChildren(h('div', { class: 'blitz-card' },
        dots,
        h('div', { class: 'progress-line', 'aria-hidden': 'true' }, bar),
        h('p', { class: 'blitz-q', id: 'blitz-q' }, q.q),
        h('div', { class: 'blitz-btns', role: 'group', 'aria-labelledby': 'blitz-q' }, myth, fact),
        why));
      const tick = () => {
        const left = Math.max(0, 1 - (performance.now() - t0) / (SECONDS * 1000));
        bar.style.transform = 'scaleX(' + left + ')';
        if (left <= 0) return answer(null);
        st.raf = requestAnimationFrame(tick);
      };
      st.raf = requestAnimationFrame(tick);
    }
    function dotList() {
      return [0, 1, 2, 3, 4].map((k) => h('i', { class: k < st.answers.length ? (st.answers[k] ? 'right' : 'wrong') : k === st.i ? 'on' : '' }));
    }
    function finish(saved) {
      const res = saved || { answers: st.answers.slice(), practice: st.practice };
      if (!saved && !res.practice) UI.store.set('blitz-' + DAY, res);
      const score = res.answers.filter(Boolean).length;
      const badge = C.blitzBadge(score);
      status.textContent = score + ' of 5';
      status.className = 'chip ' + (score >= 4 ? 'ok' : 'warn');
      const share = '🧠 Myth or Fact Blitz ' + (res.practice ? '(practice)' : '#' + DAY) + '\n' + res.answers.map((a) => (a ? '✅' : '❌')).join('') + ' ' + score + '/5\n' + badge.emoji + ' ' + badge.name + pageLink('#blitz');
      const dl = h('button', { type: 'button', class: 'btn btn-soft btn-sm' }, UI.icon('download'), 'Download badge');
      dl.addEventListener('click', () => badgePng(badge, score, res.practice));
      const again = h('button', { type: 'button', class: 'btn btn-dark btn-sm' }, 'Practice with new questions');
      again.addEventListener('click', () => begin(true));
      body.replaceChildren(h('div', { class: 'blitz-card' },
        h('div', { class: 'badge-art' }, badgeSvg(badge, score)),
        h('div', null, h('p', { class: 'sub' }, score + ' of 5 right' + (res.practice ? ' · practice' : ' · blitz #' + DAY)),
          h('p', { class: 'recipe-title', style: { marginTop: '4px' } }, badge.name)),
        UI.codebox(share, 'Copy score'),
        h('div', { class: 'actions', style: { justifyContent: 'center' } }, dl, again),
        !res.practice ? h('p', { class: 'muted' }, 'A new set of five arrives tomorrow.') : null));
    }
    function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
    function badgeSvg(badge, score) {
      const wrap = document.createElement('div');
      wrap.innerHTML =
        '<svg viewBox="0 0 200 230" role="img" aria-label="' + esc(badge.name) + ' badge">' +
        '<defs><linearGradient id="bdg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a2e"/><stop offset=".55" stop-color="#ff5b14"/><stop offset="1" stop-color="#7a2306"/></linearGradient></defs>' +
        '<path d="M62 150 46 222l28-14 18 20 14-60z" fill="#2a1309"/><path d="M138 150l16 72-28-14-18 20-14-60z" fill="#2a1309"/>' +
        '<circle cx="100" cy="98" r="84" fill="url(#bdg)"/>' +
        '<circle cx="100" cy="98" r="70" fill="none" stroke="#fff6ef" stroke-opacity=".55" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/>' +
        '<text x="100" y="' + (score == null ? 116 : 104) + '" text-anchor="middle" font-size="52">' + esc(badge.emoji) + '</text>' +
        (score == null ? '' : '<text x="100" y="140" text-anchor="middle" font-size="15" font-weight="700" fill="#fff6ef" font-family="Google Sans Flex, sans-serif" letter-spacing=".5">' + score + ' / 5</text>') +
        '</svg>';
      return wrap.firstChild;
    }
    async function badgePng(badge, score, practice) {
      const S = 1080, cv = document.createElement('canvas');
      cv.width = S; cv.height = S;
      const x = cv.getContext('2d');
      try { await document.fonts.load('600 64px "Google Sans Flex"'); } catch (e) { /* system font fallback */ }
      const bg = x.createLinearGradient(0, 0, 0, S);
      bg.addColorStop(0, '#140a05'); bg.addColorStop(.45, '#7a2306'); bg.addColorStop(.75, '#ff5b14'); bg.addColorStop(1, '#ffc9a3');
      x.fillStyle = bg; x.fillRect(0, 0, S, S);
      const g = x.createLinearGradient(0, 260, 0, 700);
      g.addColorStop(0, '#ff7a2e'); g.addColorStop(1, '#c2410c');
      x.beginPath(); x.arc(S / 2, 470, 230, 0, Math.PI * 2); x.fillStyle = g; x.fill();
      x.lineWidth = 6; x.strokeStyle = 'rgba(255,246,239,.5)'; x.setLineDash([4, 18]);
      x.beginPath(); x.arc(S / 2, 470, 195, 0, Math.PI * 2); x.stroke(); x.setLineDash([]);
      x.textAlign = 'center'; x.fillStyle = '#fff6ef';
      x.font = '150px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      x.fillText(badge.emoji, S / 2, 520);
      x.font = '600 34px "Google Sans Flex", sans-serif';
      x.fillText('MYTH OR FACT BLITZ ' + (practice ? '· PRACTICE' : '#' + DAY), S / 2, 150);
      x.font = '600 76px "Google Sans Flex", sans-serif';
      x.fillText(badge.name, S / 2, 830, S - 120);
      x.font = '500 40px "Google Sans Flex", sans-serif';
      x.fillStyle = '#1a0e08';
      x.fillText(score + ' of 5 right · BaseCalculator', S / 2, 920);
      cv.toBlob((blob) => { if (blob) UI.download('nutrition-badge.png', blob); }, 'image/png');
    }
    intro();
  }

  document.addEventListener('DOMContentLoaded', () => {
    UI.mount('hl', higherLower);
    UI.mount('plate', plate);
    UI.mount('blitz', blitz);
  });
})();
