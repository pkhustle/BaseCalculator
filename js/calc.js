/*
  BaseCalculator — health tools: pure calculation functions.
  No DOM access here, so every function can be tested in Node:
    node -e "const C=require('./js/calc.js'); console.log(C.planProtein(['lentils','oats'], 90))"
*/
(function (root) {
  'use strict';
  var D = root.HT_DATA || (typeof require === 'function' ? require('./data.js') : null);

  /* ---------- helpers ---------- */
  function rng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function dayNumber(d) {
    d = d || new Date();
    var t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    return Math.floor((t - Date.UTC(2026, 0, 1)) / 864e5) + 1;
  }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function sum(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function shuffle(arr, r) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function frac(x) {
    var whole = Math.floor(x + 1e-9), rem = Math.round((x - whole) * 4) / 4;
    var map = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
    if (rem === 1) { whole += 1; rem = 0; }
    if (!rem) return String(whole);
    return (whole ? whole : '') + map[rem];
  }
  function listJoin(names) {
    if (names.length <= 1) return names.join('');
    return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  }

  /* ---------- 1. Protein & amino acid combiner ---------- */
  function proteinTarget(weight, unit, factor) {
    var kg = unit === 'lb' ? weight * 0.45359237 : weight;
    if (!(kg > 0)) return 0;
    return Math.round(kg * factor);
  }
  function formatMeasure(g, m) {
    if (m.unit === 'tbsp') return frac(Math.max(0.5, Math.round(g / m.g * 2) / 2)) + ' tbsp';
    var cups = g / m.g;
    if (cups < 0.22) return frac(Math.max(0.5, Math.round(cups * 16 * 2) / 2)) + ' tbsp';
    var c = Math.round(cups * 4) / 4;
    return frac(c) + (c <= 1 ? ' cup' : ' cups');
  }
  /* Amino acid score of a blend. alloc: [{food, q}] with q = grams of protein from that food. */
  function blendScore(alloc) {
    var P = 0, prof = {}, k;
    for (k in D.AA_REF) prof[k] = 0;
    alloc.forEach(function (a) { P += a.q; for (var k2 in D.AA_REF) prof[k2] += a.q * a.food.aa[k2]; });
    var score = Infinity, limiting = null, ratios = {};
    for (k in D.AA_REF) {
      var r = P > 0 ? (prof[k] / P) / D.AA_REF[k] : 0;
      ratios[k] = r;
      if (r < score) { score = r; limiting = k; }
    }
    return { score: P > 0 ? score : 0, limiting: limiting, ratios: ratios };
  }
  /* Spread `total` across slots in proportion to weights without passing any cap. */
  function waterfill(weights, caps, total) {
    var n = weights.length, q = new Array(n).fill(0), open = [], i;
    for (i = 0; i < n; i++) open.push(i);
    var left = total;
    for (var guard = 0; guard < 20 && left > 1e-6 && open.length; guard++) {
      var wsum = 0;
      open.forEach(function (j) { wsum += weights[j]; });
      if (wsum <= 0) { open.forEach(function (j) { weights[j] = 1; }); wsum = open.length; }
      var next = [], spent = 0;
      open.forEach(function (j) {
        var add = left * weights[j] / wsum, room = caps[j] - q[j];
        if (add >= room) { q[j] += room; spent += room; } else { q[j] += add; spent += add; next.push(j); }
      });
      left -= spent;
      open = next;
    }
    return q;
  }
  function planProtein(ids, target) {
    var foods = ids.map(function (id) { return byId(D.proteinFoods, id); }).filter(Boolean);
    if (!foods.length || !(target > 0)) return null;
    var n = foods.length;
    var pg = foods.map(function (f) { return f.per100.p / 100; });
    var capsP = foods.map(function (f, i) { return f.cap * pg[i]; });
    var maxP = sum(capsP);
    var P = Math.min(target, maxP);

    function evaluate(q) {
      var alloc = foods.map(function (f, i) { return { food: f, q: q[i] }; });
      var s = blendScore(alloc), tot = sum(q), ent = 0;
      if (n > 1) {
        q.forEach(function (x) { var p = x / tot; if (p > 0) ent -= p * Math.log(p); });
        ent /= Math.log(n);
      } else ent = 1;
      var fit = s.score >= 1 ? 2 + 0.5 * ent + Math.min(s.score - 1, 0.15) : s.score + 0.05 * ent;
      return { q: q, score: s.score, limiting: s.limiting, fit: fit };
    }

    var best;
    if (target >= maxP) {
      best = evaluate(capsP.slice());
    } else {
      var r = rng(7 + Math.round(target) * 131 + ids.join('').length * 17);
      for (var k = 0; k < 2400; k++) {
        var w = [];
        for (var i = 0; i < n; i++) w.push(k === 0 ? 1 : -Math.log(1 - r()));
        var cand = evaluate(waterfill(w, capsP, P));
        if (!best || cand.fit > best.fit) best = cand;
      }
    }

    /* Round to kitchen-friendly amounts and recompute. */
    var items = foods.map(function (f, i) {
      var g = best.q[i] / pg[i];
      var step = f.measure.unit === 'tbsp' ? f.measure.g / 2 : 5;
      var grams = Math.min(f.cap, Math.max(g > 0.5 ? step : 0, Math.round(g / step) * step));
      return {
        id: f.id, name: f.name, emoji: f.emoji, state: f.state, meal: f.meal,
        grams: grams, protein: r1(grams * pg[i]),
        kcal: Math.round(grams * f.per100.kcal / 100), fib: r1(grams * f.per100.fib / 100),
        measure: grams > 0 ? formatMeasure(grams, f.measure) : '—'
      };
    });
    var alloc = items.map(function (it, i) { return { food: foods[i], q: it.protein }; });
    var final = blendScore(alloc);
    var totalP = r1(sum(items.map(function (x) { return x.protein; })));
    items.forEach(function (it) { it.share = totalP > 0 ? it.protein / totalP : 0; });
    return {
      target: target,
      items: items,
      protein: totalP,
      kcal: sum(items.map(function (x) { return x.kcal; })),
      fib: r1(sum(items.map(function (x) { return x.fib; }))),
      score: final.score,
      complete: final.score >= 0.995,
      limiting: final.limiting,
      limitingName: D.AA_NAMES[final.limiting],
      shortfall: Math.max(0, Math.round(target - totalP)),
      notes: pairingNotes(foods, final),
      meals: mealSplit(items)
    };
  }
  function pairingNotes(foods, blend) {
    var notes = [], byLimit = {};
    foods.forEach(function (f) {
      var own = blendScore([{ food: f, q: 1 }]);
      if (own.score < 1) (byLimit[own.limiting] = byLimit[own.limiting] || []).push(f);
    });
    Object.keys(byLimit).forEach(function (aa) {
      var low = byLimit[aa];
      var helpers = foods.filter(function (f) { return low.indexOf(f) < 0 && f.aa[aa] / D.AA_REF[aa] >= 1.15; });
      var lowNames = listJoin(low.map(function (f) { return f.name.toLowerCase(); }));
      var verb = (low.length > 1 || plural(low[0].name)) ? 'run' : 'runs';
      if (helpers.length) {
        notes.push(cap(lowNames) + ' ' + verb + ' low on ' + D.AA_NAMES[aa] + '; ' +
          listJoin(helpers.map(function (f) { return f.name.toLowerCase(); })) + ((helpers.length > 1 || plural(helpers[0].name)) ? ' cover' : ' covers') + ' it.');
      } else {
        notes.push(cap(lowNames) + ' ' + verb + ' low on ' + D.AA_NAMES[aa] + ', and nothing else in your mix makes up for it.');
      }
    });
    if (blend.score < 0.995) {
      var aa = blend.limiting;
      var fix = D.proteinFoods.filter(function (f) {
        return foods.indexOf(f) < 0 && f.aa[aa] / D.AA_REF[aa] >= 1.2;
      }).slice(0, 3).map(function (f) { return f.name.toLowerCase(); });
      if (fix.length) notes.push('Add ' + listJoin(fix).replace(/ and /, ' or ') + ' to bring up the ' + D.AA_NAMES[aa] + '.');
    }
    return notes;
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function plural(name) { return /s$/i.test(name) && !/rice$/i.test(name); }
  function mealSplit(items) {
    var groups = { breakfast: [], main: [], dinner: [], snack: [] };
    items.forEach(function (it) { if (it.grams > 0) groups[it.meal].push(it.name.toLowerCase()); });
    var out = [];
    if (groups.breakfast.length) out.push({ meal: 'Breakfast', foods: groups.breakfast });
    var mains = groups.main.concat(groups.dinner);
    if (mains.length) out.push({ meal: 'Lunch and dinner', foods: mains });
    if (groups.snack.length) out.push({ meal: 'Snack', foods: groups.snack });
    return out;
  }

  /* ---------- 2. Fiber gap ---------- */
  function fiberReport(counts, target) {
    var total = 0, eaten = [];
    D.fiberFoods.forEach(function (f) {
      var c = counts[f.id] || 0;
      if (c > 0) { total += c * f.fib; eaten.push(f.id); }
    });
    total = r1(total);
    var deficit = r1(Math.max(0, target - total));
    var cands = [];
    D.fiberSwaps.forEach(function (s) {
      var c = counts[s.from] || 0;
      if (c > 0) cands.push({ title: s.title, detail: s.detail, gain: r1(s.perServing ? s.gain * Math.min(c, 2) : s.gain), gentle: s.gentle, swap: true });
    });
    D.fiberAdds.forEach(function (a) { cands.push({ title: a.title, detail: a.detail, gain: a.gain, gentle: a.gentle, swap: false }); });
    var big = deficit > 10;
    cands.sort(function (a, b) {
      if (a.swap !== b.swap) return a.swap ? -1 : 1;
      if (big && a.gentle !== b.gentle) return a.gentle ? -1 : 1;
      return b.gain - a.gain;
    });
    var picks = cands.slice(0, 3);
    var gain = r1(sum(picks.map(function (p) { return p.gain; })));
    return {
      total: total, target: target, deficit: deficit, pct: Math.min(1, total / target),
      swaps: picks, gain: gain, closes: gain >= deficit,
      weeksToClose: deficit > 0 ? Math.ceil(deficit / 5) : 0
    };
  }

  /* ---------- 3. Hidden sugar & ultra-processed score ---------- */
  function sugarReport(picks, sex) {
    var limitDay = D.sugarLimits[sex] || D.sugarLimits.women;
    var rows = picks.map(function (p) {
      var s = byId(D.sugarStaples, p.id);
      var weekly = s.sugar * p.perWeek, altWeekly = s.alt.sugar * p.perWeek;
      return {
        id: s.id, name: s.name, emoji: s.emoji, serving: s.serving, perWeek: p.perWeek, nova: s.nova,
        weekly: weekly, tsp: r1(weekly / 4), alt: s.alt.name, saveTsp: r1((weekly - altWeekly) / 4), note: s.note || ''
      };
    });
    var weekly = sum(rows.map(function (r) { return r.weekly; }));
    var upfPts = sum(rows.map(function (r) { return r.nova === 4 ? 1 : r.nova === 3 ? 0.5 : 0; }));
    return {
      rows: rows,
      weeklyG: weekly,
      tsp: Math.round(weekly / 4),
      limitWeekTsp: Math.round(limitDay * 7 / 4),
      pctOfLimit: weekly / (limitDay * 7),
      saveTsp: Math.round(sum(rows.map(function (r) { return r.saveTsp; }))),
      upfCount: rows.filter(function (r) { return r.nova === 4; }).length,
      upfScore: rows.length ? Math.round(100 * upfPts / rows.length) : 0
    };
  }

  /* ---------- 4. Grocery budget to protein ---------- */
  function dietAllows(diet, itemDiet) { return D.DIET_ORDER.indexOf(itemDiet) <= D.DIET_ORDER.indexOf(diet); }
  function groceryRank(diet, prices) {
    prices = prices || {};
    return D.groceryItems.filter(function (it) { return dietAllows(diet, it.diet); }).map(function (it) {
      var price = prices[it.id] > 0 ? prices[it.id] : it.price;
      return {
        id: it.id, name: it.name, emoji: it.emoji, unit: it.unit, price: price, protein: it.protein, fib: it.fib,
        max: it.max, also: it.also, perDollar: it.protein / price
      };
    }).sort(function (a, b) { return b.perDollar - a.perDollar; });
  }
  function groceryList(budget, diet, prices, people, proteinShare) {
    people = Math.max(1, Math.min(8, Math.round(people || 1)));
    proteinShare = proteinShare || 0.6;
    var ranked = groceryRank(diet, prices);
    var pBudget = budget * proteinShare, spent = 0, qty = {}, order = [], got = 0;
    var need = people * 7 * 100; /* a generous 100 g a day each, with protein from other food on top */
    function add(it) { qty[it.id] = (qty[it.id] || 0) + 1; spent += it.price; got += it.protein; if (order.indexOf(it) < 0) order.push(it); }
    ranked.forEach(function (it) { if (order.length < 6 && got < need && spent + it.price <= pBudget + 1e-9) add(it); });
    var progress = true;
    while (progress && got < need) {
      progress = false;
      for (var i = 0; i < ranked.length; i++) {
        var it = ranked[i];
        if ((qty[it.id] || 0) < it.max * people && spent + it.price <= pBudget + 1e-9 && (qty[it.id] || order.length >= 6)) {
          add(it); progress = true; break;
        }
      }
    }
    var proteinCost = spent;
    var produce = [], pQty = {};
    var left = budget - spent;
    for (var round = 0; round < people * 2; round++) {
      D.groceryProduce.forEach(function (pr) {
        if (round > 0 && ((pQty[pr.id] || 0) >= people * 2 || (pr.price > 2 && (pQty[pr.id] || 0) >= people))) return;
        if (pr.price <= left + 1e-9) {
          pQty[pr.id] = (pQty[pr.id] || 0) + 1; left -= pr.price;
          if (produce.indexOf(pr) < 0) produce.push(pr);
        }
      });
    }
    var lines = order.map(function (it) {
      return { id: it.id, name: it.name, emoji: it.emoji, unit: it.unit, qty: qty[it.id], cost: qty[it.id] * it.price, protein: qty[it.id] * it.protein, fib: qty[it.id] * it.fib, kind: 'protein' };
    });
    var pLines = produce.map(function (pr) {
      return { id: pr.id, name: pr.name, emoji: pr.emoji, unit: pr.unit, qty: pQty[pr.id], cost: pQty[pr.id] * pr.price, protein: 0, fib: 0, kind: 'produce', also: pr.also };
    });
    var protein = sum(lines.map(function (l) { return l.protein; }));
    var all = lines.concat(pLines);
    return {
      budget: budget, ranked: ranked, lines: lines, produce: pLines,
      cost: Math.round(sum(all.map(function (l) { return l.cost; })) * 100) / 100,
      proteinCost: Math.round(proteinCost * 100) / 100,
      protein: protein, people: people, perDay: Math.round(protein / 7 / people), left: Math.round(left * 100) / 100,
      fib: sum(lines.map(function (l) { return l.fib; }))
    };
  }
  function groceryText(list) {
    var out = ['Shopping list — $' + list.cost.toFixed(2) + ' of $' + list.budget, ''];
    out.push('Protein foods');
    list.lines.forEach(function (l) { out.push('[ ] ' + l.qty + ' × ' + l.name + ' (' + l.unit + ') — $' + l.cost.toFixed(2)); });
    if (list.produce.length) {
      out.push('', 'Produce and basics');
      list.produce.forEach(function (l) { out.push('[ ] ' + l.qty + ' × ' + l.name + ' (' + l.unit + ') — $' + l.cost.toFixed(2)); });
    }
    out.push('', 'About ' + list.protein + ' g protein for the week: ' + list.perDay + ' g a day' + (list.people > 1 ? ' per person for ' + list.people + ' people.' : '.'));
    out.push('Prices are estimates; check your store.');
    return out.join('\n');
  }

  /* ---------- 5. Fridge-to-plate recipe ---------- */
  var HOW = {
    eggs: 'Scramble the eggs softly, 2 to 3 min.',
    chicken: 'Cook the chicken, sliced thin, until no pink remains, about 8 min.',
    salmon: 'Sear the salmon skin-side down for 5 min, then flip it for 3.',
    shrimp: 'Cook the shrimp about 2 min a side, until pink.',
    tuna: 'Flake in the tuna; it needs no cooking.',
    tofu: 'Pat the tofu dry, cube it and cook until golden, about 7 min.',
    chickpeas: 'Add the chickpeas with a pinch of cumin and warm them 3 min.',
    blackbeans: 'Add the black beans with a pinch of cumin and warm them 3 min.',
    lentils: 'Add the lentils and warm them through, 3 min.',
    edamame: 'Add the edamame straight from frozen and cook 4 min.'
  };
  function lower(it) { return it.name.toLowerCase().replace('greek', 'Greek'); }
  function howTo(list) { return list.map(function (x) { return HOW[x.id] || ('Warm the ' + lower(x) + '.'); }).join(' '); }
  function makeRecipe(ids, goal, extras) {
    var items = ids.map(function (id) { return byId(D.fridgeItems, id); }).filter(Boolean);
    extras = extras || [];
    if (items.length + extras.length < 2) return null;
    function has(cat) { return items.filter(function (i) { return [].concat(cat).indexOf(i.cat) >= 0; }); }
    var prot = has(['protein', 'legume']), dairy = has('dairy'), cheese = has('cheese');
    var veg = has(['veg', 'green']), starch = has('starch'), fruit = has('fruit'), sauce = has(['sauce', 'fat']);
    var grain = has(['grain', 'pasta', 'tortilla', 'bread', 'oats']);
    var g0 = grain[0], p0 = prot[0], eggs = byIdIn(items, 'eggs');

    var tpl;
    if (g0 && g0.cat === 'oats') tpl = (fruit.length || dairy.length || byIdIn(items, 'pb')) && !veg.length ? 'oatbowl' : 'savoryoats';
    else if (g0 && g0.cat === 'pasta') tpl = 'pasta';
    else if (g0 && g0.cat === 'tortilla') tpl = cheese.length ? 'quesadilla' : 'tacos';
    else if (g0 && g0.cat === 'grain') tpl = eggs ? 'friedrice' : 'bowl';
    else if (g0 && g0.cat === 'bread') tpl = 'toast';
    else if (starch.length) tpl = 'potato';
    else if (eggs) tpl = 'scramble';
    else if (!prot.length && !veg.length && (fruit.length || dairy.length)) tpl = 'yogurtbowl';
    else if (has('green').length && !has('veg').length) tpl = 'salad';
    else tpl = 'skillet';
    var sweet = tpl === 'oatbowl' || tpl === 'yogurtbowl';

    /* Goal-shaped portions. */
    var mult = {};
    items.forEach(function (it) {
      var m = 1;
      if (goal === 'protein' && (it.cat === 'protein' || it.cat === 'legume' || it.cat === 'dairy')) m = 1.5;
      if (goal === 'fiber' && (it.cat === 'legume' || it.cat === 'veg' || it.cat === 'green' || it.cat === 'fruit')) m = 1.5;
      if (goal === 'inflammation' && (it.cat === 'veg' || it.cat === 'green' || it.cat === 'fruit')) m = 1.25;
      mult[it.id] = m;
    });
    var useOil = !sweet;
    var macro = { kcal: 0, p: 0, c: 0, f: 0, fib: 0 };
    items.forEach(function (it) { ['kcal', 'p', 'c', 'f', 'fib'].forEach(function (k) { macro[k] += it[k] * mult[it.id]; }); });
    if (useOil) ['kcal', 'p', 'c', 'f', 'fib'].forEach(function (k) { macro[k] += D.pantryOil[k]; });
    macro = { kcal: Math.round(macro.kcal), p: Math.round(macro.p), c: Math.round(macro.c), f: Math.round(macro.f), fib: r1(macro.fib) };

    var ingredients = items.map(function (it) {
      var m = mult[it.id];
      return { emoji: it.emoji, name: it.name, amount: (m !== 1 ? (m === 1.5 ? '1½ × ' : '1¼ × ') : '') + it.portion };
    });
    extras.forEach(function (x) { ingredients.push({ emoji: '🛒', name: x, amount: 'to taste (not counted in macros)' }); });
    if (useOil) ingredients.push({ emoji: '🫒', name: 'Olive oil, salt, pepper, garlic', amount: 'from the pantry' });

    /* Names */
    var vegNames = listJoin(veg.map(lower));
    var protName = p0 ? shortName(p0) : (dairy[0] ? shortName(dairy[0]) : '');
    var vegName = veg[0] ? shortName(veg[0]) : (starch[0] ? shortName(starch[0]) : (fruit[0] ? shortName(fruit[0]) : ''));
    var flavor = goal === 'inflammation' ? 'Turmeric-garlic ' : goal === 'fiber' ? 'Double-veg ' : goal === 'protein' ? 'Protein-packed ' : '';
    var titles = {
      oatbowl: (fruit[0] ? shortName(fruit[0]) : 'Peanut butter') + ' oat bowl',
      savoryoats: 'Savory oats with ' + (vegName || 'greens') + (protName ? ' and ' + protName.toLowerCase() : ''),
      pasta: (protName && vegName ? protName + ' and ' + vegName.toLowerCase() : (protName || vegName || 'Garlic')) + ' pasta',
      quesadilla: (protName || vegName || 'Cheese') + ' quesadilla',
      tacos: (protName || vegName) + (protName && vegName ? ' and ' + vegName.toLowerCase() : '') + ' tacos',
      friedrice: (vegName ? vegName + ' ' : 'Veggie ') + 'fried rice with egg',
      bowl: (protName || vegName) + (protName && vegName ? ' and ' + vegName.toLowerCase() : '') + ' bowl',
      toast: (protName || vegName || 'Loaded') + ' toast',
      potato: 'Loaded sweet potato' + (protName ? ' with ' + protName.toLowerCase() : ''),
      scramble: (vegName ? vegName + ' and egg' : 'Soft egg') + ' scramble',
      yogurtbowl: (fruit[0] ? shortName(fruit[0]) : 'Honey') + ' yogurt bowl',
      salad: 'Warm ' + (protName ? protName.toLowerCase() : 'green') + ' salad with ' + (vegName ? vegName.toLowerCase() : 'greens'),
      skillet: (protName || vegName) + (protName && vegName ? ' and ' + vegName.toLowerCase() : '') + ' skillet'
    };
    var base = titles[tpl].replace(/  +/g, ' ');
    var title = sweet || !flavor ? base.charAt(0).toUpperCase() + base.slice(1) : flavor + base.charAt(0).toLowerCase() + base.slice(1);

    /* Steps and time */
    var pCook = prot.length ? Math.max.apply(null, prot.map(function (x) { return x.cook; })) : 0;
    var vCook = veg.length ? Math.max.apply(null, veg.map(function (x) { return x.cook; })) : 0;
    var protHow = howTo(prot);
    var oilLine = goal === 'inflammation' ? 'Warm 2 tsp olive oil with ½ tsp turmeric, a pinch of black pepper and a sliced garlic clove for 30 seconds.' : 'Heat 2 tsp olive oil in a skillet over medium-high.';
    var sauceLine = sauce.length ? ' Top with ' + listJoin(sauce.map(lower)) + '.' : '';
    var cheeseLine = cheese.length ? ' Scatter the ' + listJoin(cheese.map(lower)) + ' on top.' : '';
    var steps = [], mins;
    var cookProt = prot.filter(function (x) { return x.cook > 0; }).length;
    switch (tpl) {
      case 'pasta':
        steps.push('Boil salted water and cook the pasta, about 10 min. Save ½ cup of the water.');
        steps.push(oilLine);
        if (prot.length) steps.push(protHow);
        if (veg.length) steps.push('Add the ' + vegNames + '; cook ' + vCook + ' min.');
        steps.push('Toss in the drained pasta with a splash of pasta water.' + cheeseLine + sauceLine + ' Finish with lemon and black pepper.');
        mins = 2 + Math.max(10, pCook + vCook) + 2; break;
      case 'friedrice':
        steps.push(oilLine);
        if (veg.length) steps.push('Stir-fry the ' + vegNames + ' for ' + Math.max(2, vCook) + ' min.');
        steps.push('Push everything aside and scramble the eggs in the gap, 2 min.');
        if (prot.filter(function (x) { return x.id !== 'eggs'; }).length) steps.push(howTo(prot.filter(function (x) { return x.id !== 'eggs'; })));
        steps.push('Add the cold rice and toss on high heat for 3 min. Season with soy sauce or salt.' + sauceLine);
        mins = 2 + Math.max(2, vCook) + 2 + 3 + 1; break;
      case 'tacos':
      case 'quesadilla':
        steps.push(oilLine);
        if (prot.length) steps.push(protHow);
        if (veg.length) steps.push('Add the ' + vegNames + ' and cook ' + Math.max(2, vCook) + ' min.');
        if (tpl === 'quesadilla') steps.push('Fill a tortilla with the mix and the ' + listJoin(cheese.map(lower)) + ', fold, and crisp 2 min a side.' + sauceLine);
        else steps.push('Char the tortillas over the flame or in a dry pan, 30 seconds a side. Fill and add a squeeze of lime.' + sauceLine);
        mins = 2 + pCook + Math.max(2, vCook) + 3; break;
      case 'bowl':
        steps.push('Warm the ' + lower(g0) + ' with a splash of water, covered, 2 min in the microwave.');
        steps.push(oilLine);
        if (prot.length) steps.push(protHow);
        if (veg.length) steps.push('Add the ' + vegNames + '; cook ' + vCook + ' min.');
        steps.push('Pile it all on the ' + lower(g0) + '.' + cheeseLine + sauceLine + ' Squeeze lemon over everything.');
        mins = 2 + pCook + vCook + 2; break;
      case 'toast':
        steps.push('Toast the bread.');
        if (cookProt || veg.filter(function (v) { return v.cook > 0; }).length) {
          steps.push(oilLine);
          if (prot.length) steps.push(protHow);
          if (veg.length) steps.push('Add the ' + vegNames + '; cook ' + Math.max(1, vCook) + ' min.');
        }
        steps.push('Pile everything on the toast.' + cheeseLine + sauceLine + ' Finish with black pepper and flaky salt.');
        mins = 2 + pCook + vCook + 2; break;
      case 'potato':
        steps.push('Prick the sweet potato and microwave it 6 to 7 min, turning once.');
        steps.push(oilLine);
        if (prot.length) steps.push(protHow);
        if (veg.length) steps.push('Add the ' + vegNames + '; cook ' + vCook + ' min.');
        steps.push('Split the potato, mash the inside with a fork and pile on the filling.' + cheeseLine + sauceLine);
        mins = 1 + Math.max(7, pCook + vCook) + 2; break;
      case 'scramble':
        steps.push(oilLine);
        if (veg.length) steps.push('Cook the ' + vegNames + ' for ' + Math.max(1, vCook) + ' min.');
        var others = prot.filter(function (x) { return x.id !== 'eggs'; });
        if (others.length) steps.push(howTo(others));
        steps.push('Pour in the beaten eggs, lower the heat and fold gently for 2 to 3 min.' + cheeseLine + sauceLine);
        mins = 2 + Math.max(1, vCook) + (others.length ? Math.max.apply(null, others.map(function (x) { return x.cook; })) : 0) + 3; break;
      case 'oatbowl':
        steps.push('Microwave the oats with ¾ cup water or milk for 2 to 3 min, stirring once.');
        steps.push('Stir in a pinch of salt and cinnamon.');
        steps.push('Top with the ' + listJoin(items.filter(function (x) { return x.cat !== 'oats'; }).map(lower)) + '.');
        mins = 5; break;
      case 'savoryoats':
        steps.push('Microwave the oats with ¾ cup water and a pinch of salt for 2 to 3 min.');
        steps.push(oilLine);
        if (prot.length) steps.push(protHow);
        if (veg.length) steps.push('Add the ' + vegNames + '; cook ' + vCook + ' min.');
        steps.push('Spoon it over the oats.' + cheeseLine + sauceLine + ' Finish with black pepper.');
        mins = 3 + pCook + vCook + 1; break;
      case 'yogurtbowl':
        steps.push('Spoon the ' + listJoin(dairy.map(lower)) + ' into a bowl.');
        steps.push('Top with the ' + listJoin(fruit.concat(sauce).map(lower)) + '.');
        steps.push('Add a pinch of cinnamon. Eat cold.');
        mins = 3; break;
      case 'salad':
        steps.push(oilLine);
        if (prot.length) steps.push(protHow);
        steps.push('Off the heat, toss in the ' + vegNames + ' so it wilts just slightly.');
        steps.push('Dress with lemon, salt and pepper.' + cheeseLine + sauceLine);
        mins = 2 + pCook + 3; break;
      default:
        steps.push(oilLine);
        if (prot.length) steps.push(protHow);
        if (veg.length) steps.push('Add the ' + vegNames + '; cook ' + vCook + ' min, tossing.');
        steps.push('Season with salt, pepper and lemon.' + cheeseLine + sauceLine);
        mins = 2 + pCook + vCook + 2;
    }
    mins = Math.max(3, Math.min(15, mins));

    var aiCount = items.filter(function (x) { return x.ai; }).length;
    var check;
    if (goal === 'fiber') check = { ok: macro.fib >= 10, text: macro.fib >= 10 ? macro.fib + ' g fiber, a strong high-fiber plate' : macro.fib + ' g fiber, under the 10 g mark' };
    else if (goal === 'protein') check = { ok: macro.p >= 30, text: macro.p >= 30 ? macro.p + ' g protein, a strong high-protein plate' : macro.p + ' g protein, under the 30 g mark' };
    else check = { ok: aiCount >= 2, text: aiCount + ' anti-inflammatory ' + (aiCount === 1 ? 'ingredient' : 'ingredients') + ' plus olive oil, turmeric and garlic' };

    return { title: title, template: tpl, minutes: mins, ingredients: ingredients, steps: steps, macro: macro, check: check, boost: D.goalBoosts[goal] };
  }
  function byIdIn(items, id) { for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i]; return null; }
  function shortName(it) {
    var map = { blackbeans: 'Black bean', chickpeas: 'Chickpea', lentils: 'Lentil', eggs: 'Egg', mushrooms: 'Mushroom', tomatoes: 'Tomato',
      carrots: 'Carrot', peas: 'Pea', berries: 'Berry', yogurt: 'Yogurt', cottage: 'Cottage cheese', tuna: 'Tuna', chicken: 'Chicken', pepper: 'Pepper', sweetpotato: 'Sweet potato' };
    return map[it.id] || it.name.replace(/^Cooked /, '');
  }

  /* ---------- 7. Label decoder ---------- */
  function splitTop(text) {
    var out = [], depth = 0, cur = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (ch === '(' || ch === '[') depth++;
      if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
      if ((ch === ',' || ch === ';') && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out.filter(Boolean);
  }
  function decodeLabel(raw) {
    var text = String(raw || '').toLowerCase().replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').replace(/[“”]/g, '"');
    var i = text.indexOf('ingredients');
    if (i >= 0) text = text.slice(i + 11).replace(/^[\s:.-]+/, '');
    var c = text.search(/\b(contains(?!\s*(\d|less|one or more|two percent|2 percent))|may contain|allergen|distributed by|manufactured)\b/);
    if (c > 0) text = text.slice(0, c);
    text = text.replace(/\.\s*$/, '');
    if (text.replace(/[^a-z]/g, '').length < 3) return null;
    var parts = text.split(/[,;()\[\]]|\.(?!\d)|\band\/or\b/).map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 1; });
    var top = splitTop(text);

    function scan(rules) {
      var found = [], names = {};
      parts.forEach(function (part) {
        for (var k = 0; k < rules.length; k++) {
          var m = part.match(rules[k].re);
          if (m) {
            if (!names[rules[k].name]) { names[rules[k].name] = 1; found.push({ name: rules[k].name, match: m[0].trim(), note: rules[k].note || '', sev: rules[k].sev || 8 }); }
            break;
          }
        }
      });
      return found;
    }
    var oils = scan(D.labelRules.oils);
    var sugars = scan(D.labelRules.sugars);
    var additives = scan(D.labelRules.additives);
    sugars.forEach(function (s) { s.note = 'A form of added sugar. Every name counts toward the same daily limit.'; s.sev = 8; });
    var topSugar = top.slice(0, 3).some(function (t) {
      var head = t.split('(')[0];
      return D.labelRules.sugars.some(function (r) { return r.re.test(head); });
    });
    var score = 100;
    score -= Math.min(40, sum(oils.map(function (o) { return o.sev; })));
    score -= Math.min(40, sugars.length * 8) + (topSugar ? 10 : 0);
    score -= Math.min(45, sum(additives.map(function (a) { return a.sev; })));
    var count = parts.length;
    score -= count > 20 ? 10 : count > 10 ? 5 : 0;
    score = Math.max(0, Math.min(100, score));
    var grade = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : score >= 40 ? 'D' : 'F';
    return { grade: grade, score: score, count: count, topSugar: topSugar, oils: oils, sugars: sugars, additives: additives };
  }

  /* ---------- 8. Higher or Lower ---------- */
  function hlPair(r, avoid) {
    var keys = Object.keys(D.hlMetrics), foods = D.hlFoods;
    for (var tries = 0; tries < 400; tries++) {
      var m = keys[Math.floor(r() * keys.length)];
      var a = foods[Math.floor(r() * foods.length)], b = foods[Math.floor(r() * foods.length)];
      if (a === b) continue;
      if (avoid && (avoid.indexOf(a.id) >= 0 || avoid.indexOf(b.id) >= 0)) continue;
      var va = a[m], vb = b[m], hi = Math.max(va, vb);
      if (Math.abs(va - vb) < Math.max(D.hlMetrics[m].min, 0.2 * hi)) continue;
      return { a: a, b: b, m: m };
    }
    return { a: foods[0], b: foods[1], m: 'fib' };
  }
  function hlGame(seed, withOpeners) {
    var r = rng(seed), i = 0, last = [];
    return function next() {
      var pair;
      if (withOpeners && i < D.hlOpeners.length) {
        var o = D.hlOpeners[i];
        pair = { a: byId(D.hlFoods, o.a), b: byId(D.hlFoods, o.b), m: o.m };
      } else pair = hlPair(r, last);
      if (r() < 0.5) pair = { a: pair.b, b: pair.a, m: pair.m };
      last = [pair.a.id, pair.b.id];
      i++;
      return pair;
    };
  }
  function hlTier(streak) {
    if (streak >= 15) return 'Nutrition Oracle';
    if (streak >= 10) return 'Macro Sleuth';
    if (streak >= 6) return 'Label Reader';
    if (streak >= 3) return 'Pantry Regular';
    return 'Snack Rookie';
  }

  /* ---------- 9. Balanced plate ---------- */
  function plateTotals(ids) {
    var t = { kcal: 0, p: 0, fib: 0, price: 0, micros: [] };
    ids.forEach(function (id) {
      var f = byId(D.plateFoods, id);
      if (!f) return;
      t.kcal += f.kcal; t.p += f.p; t.fib += f.fib; t.price += f.price;
      f.micros.forEach(function (m) { if (t.micros.indexOf(m) < 0) t.micros.push(m); });
    });
    t.kcal = Math.round(t.kcal); t.p = r1(t.p); t.fib = r1(t.fib); t.price = Math.round(t.price * 100) / 100;
    return t;
  }
  function plateScore(t, mode) {
    var G = D.plateGoals;
    var bars = { p: t.p >= G.p, fib: t.fib >= G.fib, micros: t.micros.length >= G.micros };
    var capOk = mode === 'budget' ? t.price <= G.budgetCap + 1e-9 : t.kcal <= G.kcalCap;
    var greens = (bars.p ? 1 : 0) + (bars.fib ? 1 : 0) + (bars.micros ? 1 : 0);
    return { bars: bars, capOk: capOk, greens: greens, win: greens === 3 && capOk };
  }

  /* ---------- 10. Myth or Fact ---------- */
  function blitzSet(day) {
    var r = rng(day * 104729 + 7);
    return shuffle(D.myths.map(function (_, i) { return i; }), r).slice(0, 5).map(function (i) { return D.myths[i]; });
  }
  function blitzBadge(score) {
    for (var i = 0; i < D.blitzBadges.length; i++) if (score >= D.blitzBadges[i].min) return D.blitzBadges[i];
    return D.blitzBadges[D.blitzBadges.length - 1];
  }

  var C = {
    rng: rng, dayNumber: dayNumber, byId: byId, r1: r1, frac: frac, listJoin: listJoin,
    proteinTarget: proteinTarget, formatMeasure: formatMeasure, blendScore: blendScore, planProtein: planProtein,
    fiberReport: fiberReport, sugarReport: sugarReport,
    groceryRank: groceryRank, groceryList: groceryList, groceryText: groceryText,
    makeRecipe: makeRecipe, decodeLabel: decodeLabel,
    hlGame: hlGame, hlTier: hlTier, plateTotals: plateTotals, plateScore: plateScore,
    blitzSet: blitzSet, blitzBadge: blitzBadge
  };
  root.HT_CALC = C;
  if (typeof module === 'object' && module.exports) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
