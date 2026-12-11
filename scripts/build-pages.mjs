/*
  BaseCalculator — page generator.
  Writes index.html (the hub) and one page per tool from the content below, so the nav,
  footer and head stay identical everywhere. Edit this file, then run:

    node scripts/build-pages.mjs

  No dependencies. The pages it writes are plain static HTML.
*/
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'BaseCalculator';
const YEAR = 2026;

/* ---------- Content ---------- */
const GROUPS = {
  calc: { id: 'calculators', name: 'Calculators', kind: 'Calculator', emoji: '🧮', script: 'js/tools-calculators.js' },
  kitchen: { id: 'kitchen', name: 'Kitchen', kind: 'Kitchen', emoji: '🍳', script: 'js/tools-kitchen.js' },
  games: { id: 'games', name: 'Games', kind: 'Game', emoji: '🎮', script: 'js/tools-games.js' }
};

const TOOLS = [
  {
    slug: 'protein-combiner', group: 'calc', tool: 'protein', emoji: '🫘', stage: '',
    short: 'Plant protein combiner', cellDesc: 'Portions that hit your target with every amino acid covered.',
    title: 'Plant Protein Combiner: Complete Amino Acids from Whole Foods',
    description: 'Pick your body weight and favorite whole foods, like lentils, tofu, oats, hemp seeds and chickpeas. Get exact portions that hit your protein target with every essential amino acid covered.',
    h1: 'Plant protein and amino acid combiner',
    lede: 'Pick your weight and the whole foods you like. Get exact portions that hit your daily protein with every essential amino acid covered.',
    h2: 'Hit your protein target with beans, grains and seeds',
    copy: 'Enter your body weight and pick the whole foods you like. You get exact portions that reach your daily protein and cover every essential amino acid.',
    points: ['Portions in cups and tablespoons, not only grams', 'The mix is scored against the WHO adult amino acid pattern', 'Shows which food fills which gap'],
    source: 'Amino acids: USDA FoodData Central. Reference pattern: WHO/FAO/UNU 2007, adults. Digestibility is not adjusted.',
    code: 'protein-combiner', status: 'Daily plan',
    faq: [
      ['How much protein do I need?', 'The RDA is 0.8 g per kg of body weight. Active people often aim for about 1.2 g per kg, and people building muscle for about 1.6 g per kg. Those are the three goals in the calculator.'],
      ['When is a protein mix "complete"?', 'When each essential amino acid in the mix reaches the WHO/FAO 2007 adult reference amount per gram of protein. Your body pools amino acids over the day, so the foods don\'t have to share a plate.']
    ]
  },
  {
    slug: 'fiber-gap-calculator', group: 'calc', tool: 'fiber', emoji: '🥦', stage: 'is-dawn',
    short: 'Fiber gap', cellDesc: 'Tap yesterday\'s food, get three easy swaps.',
    title: 'Daily Fiber Gap Calculator with Easy Food Swaps',
    description: 'Tap what you ate yesterday to see your fiber total, the gap to your 25 g or 38 g target, and three easy food swaps that close it without bloating.',
    h1: 'Daily fiber gap calculator',
    lede: 'US adults average about 16 g of fiber a day, short of the 25 to 38 g target. Tap what you ate yesterday to see your gap and three easy swaps.',
    h2: 'Count yesterday\'s fiber in ten taps',
    copy: 'Most people guess high. Tap what you ate, see the gap to your target, and get three swaps that close it without the bloating.',
    points: ['Targets of 25 g for women and 38 g for men', 'Swaps built from what you actually ate', 'Gentle, soluble-fiber options first when the gap is big'],
    source: 'Targets: Institute of Medicine dietary reference intakes. Food values: USDA FoodData Central.',
    code: 'fiber-gap', status: 'Yesterday',
    faq: [
      ['Why 25 and 38 grams of fiber?', 'Those are the Institute of Medicine targets for adults up to 50: 14 g for every 1,000 calories. After 50 they drop to 21 g and 30 g.'],
      ['How do I add fiber without bloating?', 'Go up about 5 g a week, start with soluble fiber like oats, chia and berries, and drink an extra glass of water for each 5 g. Gut bacteria adjust in two to three weeks.']
    ]
  },
  {
    slug: 'hidden-sugar-calculator', group: 'calc', tool: 'sugar', emoji: '🥄', stage: 'is-dark',
    short: 'Hidden sugar score', cellDesc: 'Weekly teaspoons from your pantry staples.',
    title: 'Hidden Sugar Calculator and Ultra-Processed Score',
    description: 'Pick the "healthy" staples you buy every week, like granola, flavored yogurt, oat milk and protein bars. See your weekly sugar in teaspoons, an ultra-processed score and whole-food swaps.',
    h1: 'Hidden sugar and ultra-processed score',
    lede: 'Granola, flavored yogurt, oat milk and protein bars add up fast. Pick your weekly staples and see the sugar in teaspoons.',
    h2: 'Find the sugar in your "healthy" staples',
    copy: 'Pick three to five things you buy every week. See the sugar they add up to in teaspoons, an ultra-processed score and a whole-food swap for each.',
    points: ['Weekly total against the American Heart Association limit', 'NOVA processing group for every pick', 'Teaspoons saved by each swap'],
    source: 'Sugar per serving: typical US labels. Limits: American Heart Association. Processing groups: NOVA.',
    code: 'hidden-sugar', status: 'Per week',
    faq: [
      ['What counts as hidden sugar?', 'Added sugar on the label, plus sugar made during processing, like the maltose in oat milk. One teaspoon is 4 g. The AHA suggests at most 25 g a day for women and 36 g for men.'],
      ['What does NOVA group 4 mean?', 'NOVA sorts foods by how processed they are. Group 4, ultra-processed, means industrial formulas with ingredients you would not cook with at home, like emulsifiers, flavorings and protein isolates.']
    ]
  },
  {
    slug: 'grocery-protein-optimizer', group: 'calc', tool: 'grocery', emoji: '🛒', stage: '',
    short: 'Grocery protein optimizer', cellDesc: 'Most protein per dollar, as a shopping list.',
    title: 'Grocery Budget Protein Optimizer and Shopping List',
    description: 'Enter a weekly grocery budget and how you eat. Get whole foods ranked by grams of protein per dollar and a shopping list you can copy or download in one click.',
    h1: 'Grocery budget to protein optimizer',
    lede: 'Enter a weekly budget like $75 and how you eat. Get whole foods ranked by protein per dollar and a shopping list in one click.',
    h2: 'Turn a weekly budget into the most protein per dollar',
    copy: 'Enter a budget and how you eat. Whole foods are ranked by grams of protein per dollar, and the rest of the cart goes to produce.',
    points: ['Edit any price to match your store', 'Vegan, vegetarian, pescatarian or omnivore', 'Copy or download the list in one click'],
    source: 'Prices are typical US supermarket estimates and change by store and season.',
    code: 'grocery-optimizer', status: 'This week',
    faq: [
      ['Are the grocery prices real?', 'They are typical US supermarket prices and will differ by store and season. Every price in the ranking can be edited, and the list updates when you do.'],
      ['Why does the list stop before my budget?', 'It buys about 100 g of protein a day per person, then fills the cart with produce. Whatever is left goes to oil, spices and the rest of your list.']
    ]
  },
  {
    slug: 'fridge-to-plate', group: 'kitchen', tool: 'fridge', emoji: '🍳', stage: 'is-dawn',
    short: 'Fridge to plate', cellDesc: 'Four ingredients, one 15-minute recipe.',
    title: 'Fridge-to-Plate 15-Minute Meal Generator',
    description: 'Tap or type four ingredients left in your fridge, pick a goal (high-fiber, anti-inflammatory or high-protein), and get one 15-minute recipe with steps and macros.',
    h1: 'Fridge-to-plate 15-minute meal generator',
    lede: 'Tap or type four ingredients left in your fridge, pick a goal, and get one recipe with steps, timing and macros.',
    h2: 'Four ingredients in, one 15-minute recipe out',
    copy: 'Tap or type what\'s left in your fridge and pick a goal. You get one plate with steps, timing and macros.',
    points: ['High-fiber, anti-inflammatory or high-protein', 'Portions shift to fit the goal', 'Assumes only olive oil, salt, pepper and garlic'],
    source: 'Macros per plate from USDA FoodData Central.',
    code: 'fridge-to-plate', status: '0 of 4',
    faq: [
      ['What does it assume is in my pantry?', 'Olive oil, salt, pepper, garlic and a lemon. Everything else comes from the ingredients you pick.'],
      ['How are the macros counted?', 'From USDA values for each portion listed, plus 2 teaspoons of olive oil. Typed ingredients the tool doesn\'t know are left out of the numbers.']
    ]
  },
  {
    slug: 'craving-swap', group: 'kitchen', tool: 'craving', emoji: '🍫',
    promo: {
      href: 'https://hop.clickbank.net/?vendor=metabodrop&affiliate=patri198&lid=1',
      img: 'assets/img/promo/metabodrop.webp',
      alt: 'A drop falling into a cup of black coffee, with the headline: 1 drop turns any coffee into a fat-burning coffee',
      title: 'Love your morning coffee?',
      text: 'MetaboDrop is a liquid supplement you add to your daily coffee. See what is in it and how it works on the maker\'s page.',
      cta: 'See MetaboDrop'
    }, stage: 'is-dark',
    short: 'Craving swap', cellDesc: 'A three-ingredient fix with the same texture.',
    title: 'Healthy Craving Swaps: 3-Ingredient Whole-Food Fixes',
    description: 'Craving something salty and crunchy, creamy and sweet, or late-night chocolate? Get a three-ingredient whole-food fix with the same texture and flavor.',
    h1: 'Healthy craving swap engine',
    lede: 'Salty and crunchy, creamy and sweet, or late-night chocolate: get a three-ingredient whole-food fix with the same texture.',
    h2: 'Match the craving, not just the calories',
    copy: 'Pick what you want right now. Get a three-ingredient whole-food fix with the same texture and flavor.',
    points: ['Eight cravings, three fixes each', 'Most take five minutes or less', 'Approximate calories for every fix'],
    source: 'Calories are estimates for the amounts listed.',
    code: 'craving-swap', status: '3 ingredients',
    faq: [
      ['Why match the texture?', 'A craving is often about crunch, creaminess or chew as much as the food itself. A swap with the same texture is more likely to actually satisfy it.'],
      ['Are the calories exact?', 'No. They are estimates for the amounts listed, rounded to the nearest 5 or 10.']
    ]
  },
  {
    slug: 'label-decoder', group: 'kitchen', tool: 'label', emoji: '🔍', stage: '',
    short: 'Label decoder', cellDesc: 'An A-to-F grade for any ingredient list.',
    title: 'Nutrition Label Decoder: A-to-F Ingredient Grade',
    description: 'Paste an ingredient list or snap a photo. Refined oils, hidden sugars and additives are flagged in plain language, with an A-to-F pantry grade.',
    h1: 'Nutrition label decoder',
    lede: 'Snap a photo of an ingredient list or paste it. Get oils, hidden sugars and additives flagged in plain language, with an A-to-F grade.',
    h2: 'Grade any ingredient list from A to F',
    copy: 'Paste an ingredient list or snap a photo of one. The decoder flags refined oils, hidden sugars and additives in plain language.',
    points: ['Knows more than 20 names for sugar', 'Shows exactly which words it matched', 'Photos are read on your device and never uploaded'],
    source: 'The grade starts at 100 and loses points for each flag; every deduction is listed with the result.',
    code: 'label-decoder', status: 'A to F',
    faq: [
      ['How is the grade worked out?', 'It starts at 100. Each sugar name costs 8 points (40 at most), sugar in the first three ingredients costs 10 more, and each oil or additive costs the points shown next to it. Long ingredient lists lose 5 to 10.'],
      ['Are seed oils inflammatory?', 'The evidence that canola or sunflower oil causes inflammation is weak, so the decoder flags them lightly, mainly as a sign of processing. Partially hydrogenated oil is different: it carries trans fat and is flagged hardest.']
    ]
  },
  {
    slug: 'higher-or-lower', group: 'games', tool: 'hl', emoji: '⚖️', stage: 'is-dark',
    short: 'Higher or lower', cellDesc: 'Which food has more? Keep the streak.',
    title: 'Higher or Lower: Nutrition Edition Daily Game',
    description: 'Two foods side by side: which has more fiber, protein, sugar or calories? Build a streak, then copy a spoiler-free emoji scorecard to share.',
    h1: 'Higher or lower: nutrition edition',
    lede: 'Two foods, one question: which has more fiber, protein, sugar or calories? Build a streak and share a spoiler-free scorecard.',
    h2: 'Keep the streak alive',
    copy: 'Pick the food with more of the nutrient asked. One wrong answer ends the run, then share your scorecard without giving away the answers.',
    points: ['The same daily run for everyone', '45 foods and four nutrients', 'An emoji scorecard to paste in the comments'],
    source: 'Nutrient values per stated serving from USDA FoodData Central.',
    code: 'higher-or-lower', status: 'Daily run',
    faq: [
      ['Is everyone\'s daily run the same?', 'Yes. The pairs come from the date, so you can compare streaks with friends without spoiling the answers.'],
      ['What do the tiers mean?', '0 to 2 is Snack Rookie, 3 to 5 Pantry Regular, 6 to 9 Label Reader, 10 to 14 Macro Sleuth, and 15 or more Nutrition Oracle.']
    ]
  },
  {
    slug: 'balanced-plate', group: 'games', tool: 'plate', emoji: '🍽️', stage: 'is-dawn',
    short: 'Balanced plate', cellDesc: 'Build a meal in 20 seconds under a cap.',
    title: 'Build the Balanced Plate: 20-Second Nutrition Game',
    description: 'A 20-second drag-and-drop game: build a meal under a calorie or budget cap while turning the protein, fiber and micronutrient bars green.',
    h1: 'Build the balanced plate',
    lede: 'You have 20 seconds. Drag foods onto the plate and turn the protein, fiber and micronutrient bars green without going over the cap.',
    h2: 'Build a balanced plate in 20 seconds',
    copy: 'Drag foods onto the plate, or tap them. Turn the protein, fiber and micronutrient bars green without going over the cap.',
    points: ['Play with a calorie cap or a budget cap', 'Eight micronutrients tracked', 'Tap a food on the plate to take it off'],
    source: 'Nutrient values from USDA FoodData Central; prices are typical US estimates.',
    code: 'balanced-plate', status: '20 s',
    faq: [
      ['What are the targets?', 'At least 30 g of protein, 12 g of fiber and 6 of the 8 micronutrients, while staying under 750 calories or $6.'],
      ['What counts toward micronutrients?', 'A food counts for a nutrient when its portion gives at least 20% of the Daily Value. The game tracks vitamins A, C and K, folate, iron, calcium, magnesium and B12.']
    ]
  },
  {
    slug: 'myth-or-fact', group: 'games', tool: 'blitz', emoji: '🧠', stage: 'is-dark',
    short: 'Myth or fact blitz', cellDesc: 'Five timed questions, one badge a day.',
    title: 'Myth or Fact: Daily Nutrition Quiz',
    description: 'A 5-question timed daily quiz on viral nutrition myths. Get all five right to earn the Certified Label Detective badge.',
    h1: 'Myth or fact blitz',
    lede: 'Five viral nutrition claims, ten seconds each. Get all five right to earn the Certified Label Detective badge.',
    h2: 'Five questions, ten seconds each',
    copy: 'A daily quiz on the nutrition claims that go viral. Answer fast, read the one-line explanation, and collect your badge.',
    points: ['New questions every day', 'A one-line explanation after each answer', 'Download your badge or copy your score'],
    source: 'Answers draw on the Dietary Guidelines for Americans, WHO and FDA labeling rules.',
    code: 'myth-or-fact', status: 'Daily',
    faq: [
      ['When do new questions arrive?', 'At midnight your time. Everyone gets the same five on the same day.'],
      ['What are the badges?', '5 of 5 earns Certified Label Detective, 4 earns Myth Buster, 3 earns Fact Checker, and anything less is Curious Cook.']
    ]
  }
];

const HUB_FAQ = [
  ['Where do the nutrient values come from?', 'USDA FoodData Central, rounded to one decimal. Mixed dishes like a café smoothie bowl are typical recipes, so treat them as estimates.'],
  ['Why 25 and 38 grams of fiber?', 'Those are the Institute of Medicine targets for adults up to 50: 14 g for every 1,000 calories. After 50 they drop to 21 g and 30 g.'],
  ['What counts as hidden sugar?', 'Added sugar on the label, plus sugar made during processing, like the maltose in oat milk. One teaspoon is 4 g. The AHA suggests at most 25 g a day for women and 36 g for men.'],
  ['When is a protein mix "complete"?', 'When each essential amino acid in the mix reaches the WHO/FAO 2007 adult reference amount per gram of protein. Digestibility is not adjusted.'],
  ['Are the grocery prices real?', 'They are typical US supermarket prices and will differ by store and season. Every price in the ranking can be edited.'],
  ['Is this medical advice?', 'No. These tools are for education. If you have kidney disease, diabetes, an eating disorder or another condition, talk to a doctor or registered dietitian before changing how you eat.']
];

/* ---------- Pieces ---------- */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const href = (t) => t.slug + '.html';
const num = (t) => String(TOOLS.indexOf(t) + 1).padStart(2, '0');

const ARROW = '<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>';
const ARROW_OUT = '<svg class="arrow-out" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/></svg>';
const LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a2e"/><stop offset="1" stop-color="#c2410c"/></linearGradient></defs><rect width="32" height="32" rx="9" fill="url(#lg)"/><circle cx="16" cy="16" r="8.5" fill="none" stroke="#fff6ef" stroke-width="2.6"/><circle cx="16" cy="16" r="3" fill="#fff6ef"/></svg>';
const FAVICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23ff7a2e'/%3E%3Cstop offset='1' stop-color='%23c2410c'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='32' height='32' rx='9' fill='url(%23g)'/%3E%3Ccircle cx='16' cy='16' r='8.5' fill='none' stroke='%23fff6ef' stroke-width='2.6'/%3E%3Ccircle cx='16' cy='16' r='3' fill='%23fff6ef'/%3E%3C/svg%3E";
const FX = '<div class="fx" aria-hidden="true"><i class="fx-bg"></i><i class="fx-glow"></i><i class="fx-ring"></i><i class="fx-ring fx-ring-2"></i><i class="fx-line fx-t"></i><i class="fx-line fx-b"></i><i class="fx-line fx-l"></i><i class="fx-line fx-r"></i><i class="fx-mark fx-m1"></i><i class="fx-mark fx-m2"></i><i class="fx-mark fx-m3"></i><i class="fx-mark fx-m4"></i></div>';

function head({ title, description, ogTitle }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="theme-color" content="#140a05">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${SITE}">
  <meta property="og:title" content="${esc(ogTitle || title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta name="twitter:card" content="summary">
  <link rel="icon" href="${FAVICON}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Google+Sans+Code:wght@300..800&family=Google+Sans+Flex:opsz,wght,ROND@6..144,1..1000,0..100&display=swap">
  <link rel="stylesheet" href="css/styles.css">
  <script>document.documentElement.classList.add('js');</script>
</head>`;
}

function nav(current, group) {
  const groupLink = (g) => `<a href="index.html#${GROUPS[g].id}"${group === g ? ' aria-current="true"' : ''}>${GROUPS[g].name}</a>`;
  return `  <header class="nav" id="nav">
    <a class="nav-logo" href="index.html" aria-label="${SITE} home">
      ${LOGO}
      ${SITE}
    </a>
    <nav class="nav-links" aria-label="Sections">
      ${groupLink('calc')}
      ${groupLink('kitchen')}
      ${groupLink('games')}
      <a href="index.html#sources">Sources</a>
    </nav>
    <div class="nav-end">
      <a class="nav-cta" href="myth-or-fact.html">Today's quiz</a>
      <button class="nav-menu-btn" type="button" aria-expanded="false" aria-controls="nav-panel" aria-label="Open menu"><span></span></button>
    </div>
    <div class="nav-panel" id="nav-panel" data-open="false">
${Object.keys(GROUPS).map((g) => `      <p class="nav-panel-label">${GROUPS[g].name}</p>
${TOOLS.filter((t) => t.group === g).map((t) => `      <a href="${href(t)}"${current === t.slug ? ' aria-current="page"' : ''}><span><span aria-hidden="true">${t.emoji}</span> ${esc(t.short)}</span> <span aria-hidden="true">→</span></a>`).join('\n')}`).join('\n')}
    </div>
  </header>`;
}

function footer(cta) {
  const col = (g) => `      <nav class="foot-col" aria-label="${GROUPS[g].name}">
        <h3>${GROUPS[g].name}</h3>
        <ul>
${TOOLS.filter((t) => t.group === g).map((t) => `          <li><a href="${href(t)}">${esc(t.short)}</a></li>`).join('\n')}
        </ul>
      </nav>`;
  return `  <footer class="site-footer">
    <div class="foot-grid">
      <div class="foot-cta">
        <h2>${esc(cta.h)}</h2>
        <p>${esc(cta.p)}</p>
        <a class="btn btn-light" href="${cta.href}">${esc(cta.label)}
          ${ARROW}
        </a>
      </div>
${col('calc')}
${col('kitchen')}
${col('games')}
    </div>
    <div class="foot-notes">
      <p>© ${YEAR} ${SITE} · <a href="index.html">All ten tools</a></p>
      <p>Nutrient data: <a href="https://fdc.nal.usda.gov/" rel="noopener">USDA FoodData Central</a></p>
      <p class="foot-disclaimer">For education only. Not medical advice.</p>
    </div>
    <div class="foot-sunrise" aria-hidden="true">
      <div class="fs-glow"></div>
      <div class="fs-fit"><span class="fs-word">${SITE}</span></div>
    </div>
  </footer>`;
}

const QUIZ_CTA = { h: 'A new quiz every morning', p: 'Five questions, ten seconds each. Come back tomorrow for a fresh set.', href: 'myth-or-fact.html', label: 'Play today\'s quiz' };
const HL_CTA = { h: 'Keep your streak going', p: 'A new higher-or-lower run every day, with a scorecard you can share.', href: 'higher-or-lower.html', label: 'Play higher or lower' };

function cell(t, cls = '') {
  return `<li${cls ? ` class="${cls}"` : ''}><a class="cell" href="${href(t)}"><span class="cell-icon" aria-hidden="true">${t.emoji}</span><span class="cell-kind">${GROUPS[t.group].kind}</span><span class="cell-name">${esc(t.short)}</span><span class="cell-desc">${esc(t.cellDesc)}</span>${ARROW_OUT}</a></li>`;
}

function faqCells(list) {
  return `<div class="cells faq">
${list.map(([q, a]) => `          <div><h3>${esc(q)}</h3><p>${esc(a)}</p></div>`).join('\n')}
        </div>`;
}

/* ---------- Hub ---------- */
function hub() {
  const board = Object.keys(GROUPS).map((g) => {
    const list = TOOLS.filter((t) => t.group === g);
    const span = list.length === 4 ? 'q' : '';
    return `            <li class="group-head" id="${GROUPS[g].id}"><span aria-hidden="true">${GROUPS[g].emoji}</span>${GROUPS[g].name}<span class="n">${list.length} tools</span></li>
${list.map((t, i) => '            ' + cell(t, [span, list.length === 3 && i === 2 ? 'wide-sm' : ''].filter(Boolean).join(' '))).join('\n')}`;
  }).join('\n');
  return `${head({
    title: `Free Nutrition Calculators and Games | ${SITE}`,
    description: 'Ten free nutrition tools: a plant protein combiner, fiber gap calculator, hidden sugar score, grocery protein optimizer, 15-minute recipe maker, label decoder and three daily games.',
    ogTitle: 'Ten free nutrition tools for eating more whole food'
  })}
<body>
  <a class="skip" href="#tools">Skip to the tools</a>

${nav('')}

  <main id="top">
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-top" id="hero-top">
        <div class="hero-sun" aria-hidden="true"></div>
        <div class="hero-copy">
          <a class="hero-pill" href="myth-or-fact.html" data-enter style="--enter-i:0">
            <span class="pill-icon" aria-hidden="true">🧠</span>
            <span><b>Myth or Fact Blitz</b> · five questions a day</span>
            ${ARROW}
          </a>
          <h1 id="hero-title" data-enter style="--enter-i:1">Ten free nutrition tools for eating more whole food</h1>
          <p data-enter style="--enter-i:2">US adults average about <b>16 g of fiber a day</b>, well short of the 25 to 38 g target. Find your gap, the sugar hiding in your pantry and the most protein $75 can buy.</p>
          <div class="hero-actions" data-enter style="--enter-i:3">
            <a class="btn btn-light" href="fiber-gap-calculator.html">Find my fiber gap
              ${ARROW}
            </a>
            <a class="btn btn-dark" href="higher-or-lower.html">Play higher or lower</a>
          </div>
        </div>
      </div>

      <nav class="board" id="tools" aria-label="All ten tools" data-enter style="--enter-i:4">
        <div class="board-frame">
          <ul class="cells">
${board}
          </ul>
        </div>
      </nav>
    </section>

    <section class="section" id="sources" aria-labelledby="sources-title">
      <div class="wrap-wide">
        <div class="section-head">
          <span class="eyebrow"><span class="e-icon" aria-hidden="true">📚</span>Sources</span>
          <h2 id="sources-title">Where the numbers come from</h2>
        </div>
        ${faqCells(HUB_FAQ)}
      </div>
    </section>
  </main>

${footer(QUIZ_CTA)}

  <script src="js/ui.js" defer></script>
</body>
</html>
`;
}

/* ---------- Tool page ---------- */
/* Sponsored card. The tool's script places it inside its result (the craving swap: right after the recipe).
   Affiliate links carry rel="sponsored" and a visible disclosure. */
function promoBlock(p) {
  return `
    <template id="promo-tpl">
        <a class="promo" href="${esc(p.href)}" target="_blank" rel="sponsored nofollow noopener">
          <span class="promo-img"><img src="${p.img}" alt="${esc(p.alt)}" width="800" height="1000" decoding="async"></span>
          <span class="promo-copy">
            <span class="chip">Sponsored</span>
            <span class="promo-title">${esc(p.title)}</span>
            <span class="promo-text">${esc(p.text)}</span>
            <span class="btn promo-btn">${esc(p.cta)} ${ARROW}</span>
            <span class="promo-note">Affiliate link: we may earn a commission if you buy, at no extra cost to you. Supplements are not evaluated by the FDA; check with your doctor first.</span>
          </span>
        </a>
    </template>
`;
}

function toolPage(t) {
  const g = GROUPS[t.group];
  const i = TOOLS.indexOf(t);
  const related = TOOLS.filter((x) => x.group === t.group && x !== t);
  for (let k = 1; related.length < 3; k++) {
    const x = TOOLS[(i + k) % TOOLS.length];
    if (x !== t && !related.includes(x)) related.push(x);
  }
  return `${head({ title: `${t.title} | ${SITE}`, description: t.description })}
<body class="tool-page">
  <a class="skip" href="#${t.slug}">Skip to the ${esc(t.short.toLowerCase())}</a>

${nav(t.slug, t.group)}

  <main id="top">
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-top is-sub" id="hero-top">
        <div class="hero-sun" aria-hidden="true"></div>
        <div class="hero-copy">
          <a class="hero-pill" href="index.html#${g.id}" data-enter style="--enter-i:0">
            <span class="pill-icon" aria-hidden="true">${g.emoji}</span>
            <span><b>${g.name}</b> · all ten free tools</span>
            ${ARROW}
          </a>
          <h1 id="hero-title" data-enter style="--enter-i:1">${esc(t.h1)}</h1>
          <p data-enter style="--enter-i:2">${esc(t.lede)}</p>
        </div>
      </div>

      <div class="tool-lead" data-enter style="--enter-i:3">
        <article class="tool ${t.stage}" id="${t.slug}" aria-labelledby="tool-title">
          <div class="tool-copy">
            <span class="tool-num">${num(t)} · ${g.kind}</span>
            <h2 id="tool-title">${esc(t.h2)}</h2>
            <p>${esc(t.copy)}</p>
            <ul class="tool-points">
${t.points.map((p) => `              <li>${CHECK}<span>${esc(p)}</span></li>`).join('\n')}
            </ul>
            <p class="tool-source">${esc(t.source)}</p>
          </div>
          <div class="tool-stage">
            ${FX}
            <div class="frag" data-tool="${t.tool}">
              <div class="frag-bar"><code>${t.code}</code><span class="chip" data-status>${esc(t.status)}</span></div>
              <div class="frag-body" data-body><noscript><p class="muted">This tool needs JavaScript.</p></noscript></div>
            </div>
          </div>
        </article>
      </div>
    </section>
${t.promo ? promoBlock(t.promo) : ''}
    <section class="section" aria-labelledby="faq-title">
      <div class="wrap-wide">
        <div class="section-head">
          <span class="eyebrow"><span class="e-icon" aria-hidden="true">💡</span>Good to know</span>
          <h2 id="faq-title">How the ${esc(t.short.toLowerCase())} works</h2>
        </div>
        ${faqCells([...t.faq, HUB_FAQ[0], HUB_FAQ[5]])}
      </div>
    </section>

    <section class="section" aria-labelledby="more-title">
      <div class="wrap-wide">
        <div class="section-head">
          <span class="eyebrow"><span class="e-icon" aria-hidden="true">🧰</span>More tools</span>
          <h2 id="more-title">Try another free tool</h2>
        </div>
        <ul class="cells related">
${related.slice(0, 3).map((x) => '          ' + cell(x)).join('\n')}
        </ul>
        <p class="more-all"><a class="link" href="index.html#tools">See all ten tools ${ARROW}</a></p>
      </div>
    </section>
  </main>

${footer(t.slug === 'myth-or-fact' ? HL_CTA : QUIZ_CTA)}

  <script src="js/data.js" defer></script>
  <script src="js/calc.js" defer></script>
  <script src="js/ui.js" defer></script>
  <script src="${g.script}" defer></script>
</body>
</html>
`;
}

/* ---------- Write ---------- */
writeFileSync(join(ROOT, 'index.html'), hub());
for (const t of TOOLS) writeFileSync(join(ROOT, href(t)), toolPage(t));
console.log('Wrote index.html and ' + TOOLS.length + ' tool pages:\n' + TOOLS.map((t) => '  ' + href(t)).join('\n'));
