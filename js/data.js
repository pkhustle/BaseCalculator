/*
  BaseCalculator — health tools data.
  Nutrient values: USDA FoodData Central (SR Legacy / FNDDS), rounded. Per-serving values
  are for the serving written next to each item. Amino acids are mg per g of protein,
  computed from USDA amino-acid tables. Reference pattern: WHO/FAO/UNU 2007 (adults).
  Fiber targets: Institute of Medicine DRIs (14 g per 1,000 kcal). Sugar limits: American
  Heart Association. Prices are typical US supermarket prices and are estimates; every price
  is editable in the grocery tool.
*/
(function (root) {
  'use strict';

  /* ---------- Amino acid reference (mg per g protein), WHO/FAO/UNU 2007, adults ---------- */
  var AA_REF = { his: 15, ile: 30, leu: 59, lys: 45, saa: 22, aaa: 38, thr: 23, trp: 6, val: 39 };
  var AA_NAMES = {
    his: 'histidine', ile: 'isoleucine', leu: 'leucine', lys: 'lysine',
    saa: 'methionine', aaa: 'phenylalanine', thr: 'threonine', trp: 'tryptophan', val: 'valine'
  };

  /* ---------- 1. Plant protein foods ----------
     per100: kcal, p (protein g), c (carbs g), f (fat g), fib (fiber g) per 100 g as eaten.
     cap: a sensible most-in-a-day amount (g). measure: kitchen unit for display. */
  var proteinFoods = [
    { id: 'lentils', name: 'Lentils', emoji: '🍲', state: 'cooked', meal: 'main',
      per100: { kcal: 116, p: 9.0, c: 20.1, f: 0.4, fib: 7.9 }, cap: 400, measure: { unit: 'cup', g: 198 },
      aa: { his: 28, ile: 43, leu: 73, lys: 70, saa: 21.5, aaa: 76, thr: 36, trp: 9, val: 50 } },
    { id: 'chickpeas', name: 'Chickpeas', emoji: '🧆', state: 'cooked', meal: 'main',
      per100: { kcal: 164, p: 8.9, c: 27.4, f: 2.6, fib: 7.6 }, cap: 330, measure: { unit: 'cup', g: 164 },
      aa: { his: 28, ile: 43, leu: 71, lys: 67, saa: 26.5, aaa: 79, thr: 37, trp: 10, val: 42 } },
    { id: 'blackbeans', name: 'Black beans', emoji: '🫘', state: 'cooked', meal: 'main',
      per100: { kcal: 132, p: 8.9, c: 23.7, f: 0.5, fib: 8.7 }, cap: 345, measure: { unit: 'cup', g: 172 },
      aa: { his: 28, ile: 44, leu: 80, lys: 69, saa: 26, aaa: 82, thr: 42, trp: 12, val: 52 } },
    { id: 'tofu', name: 'Tofu', emoji: '🥢', state: 'extra-firm', meal: 'dinner',
      per100: { kcal: 110, p: 11.8, c: 2.4, f: 6.5, fib: 1.2 }, cap: 400, measure: { unit: 'cup', g: 252 },
      aa: { his: 25, ile: 46, leu: 76, lys: 63, saa: 26, aaa: 87, thr: 41, trp: 15, val: 47 } },
    { id: 'edamame', name: 'Edamame', emoji: '🫛', state: 'shelled, cooked', meal: 'dinner',
      per100: { kcal: 121, p: 11.9, c: 8.9, f: 5.2, fib: 5.2 }, cap: 310, measure: { unit: 'cup', g: 155 },
      aa: { his: 27, ile: 45, leu: 74, lys: 62, saa: 25, aaa: 84, thr: 40, trp: 13, val: 47 } },
    { id: 'oats', name: 'Oats', emoji: '🥣', state: 'rolled, dry', meal: 'breakfast',
      per100: { kcal: 379, p: 13.2, c: 67.7, f: 6.5, fib: 10.1 }, cap: 120, measure: { unit: 'cup', g: 81 },
      aa: { his: 24, ile: 41, leu: 76, lys: 41.5, saa: 42.6, aaa: 87, thr: 34, trp: 14, val: 55 } },
    { id: 'quinoa', name: 'Quinoa', emoji: '🌾', state: 'cooked', meal: 'main',
      per100: { kcal: 120, p: 4.4, c: 21.3, f: 1.9, fib: 2.8 }, cap: 370, measure: { unit: 'cup', g: 185 },
      aa: { his: 29, ile: 36, leu: 59, lys: 54, saa: 36, aaa: 61, thr: 30, trp: 12, val: 42 } },
    { id: 'brownrice', name: 'Brown rice', emoji: '🍚', state: 'cooked', meal: 'main',
      per100: { kcal: 123, p: 2.7, c: 25.6, f: 1.0, fib: 1.6 }, cap: 390, measure: { unit: 'cup', g: 195 },
      aa: { his: 26, ile: 42, leu: 83, lys: 38, saa: 34.5, aaa: 89, thr: 37, trp: 13, val: 59 } },
    { id: 'hemp', name: 'Hemp seeds', emoji: '🌿', state: 'hulled', meal: 'breakfast',
      per100: { kcal: 553, p: 31.6, c: 8.7, f: 48.8, fib: 4.0 }, cap: 50, measure: { unit: 'tbsp', g: 10 },
      aa: { his: 31, ile: 41, leu: 69, lys: 40, saa: 51, aaa: 86, thr: 40, trp: 12, val: 56 } },
    { id: 'pumpkin', name: 'Pumpkin seeds', emoji: '🎃', state: 'shelled', meal: 'snack',
      per100: { kcal: 559, p: 30.2, c: 10.7, f: 49.1, fib: 6.0 }, cap: 56, measure: { unit: 'tbsp', g: 8 },
      aa: { his: 26, ile: 42, leu: 80, lys: 41, saa: 31, aaa: 93, thr: 33, trp: 19, val: 52 } },
    { id: 'pb', name: 'Peanut butter', emoji: '🥜', state: 'natural', meal: 'snack',
      per100: { kcal: 588, p: 25.1, c: 19.6, f: 50.4, fib: 6.0 }, cap: 48, measure: { unit: 'tbsp', g: 16 },
      aa: { his: 25, ile: 35, leu: 64, lys: 36, saa: 24, aaa: 92, thr: 34, trp: 10, val: 42 } }
  ];

  /* ---------- 2. Fiber: what you ate yesterday (fiber g per serving) ---------- */
  var fiberFoods = [
    { id: 'whitebread', name: 'White bread', emoji: '🍞', serving: '1 slice', fib: 0.7 },
    { id: 'wwbread', name: 'Whole-grain bread', emoji: '🥖', serving: '1 slice', fib: 1.9 },
    { id: 'cereal', name: 'Sweet cereal', emoji: '🥣', serving: '1 cup', fib: 1.0 },
    { id: 'oatmeal', name: 'Oatmeal', emoji: '🌾', serving: '1 cup cooked', fib: 4.0 },
    { id: 'whiterice', name: 'White rice', emoji: '🍚', serving: '1 cup', fib: 0.6 },
    { id: 'pasta', name: 'Pasta', emoji: '🍝', serving: '1 cup', fib: 2.5 },
    { id: 'pizza', name: 'Pizza', emoji: '🍕', serving: '1 slice', fib: 2.5 },
    { id: 'burger', name: 'Burger', emoji: '🍔', serving: 'on a bun', fib: 1.3 },
    { id: 'fries', name: 'Fries', emoji: '🍟', serving: 'medium', fib: 4.0 },
    { id: 'chips', name: 'Chips', emoji: '🥨', serving: '1 oz bag', fib: 0.9 },
    { id: 'popcorn', name: 'Popcorn', emoji: '🍿', serving: '3 cups', fib: 3.5 },
    { id: 'apple', name: 'Apple', emoji: '🍎', serving: '1 medium', fib: 4.4 },
    { id: 'banana', name: 'Banana', emoji: '🍌', serving: '1 medium', fib: 3.1 },
    { id: 'orange', name: 'Orange', emoji: '🍊', serving: '1 medium', fib: 3.1 },
    { id: 'berries', name: 'Raspberries', emoji: '🍓', serving: '1 cup', fib: 8.0 },
    { id: 'juice', name: 'Orange juice', emoji: '🧃', serving: '1 cup', fib: 0.5 },
    { id: 'broccoli', name: 'Broccoli', emoji: '🥦', serving: '1 cup cooked', fib: 5.1 },
    { id: 'salad', name: 'Green salad', emoji: '🥗', serving: '2 cups', fib: 2.0 },
    { id: 'carrot', name: 'Carrot', emoji: '🥕', serving: '1 medium', fib: 1.7 },
    { id: 'potato', name: 'Baked potato', emoji: '🥔', serving: 'with skin', fib: 3.8 },
    { id: 'beans', name: 'Beans', emoji: '🫘', serving: '½ cup', fib: 7.5 },
    { id: 'avocado', name: 'Avocado', emoji: '🥑', serving: '½ fruit', fib: 4.6 },
    { id: 'nuts', name: 'Peanuts', emoji: '🥜', serving: '1 oz', fib: 2.4 },
    { id: 'chocolate', name: 'Dark chocolate', emoji: '🍫', serving: '1 oz, 70%+', fib: 3.1 },
    { id: 'yogurt', name: 'Yogurt', emoji: '🥛', serving: '1 cup', fib: 0 },
    { id: 'eggs', name: 'Eggs', emoji: '🥚', serving: '2 eggs', fib: 0 },
    { id: 'chicken', name: 'Chicken', emoji: '🍗', serving: '4 oz', fib: 0 },
    { id: 'cheese', name: 'Cheese', emoji: '🧀', serving: '1 oz', fib: 0 },
    { id: 'soda', name: 'Soda', emoji: '🥤', serving: '12 oz', fib: 0 },
    { id: 'icecream', name: 'Ice cream', emoji: '🍦', serving: '½ cup', fib: 0.5 }
  ];

  /* Fiber targets, g/day (IOM adequate intake). */
  var fiberTargets = { women: 25, men: 38, women51: 21, men51: 30 };

  /* Swaps: `from` is a food eaten yesterday; `gain` is extra fiber per swap.
     gentle: easy on the gut (mostly soluble fiber or small step). */
  var fiberSwaps = [
    { from: 'whitebread', title: 'White bread → whole-grain bread', detail: 'Same sandwich, a seed-and-bran loaf.', gain: 1.2, gentle: true, perServing: true },
    { from: 'whiterice', title: 'White rice → brown rice', detail: 'Or go half-and-half for the first week.', gain: 2.6, gentle: true, perServing: true },
    { from: 'cereal', title: 'Sweet cereal → oatmeal with raspberries', detail: '1 cup oatmeal topped with ½ cup raspberries.', gain: 7.0, gentle: true },
    { from: 'chips', title: 'Chips → air-popped popcorn', detail: '3 cups of popcorn, still salty and crunchy.', gain: 2.6, gentle: true, perServing: true },
    { from: 'juice', title: 'Orange juice → a whole orange', detail: 'The membranes are where the fiber is.', gain: 2.6, gentle: true, perServing: true },
    { from: 'pasta', title: 'Pasta → whole-wheat pasta', detail: 'Cook it 1 minute less; the texture holds.', gain: 3.8, gentle: true, perServing: true },
    { from: 'yogurt', title: 'Stir 1 tbsp chia into your yogurt', detail: 'Chia fiber is mostly soluble, the gentle kind.', gain: 4.1, gentle: true },
    { from: 'salad', title: 'Add ½ cup chickpeas to the salad', detail: 'Rinse canned chickpeas well; it helps with gas.', gain: 6.2, gentle: false },
    { from: 'icecream', title: 'Ice cream → frozen banana "nice cream"', detail: 'Blend 1 frozen banana until creamy.', gain: 2.6, gentle: true },
    { from: 'soda', title: 'Soda → sparkling water and a pear', detail: 'A medium pear with skin has about 5.5 g.', gain: 5.5, gentle: true },
    { from: 'burger', title: 'Burger bun → whole-grain bun', detail: 'Add a lettuce-and-tomato stack on top.', gain: 2.5, gentle: true },
    { from: 'eggs', title: 'Fold a handful of spinach and ½ cup beans into the eggs', detail: 'Breakfast tacos, basically.', gain: 8.0, gentle: false }
  ];
  /* Adds that work whatever you ate. */
  var fiberAdds = [
    { title: 'Add 1 tbsp chia seeds to breakfast', detail: 'Soluble fiber that thickens anything it touches.', gain: 4.1, gentle: true },
    { title: 'Snack on a pear or an apple, skin on', detail: 'Around 4.4 to 5.5 g each.', gain: 4.4, gentle: true },
    { title: 'Add 1 cup raspberries to a snack', detail: 'The highest-fiber common fruit, about 8 g.', gain: 8.0, gentle: true },
    { title: 'Stir ½ cup lentils into soup or rice', detail: 'Start with ¼ cup if beans are new to you.', gain: 7.8, gentle: false },
    { title: 'Add a cup of cooked broccoli to dinner', detail: 'Roasted, steamed or stir-fried.', gain: 5.1, gentle: true }
  ];

  /* ---------- 3. Hidden sugar staples ----------
     sugar: grams of added or processing-made sugar per serving on a typical US label.
     nova: NOVA processing group (4 = ultra-processed). perWeek: default servings a week. */
  var sugarStaples = [
    { id: 'granola', name: 'Granola', emoji: '🥣', serving: '½ cup', sugar: 9, nova: 4, perWeek: 5,
      alt: { name: 'Oats toasted with cinnamon and walnuts', sugar: 0 } },
    { id: 'yogurt', name: 'Flavored yogurt', emoji: '🍓', serving: '6 oz cup', sugar: 13, nova: 4, perWeek: 5,
      alt: { name: 'Plain Greek yogurt with ½ cup berries', sugar: 0 } },
    { id: 'oatmilk', name: 'Oat milk, original', emoji: '🥛', serving: '1 cup', sugar: 7, nova: 4, perWeek: 7,
      note: 'Maltose made from the oats during processing, so many labels list 0 g added.',
      alt: { name: 'Unsweetened soy milk', sugar: 1 } },
    { id: 'bar', name: 'Protein bar', emoji: '🍫', serving: '1 bar', sugar: 12, nova: 4, perWeek: 3,
      alt: { name: 'An apple and 1 oz almonds', sugar: 0 } },
    { id: 'instantoats', name: 'Flavored instant oatmeal', emoji: '🍯', serving: '1 packet', sugar: 11, nova: 4, perWeek: 4,
      alt: { name: 'Plain oats with mashed banana and cinnamon', sugar: 0 } },
    { id: 'cereal', name: 'Raisin bran cereal', emoji: '🌾', serving: '1 cup', sugar: 9, nova: 4, perWeek: 4,
      alt: { name: 'Shredded wheat with a few raisins', sugar: 0 } },
    { id: 'sauce', name: 'Jarred pasta sauce', emoji: '🍅', serving: '½ cup', sugar: 6, nova: 3, perWeek: 2,
      alt: { name: 'Crushed tomatoes, garlic and olive oil', sugar: 0 } },
    { id: 'ketchup', name: 'Ketchup', emoji: '🍟', serving: '2 tbsp', sugar: 8, nova: 4, perWeek: 4,
      alt: { name: 'Fresh salsa', sugar: 0 } },
    { id: 'dressing', name: 'Bottled vinaigrette', emoji: '🥗', serving: '2 tbsp', sugar: 5, nova: 4, perWeek: 4,
      alt: { name: 'Olive oil, vinegar and a little mustard', sugar: 0 } },
    { id: 'creamer', name: 'Flavored creamer', emoji: '☕', serving: '2 tbsp', sugar: 10, nova: 4, perWeek: 7,
      alt: { name: 'Whole milk with a pinch of cinnamon', sugar: 0 } },
    { id: 'cranberries', name: 'Dried cranberries', emoji: '🍒', serving: '¼ cup', sugar: 19, nova: 3, perWeek: 2,
      alt: { name: 'Fresh grapes or frozen cherries', sugar: 0 } },
    { id: 'kombucha', name: 'Kombucha', emoji: '🍹', serving: '16 oz bottle', sugar: 12, nova: 3, perWeek: 2,
      alt: { name: 'Sparkling water with lime', sugar: 0 } }
  ];
  /* AHA daily added-sugar limits, g. 1 tsp sugar = 4 g. */
  var sugarLimits = { women: 25, men: 36 };

  /* ---------- 4. Grocery: protein foods per purchase unit ----------
     price: USD estimate. protein, fib: grams per whole unit. diet: lowest diet it fits.
     max: most units worth buying per person per week. also: nutrients it is a good source of. */
  var groceryItems = [
    { id: 'lentils', name: 'Dried lentils', emoji: '🍲', unit: '1 lb bag', price: 1.79, protein: 111, fib: 48, diet: 'vegan', max: 1, also: ['fiber', 'folate', 'iron'] },
    { id: 'blackbeans', name: 'Dried black beans', emoji: '🫘', unit: '1 lb bag', price: 1.69, protein: 98, fib: 70, diet: 'vegan', max: 1, also: ['fiber', 'folate', 'magnesium'] },
    { id: 'chickpeas', name: 'Canned chickpeas', emoji: '🧆', unit: '15 oz can', price: 1.19, protein: 18, fib: 16, diet: 'vegan', max: 2, also: ['fiber', 'folate'] },
    { id: 'oats', name: 'Rolled oats', emoji: '🥣', unit: '42 oz canister', price: 4.79, protein: 150, fib: 120, diet: 'vegan', max: 1, also: ['fiber', 'iron', 'magnesium'] },
    { id: 'pb', name: 'Peanut butter', emoji: '🥜', unit: '16 oz jar', price: 2.79, protein: 98, fib: 27, diet: 'vegan', max: 1, also: ['vitamin E', 'niacin'] },
    { id: 'tofu', name: 'Extra-firm tofu', emoji: '🥢', unit: '14 oz block', price: 2.29, protein: 47, fib: 5, diet: 'vegan', max: 2, also: ['calcium', 'iron'] },
    { id: 'soymilk', name: 'Soy milk, unsweetened', emoji: '🥛', unit: 'half gallon', price: 3.49, protein: 56, fib: 8, diet: 'vegan', max: 1, also: ['calcium', 'vitamin D', 'B12'] },
    { id: 'edamame', name: 'Frozen edamame', emoji: '🫛', unit: '12 oz bag', price: 2.49, protein: 40, fib: 18, diet: 'vegan', max: 1, also: ['fiber', 'folate'] },
    { id: 'peas', name: 'Frozen peas', emoji: '🟢', unit: '16 oz bag', price: 1.69, protein: 24, fib: 25, diet: 'vegan', max: 1, also: ['fiber', 'vitamin C'] },
    { id: 'tempeh', name: 'Tempeh', emoji: '🟫', unit: '8 oz pack', price: 2.99, protein: 40, fib: 4, diet: 'vegan', max: 1, also: ['iron', 'magnesium'] },
    { id: 'brownrice', name: 'Brown rice', emoji: '🍚', unit: '2 lb bag', price: 2.99, protein: 68, fib: 32, diet: 'vegan', max: 1, also: ['magnesium'] },
    { id: 'wwbread', name: 'Whole-wheat bread', emoji: '🍞', unit: '20 oz loaf', price: 3.29, protein: 72, fib: 54, diet: 'vegan', max: 1, also: ['fiber'] },
    { id: 'eggs', name: 'Eggs', emoji: '🥚', unit: 'dozen', price: 3.49, protein: 76, fib: 0, diet: 'vegetarian', max: 1, also: ['B12', 'choline'] },
    { id: 'milk', name: 'Milk', emoji: '🥛', unit: 'gallon', price: 3.99, protein: 128, fib: 0, diet: 'vegetarian', max: 1, also: ['calcium', 'B12'] },
    { id: 'yogurt', name: 'Plain Greek yogurt', emoji: '🍶', unit: '32 oz tub', price: 5.49, protein: 88, fib: 0, diet: 'vegetarian', max: 1, also: ['calcium', 'B12'] },
    { id: 'cottage', name: 'Cottage cheese', emoji: '🧀', unit: '16 oz tub', price: 3.29, protein: 52, fib: 0, diet: 'vegetarian', max: 1, also: ['calcium'] },
    { id: 'tuna', name: 'Canned tuna', emoji: '🐟', unit: '5 oz can', price: 1.29, protein: 25, fib: 0, diet: 'pescatarian', max: 3, also: ['B12', 'selenium'] },
    { id: 'sardines', name: 'Canned sardines', emoji: '🐠', unit: '3.75 oz can', price: 1.99, protein: 22, fib: 0, diet: 'pescatarian', max: 2, also: ['calcium', 'omega-3', 'B12'] },
    { id: 'chickenthigh', name: 'Chicken thighs, boneless', emoji: '🍗', unit: '1 lb', price: 3.49, protein: 86, fib: 0, diet: 'omnivore', max: 1, also: ['B6', 'zinc'] },
    { id: 'chickenbreast', name: 'Chicken breast', emoji: '🐔', unit: '1 lb', price: 4.29, protein: 102, fib: 0, diet: 'omnivore', max: 1, also: ['niacin', 'B6'] },
    { id: 'turkey', name: 'Ground turkey, 93% lean', emoji: '🦃', unit: '1 lb', price: 4.99, protein: 89, fib: 0, diet: 'omnivore', max: 1, also: ['B12', 'zinc'] }
  ];
  /* Produce and basics bought with the rest of the budget, in buying order. */
  var groceryProduce = [
    { id: 'spinach', name: 'Frozen spinach', emoji: '🥬', unit: '12 oz bag', price: 1.99, also: ['vitamin K', 'folate'] },
    { id: 'broccoli', name: 'Frozen broccoli', emoji: '🥦', unit: '12 oz bag', price: 1.89, also: ['vitamin C', 'vitamin K'] },
    { id: 'bananas', name: 'Bananas', emoji: '🍌', unit: '6 bananas', price: 1.59, also: ['potassium'] },
    { id: 'carrots', name: 'Carrots', emoji: '🥕', unit: '2 lb bag', price: 1.79, also: ['vitamin A'] },
    { id: 'cabbage', name: 'Green cabbage', emoji: '🥬', unit: '1 head', price: 1.99, also: ['vitamin C', 'vitamin K'] },
    { id: 'tomatoes', name: 'Canned tomatoes', emoji: '🍅', unit: '28 oz can', price: 1.69, also: ['lycopene', 'vitamin C'] },
    { id: 'onions', name: 'Onions', emoji: '🧅', unit: '3 lb bag', price: 2.99, also: ['flavor base'] },
    { id: 'sweetpotato', name: 'Sweet potatoes', emoji: '🍠', unit: '2 lb', price: 2.58, also: ['vitamin A', 'fiber'] },
    { id: 'apples', name: 'Apples', emoji: '🍎', unit: '3 lb bag', price: 4.49, also: ['fiber'] },
    { id: 'berries', name: 'Frozen berries', emoji: '🫐', unit: '16 oz bag', price: 3.49, also: ['vitamin C', 'fiber'] },
    { id: 'garlic', name: 'Garlic', emoji: '🧄', unit: '3 heads', price: 1.49, also: ['flavor base'] },
    { id: 'lemons', name: 'Lemons', emoji: '🍋', unit: '2 lemons', price: 1.38, also: ['vitamin C'] }
  ];
  var DIET_ORDER = ['vegan', 'vegetarian', 'pescatarian', 'omnivore'];

  /* ---------- 5. Fridge-to-plate ingredients ----------
     One portion each; kcal, p, c, f, fib per portion. cat drives the recipe template.
     cook: minutes on the stove/microwave. ai: commonly listed in anti-inflammatory eating patterns. */
  var fridgeItems = [
    { id: 'eggs', name: 'Eggs', emoji: '🥚', cat: 'protein', portion: '2 large eggs', kcal: 143, p: 12.6, c: 0.7, f: 9.5, fib: 0, cook: 3 },
    { id: 'chicken', name: 'Chicken breast', emoji: '🍗', cat: 'protein', portion: '4 oz, sliced thin', kcal: 136, p: 25.5, c: 0, f: 3, fib: 0, cook: 8 },
    { id: 'salmon', name: 'Salmon', emoji: '🐟', cat: 'protein', portion: '4 oz fillet', kcal: 235, p: 22.5, c: 0, f: 15, fib: 0, cook: 8, ai: true },
    { id: 'shrimp', name: 'Shrimp', emoji: '🦐', cat: 'protein', portion: '4 oz, peeled', kcal: 96, p: 20.1, c: 0.2, f: 0.6, fib: 0, cook: 4 },
    { id: 'tuna', name: 'Canned tuna', emoji: '🥫', cat: 'protein', portion: '1 can, drained', kcal: 120, p: 26, c: 0, f: 1, fib: 0, cook: 0 },
    { id: 'tofu', name: 'Tofu', emoji: '🥢', cat: 'protein', portion: '½ block, cubed', kcal: 220, p: 23.6, c: 4.8, f: 13, fib: 2.4, cook: 7 },
    { id: 'chickpeas', name: 'Chickpeas', emoji: '🧆', cat: 'legume', portion: '½ can, rinsed', kcal: 167, p: 8.5, c: 27, f: 3.3, fib: 9.1, cook: 3, ai: true },
    { id: 'blackbeans', name: 'Black beans', emoji: '🫘', cat: 'legume', portion: '½ can, rinsed', kcal: 109, p: 7.2, c: 20, f: 0.4, fib: 8.3, cook: 3, ai: true },
    { id: 'lentils', name: 'Cooked lentils', emoji: '🍲', cat: 'legume', portion: '1 cup', kcal: 230, p: 17.9, c: 39.9, f: 0.8, fib: 15.6, cook: 3, ai: true },
    { id: 'edamame', name: 'Edamame', emoji: '🫛', cat: 'legume', portion: '1 cup shelled', kcal: 188, p: 18.5, c: 13.8, f: 8.1, fib: 8, cook: 4 },
    { id: 'yogurt', name: 'Greek yogurt', emoji: '🍶', cat: 'dairy', portion: '¾ cup plain', kcal: 100, p: 17.3, c: 6.1, f: 0.7, fib: 0, cook: 0 },
    { id: 'cottage', name: 'Cottage cheese', emoji: '🥛', cat: 'dairy', portion: '½ cup', kcal: 92, p: 12, c: 4, f: 2.5, fib: 0, cook: 0 },
    { id: 'feta', name: 'Feta', emoji: '🧀', cat: 'cheese', portion: '1 oz, crumbled', kcal: 75, p: 4, c: 1.1, f: 6, fib: 0, cook: 0 },
    { id: 'cheddar', name: 'Cheddar', emoji: '🧀', cat: 'cheese', portion: '1 oz, grated', kcal: 114, p: 7, c: 0.4, f: 9.4, fib: 0, cook: 0 },
    { id: 'spinach', name: 'Spinach', emoji: '🥬', cat: 'green', portion: '2 big handfuls', kcal: 14, p: 1.7, c: 2.2, f: 0.2, fib: 1.3, cook: 1, ai: true },
    { id: 'kale', name: 'Kale', emoji: '🥬', cat: 'green', portion: '2 cups, chopped', kcal: 15, p: 1.2, c: 1.8, f: 0.6, fib: 1.7, cook: 2, ai: true },
    { id: 'broccoli', name: 'Broccoli', emoji: '🥦', cat: 'veg', portion: '1½ cups florets', kcal: 46, p: 3.8, c: 9, f: 0.5, fib: 3.5, cook: 5, ai: true },
    { id: 'pepper', name: 'Bell pepper', emoji: '🫑', cat: 'veg', portion: '1 pepper, sliced', kcal: 37, p: 1.2, c: 7.2, f: 0.4, fib: 2.5, cook: 4, ai: true },
    { id: 'zucchini', name: 'Zucchini', emoji: '🥒', cat: 'veg', portion: '1 medium, sliced', kcal: 33, p: 2.4, c: 6.1, f: 0.6, fib: 2, cook: 4 },
    { id: 'mushrooms', name: 'Mushrooms', emoji: '🍄', cat: 'veg', portion: '1 cup, sliced', kcal: 15, p: 2.2, c: 2.3, f: 0.2, fib: 0.7, cook: 5 },
    { id: 'tomatoes', name: 'Tomatoes', emoji: '🍅', cat: 'veg', portion: '1 cup cherry', kcal: 27, p: 1.3, c: 5.8, f: 0.3, fib: 1.8, cook: 2, ai: true },
    { id: 'onion', name: 'Onion', emoji: '🧅', cat: 'veg', portion: '½ onion, sliced', kcal: 22, p: 0.6, c: 5.1, f: 0.1, fib: 0.9, cook: 4, ai: true },
    { id: 'carrots', name: 'Carrots', emoji: '🥕', cat: 'veg', portion: '1 large, grated', kcal: 30, p: 0.7, c: 6.9, f: 0.2, fib: 2, cook: 0 },
    { id: 'cabbage', name: 'Cabbage', emoji: '🥬', cat: 'veg', portion: '2 cups, shredded', kcal: 35, p: 1.8, c: 8.1, f: 0.1, fib: 3.5, cook: 4, ai: true },
    { id: 'peas', name: 'Frozen peas', emoji: '🟢', cat: 'veg', portion: '¾ cup', kcal: 94, p: 6.2, c: 17, f: 0.5, fib: 5.9, cook: 3 },
    { id: 'sweetpotato', name: 'Sweet potato', emoji: '🍠', cat: 'starch', portion: '1 medium', kcal: 112, p: 2, c: 26, f: 0.1, fib: 3.9, cook: 7, ai: true },
    { id: 'avocado', name: 'Avocado', emoji: '🥑', cat: 'fat', portion: '½ avocado', kcal: 114, p: 1.3, c: 6, f: 10.5, fib: 4.6, cook: 0, ai: true },
    { id: 'rice', name: 'Cooked rice', emoji: '🍚', cat: 'grain', portion: '1 cup', kcal: 205, p: 4.3, c: 44.5, f: 0.4, fib: 0.6, cook: 2 },
    { id: 'quinoa', name: 'Cooked quinoa', emoji: '🌾', cat: 'grain', portion: '1 cup', kcal: 222, p: 8.1, c: 39.4, f: 3.6, fib: 5.2, cook: 2 },
    { id: 'pasta', name: 'Pasta', emoji: '🍝', cat: 'pasta', portion: '2 oz dry', kcal: 200, p: 7, c: 42, f: 1, fib: 2.5, cook: 10 },
    { id: 'tortillas', name: 'Tortillas', emoji: '🌮', cat: 'tortilla', portion: '2 corn tortillas', kcal: 114, p: 3, c: 23.3, f: 1.5, fib: 3.2, cook: 2 },
    { id: 'bread', name: 'Whole-grain bread', emoji: '🍞', cat: 'bread', portion: '2 slices', kcal: 161, p: 7.9, c: 27.3, f: 2.2, fib: 3.8, cook: 2 },
    { id: 'oats', name: 'Oats', emoji: '🥣', cat: 'oats', portion: '½ cup dry', kcal: 152, p: 5.3, c: 27, f: 2.6, fib: 4, cook: 3 },
    { id: 'berries', name: 'Berries', emoji: '🫐', cat: 'fruit', portion: '1 cup, frozen is fine', kcal: 70, p: 1, c: 17, f: 0.4, fib: 5, cook: 0, ai: true },
    { id: 'banana', name: 'Banana', emoji: '🍌', cat: 'fruit', portion: '1 medium', kcal: 105, p: 1.3, c: 27, f: 0.4, fib: 3.1, cook: 0 },
    { id: 'apple', name: 'Apple', emoji: '🍎', cat: 'fruit', portion: '1 medium', kcal: 95, p: 0.5, c: 25, f: 0.3, fib: 4.4, cook: 0 },
    { id: 'pb', name: 'Peanut butter', emoji: '🥜', cat: 'sauce', portion: '2 tbsp', kcal: 188, p: 8, c: 6.3, f: 16.1, fib: 1.9, cook: 0 },
    { id: 'hummus', name: 'Hummus', emoji: '🫙', cat: 'sauce', portion: '¼ cup', kcal: 102, p: 4.9, c: 8.9, f: 5.9, fib: 3.7, cook: 0 },
    { id: 'salsa', name: 'Salsa', emoji: '🌶️', cat: 'sauce', portion: '¼ cup', kcal: 23, p: 1, c: 4.3, f: 0.1, fib: 1.2, cook: 0 },
    { id: 'kimchi', name: 'Kimchi', emoji: '🥢', cat: 'sauce', portion: '½ cup', kcal: 11, p: 0.8, c: 1.8, f: 0.4, fib: 1.2, cook: 0 },
    { id: 'walnuts', name: 'Walnuts', emoji: '🌰', cat: 'sauce', portion: '1 oz', kcal: 185, p: 4.3, c: 3.9, f: 18.5, fib: 1.9, cook: 0, ai: true }
  ];
  var pantryOil = { name: 'Olive oil', portion: '2 tsp', kcal: 80, p: 0, c: 0, f: 9, fib: 0 };
  var goalBoosts = {
    fiber: { name: '1 tbsp chia seeds', gain: '+4.1 g fiber', note: 'Stir them in at the end or sprinkle on top.' },
    protein: { name: '½ cup plain Greek yogurt', gain: '+11.5 g protein', note: 'Stir in lemon and salt and spoon it over as a cool sauce.' },
    inflammation: { name: '1 oz chopped walnuts', gain: 'plant omega-3 fat', note: 'Scatter them on top for crunch.' }
  };

  /* ---------- 6. Craving swaps ---------- */
  var cravings = [
    { id: 'salty', name: 'Salty & crunchy', emoji: '🥨', fixes: [
      { title: 'Crispy roasted chickpeas', items: ['1 can chickpeas, rinsed and patted dry', '1 tbsp olive oil', 'Sea salt'], method: 'Toss and air-fry at 400°F for 12 to 15 minutes, shaking twice.', why: 'Same shatter as a chip, with 6 g of fiber per half cup.', kcal: 190, mins: 15 },
      { title: 'Nutritional-yeast popcorn', items: ['3 cups air-popped popcorn', '2 tsp olive oil', '1 tbsp nutritional yeast'], method: 'Drizzle the oil over warm popcorn, then shake with the yeast and a pinch of salt.', why: 'Salty, savory and loud, with 3.5 g of fiber per bowl.', kcal: 175, mins: 3 },
      { title: 'Cucumber chips with hummus', items: ['1 cucumber, thick-sliced', '¼ cup hummus', 'Everything-bagel seasoning'], method: 'Dip the cold cucumber rounds, then sprinkle the seasoning on top.', why: 'Cold crunch plus a salty, garlicky dip.', kcal: 130, mins: 3 }
    ] },
    { id: 'creamy', name: 'Creamy & sweet', emoji: '🍦', fixes: [
      { title: 'One-ingredient banana soft serve', items: ['2 frozen bananas', '1 tbsp peanut butter', 'A pinch of cinnamon'], method: 'Blend the frozen banana until it turns from crumbly to silky, then swirl in the peanut butter.', why: 'Frozen banana whips into the texture of soft serve.', kcal: 300, mins: 4 },
      { title: 'Honey-berry Greek yogurt', items: ['¾ cup plain Greek yogurt', '½ cup frozen berries, thawed', '1 tsp honey'], method: 'Swirl the berries and their juice through the yogurt and drizzle the honey.', why: 'Thick, cold and sweet, with 17 g of protein.', kcal: 160, mins: 2 },
      { title: 'Five-minute mango whip', items: ['1 cup frozen mango', '¼ cup plain yogurt', 'A squeeze of lime'], method: 'Blend until thick enough to hold a spoon.', why: 'Mango blends creamy, like a sorbet with body.', kcal: 140, mins: 5 }
    ] },
    { id: 'chocolate', name: 'Late-night chocolate', emoji: '🍫', fixes: [
      { title: 'Stuffed dates with dark chocolate', items: ['2 Medjool dates', '2 tsp peanut butter', '2 squares 85% dark chocolate'], method: 'Split the dates, fill with peanut butter, press in a shard of chocolate.', why: 'Caramel chew, salty fat and bitter chocolate in two bites.', kcal: 230, mins: 2 },
      { title: 'Chocolate banana mousse', items: ['1 ripe banana', '½ cup plain Greek yogurt', '1 tbsp cocoa powder'], method: 'Mash or blend smooth and chill 5 minutes if you can wait.', why: 'Rich cocoa flavor with protein instead of cream.', kcal: 190, mins: 3 },
      { title: 'Dark chocolate raspberries', items: ['1 cup frozen raspberries', '1 oz 70%+ dark chocolate', 'Flaky salt'], method: 'Melt the chocolate 30 seconds in the microwave and drizzle over the frozen berries.', why: 'The chocolate snaps hard on the cold berries, like a magic shell.', kcal: 230, mins: 3 }
    ] },
    { id: 'cheesy', name: 'Cheesy & savory', emoji: '🧀', fixes: [
      { title: 'Tomato cottage-cheese toast', items: ['1 slice whole-grain bread, toasted', '½ cup cottage cheese', 'Cherry tomatoes'], method: 'Spread, top with halved tomatoes, black pepper and a pinch of salt.', why: 'Creamy, salty and tangy like a cheese plate, with 15 g of protein.', kcal: 210, mins: 4 },
      { title: 'Crispy parmesan broccoli', items: ['2 cups broccoli florets', '1 tbsp olive oil', '2 tbsp grated parmesan'], method: 'Toss and air-fry at 400°F for 8 minutes until the cheese crisps.', why: 'The parmesan goes lacy and salty on the edges.', kcal: 210, mins: 10 },
      { title: 'Warm black-bean dip', items: ['½ can black beans', '¼ cup salsa', '1 oz cheddar'], method: 'Mash together and microwave 60 seconds. Scoop with pepper strips.', why: 'Molten and cheesy, with 9 g of fiber.', kcal: 240, mins: 3 }
    ] },
    { id: 'sour', name: 'Sour & chewy', emoji: '🍬', fixes: [
      { title: 'Frozen lime grapes', items: ['1 cup grapes', 'Zest and juice of 1 lime', 'A pinch of chili-lime seasoning'], method: 'Toss, then freeze for at least 2 hours. Keep a batch ready.', why: 'Sour candy bite with a slow, icy chew.', kcal: 110, mins: 3 },
      { title: 'Tart cherries and almonds', items: ['¼ cup unsweetened dried tart cherries', '1 oz almonds', 'A squeeze of lemon'], method: 'Mix in a small bowl.', why: 'Chewy and puckery, with crunch.', kcal: 270, mins: 1 },
      { title: 'Green apple with lime salt', items: ['1 green apple, thin-sliced', '½ lime', 'Flaky salt'], method: 'Squeeze the lime over the slices and salt lightly.', why: 'Sharp, juicy and sour, with 4 g of fiber.', kcal: 95, mins: 2 }
    ] },
    { id: 'icy', name: 'Icy & cold', emoji: '🧊', fixes: [
      { title: 'Watermelon mint slush', items: ['2 cups frozen watermelon cubes', '5 mint leaves', 'Juice of ½ lime'], method: 'Blend with a splash of water until slushy.', why: 'Granita texture with no added sugar.', kcal: 95, mins: 4 },
      { title: 'Frozen yogurt bark', items: ['1 cup plain Greek yogurt', '½ cup berries', '1 tbsp honey'], method: 'Spread thin on a lined tray, scatter berries, freeze 2 hours, snap.', why: 'Cold and crackly like an ice-cream bar.', kcal: 230, mins: 5 },
      { title: 'Frozen banana pops', items: ['1 banana, halved', '1 tbsp peanut butter', '1 tbsp chopped peanuts'], method: 'Spread the peanut butter, roll in peanuts, freeze 1 hour.', why: 'Frozen-custard texture on a stick.', kcal: 250, mins: 5 }
    ] },
    { id: 'spicy', name: 'Spicy & bold', emoji: '🌶️', fixes: [
      { title: 'Chili-lime mango', items: ['1 cup mango cubes', 'Chili powder', 'Juice of ½ lime'], method: 'Dust the mango with chili and squeeze the lime over.', why: 'Sweet heat like a street-cart fruit cup.', kcal: 105, mins: 2 },
      { title: 'Spicy smashed edamame', items: ['1 cup shelled edamame', '1 tsp chili flakes', '1 tsp sesame oil'], method: 'Microwave 2 minutes, smash lightly, toss with the oil, chili and salt.', why: 'Heat and salt with 18 g of protein.', kcal: 230, mins: 4 },
      { title: 'Kimchi avocado toast', items: ['1 slice whole-grain toast', '½ avocado', '¼ cup kimchi'], method: 'Mash the avocado on the toast and pile on the kimchi.', why: 'Sour heat cut by creamy avocado.', kcal: 230, mins: 4 }
    ] },
    { id: 'bready', name: 'Bready comfort', emoji: '🍞', fixes: [
      { title: 'Sweet-potato toast', items: ['1 sweet potato, sliced ¼ inch thick', '¼ avocado', 'Chili flakes'], method: 'Toast the slices on high 2 to 3 rounds until tender, then top.', why: 'Warm, soft, toasty edges, with 4 g of fiber.', kcal: 160, mins: 10 },
      { title: 'Banana oat mug cake', items: ['½ banana', '¼ cup oats', '1 egg'], method: 'Mash, mix, microwave in a mug for 90 seconds.', why: 'Warm, spongy cake with 9 g of protein.', kcal: 210, mins: 3 },
      { title: 'Hummus pita triangles', items: ['1 whole-wheat pita', '¼ cup hummus', 'Paprika'], method: 'Toast the pita, cut into triangles, dip.', why: 'Warm bread and a rich dip, with 8 g of fiber.', kcal: 270, mins: 4 }
    ] }
  ];

  /* ---------- 7. Label decoder rules ----------
     sev: points taken off the 100-point grade. */
  var labelRules = {
    oils: [
      { re: /partially hydrogenated[\w\s]*oil/, name: 'Partially hydrogenated oil', sev: 35, note: 'A source of artificial trans fat, which raises LDL cholesterol. Best avoided entirely.' },
      { re: /\bhydrogenated[\w\s]*oil/, name: 'Hydrogenated oil', sev: 12, note: 'Hardened oil used for shelf life; a marker of heavy processing.' },
      { re: /interesterified/, name: 'Interesterified oil', sev: 10, note: 'Chemically rearranged fat used to replace trans fats; long-term effects are less studied.' },
      { re: /\b(soybean|soy bean) oil/, name: 'Soybean oil', sev: 5, note: 'Refined seed oil high in omega-6. Fine in small amounts; here it signals a processed product.' },
      { re: /\b(canola|rapeseed) oil/, name: 'Canola oil', sev: 4, note: 'Refined seed oil. The evidence that it drives inflammation is weak, but it marks processing.' },
      { re: /\bcorn oil/, name: 'Corn oil', sev: 5, note: 'Refined seed oil high in omega-6.' },
      { re: /\bcottonseed oil/, name: 'Cottonseed oil', sev: 6, note: 'Refined seed oil, mostly used in packaged and fried foods.' },
      { re: /\b(sunflower|safflower) oil/, name: 'Sunflower or safflower oil', sev: 4, note: 'Refined seed oil. High-oleic versions are closer to olive oil.' },
      { re: /\b(rice bran|grapeseed) oil/, name: 'Rice bran or grapeseed oil', sev: 4, note: 'Refined seed oil.' },
      { re: /\bvegetable oil/, name: 'Vegetable oil', sev: 5, note: 'An unnamed blend of refined oils.' },
      { re: /\bpalm (kernel )?oil/, name: 'Palm oil', sev: 5, note: 'High in saturated fat; common in bars, spreads and snacks.' }
    ],
    sugars: [
      { re: /high[- ]fructose corn syrup|\bhfcs\b/, name: 'High-fructose corn syrup' },
      { re: /\bcorn syrup( solids)?/, name: 'Corn syrup' },
      { re: /brown rice syrup|rice syrup/, name: 'Rice syrup' },
      { re: /tapioca syrup/, name: 'Tapioca syrup' },
      { re: /glucose[- ]fructose|glucose syrup|\bglucose\b/, name: 'Glucose' },
      { re: /\bdextrose\b/, name: 'Dextrose' },
      { re: /\bfructose\b/, name: 'Fructose' },
      { re: /\bsucrose\b/, name: 'Sucrose' },
      { re: /\bmaltose\b/, name: 'Maltose' },
      { re: /malt syrup|barley malt|malt extract|malted barley/, name: 'Malt syrup' },
      { re: /invert sugar|invert syrup/, name: 'Invert sugar' },
      { re: /cane juice|evaporated cane/, name: 'Cane juice' },
      { re: /brown sugar/, name: 'Brown sugar' },
      { re: /coconut sugar|palm sugar|date sugar|beet sugar|cane sugar|raw sugar|turbinado|demerara|muscovado|panela|jaggery/, name: 'Specialty sugar' },
      { re: /\bagave\b/, name: 'Agave' },
      { re: /\bhoney\b/, name: 'Honey' },
      { re: /maple syrup/, name: 'Maple syrup' },
      { re: /\bmolasses\b|treacle/, name: 'Molasses' },
      { re: /date syrup|date paste/, name: 'Date syrup' },
      { re: /fruit juice concentrate|juice concentrate/, name: 'Juice concentrate' },
      { re: /\bcaramel\b(?! colou?r)/, name: 'Caramel' },
      { re: /\bsugar\b/, name: 'Sugar' }
    ],
    additives: [
      { re: /\b(red|yellow|blue|green) ?(no\.? ?)?\d+\b( lake)?|fd&c|allura red|tartrazine|sunset yellow|brilliant blue/, name: 'Artificial color', sev: 10, note: 'Synthetic dyes. Several are being phased out of US foods.' },
      { re: /titanium dioxide/, name: 'Titanium dioxide', sev: 10, note: 'A whitening agent banned as a food additive in the EU since 2022.' },
      { re: /potassium bromate/, name: 'Potassium bromate', sev: 12, note: 'A flour improver banned in the EU, the UK and Canada.' },
      { re: /\bbha\b|butylated hydroxyanisole/, name: 'BHA', sev: 10, note: 'A synthetic preservative listed as a possible human carcinogen.' },
      { re: /\bbht\b|butylated hydroxytoluene/, name: 'BHT', sev: 7, note: 'A synthetic preservative that keeps fats from going rancid.' },
      { re: /\btbhq\b|tert-?butylhydroquinone/, name: 'TBHQ', sev: 7, note: 'A synthetic preservative common in fried snacks.' },
      { re: /sodium nitrite|sodium nitrate|potassium nitrite/, name: 'Nitrites', sev: 8, note: 'Cure for processed meat; linked to colorectal cancer risk at high intakes.' },
      { re: /propyl gallate/, name: 'Propyl gallate', sev: 8, note: 'A synthetic antioxidant preservative.' },
      { re: /caramel colou?r/, name: 'Caramel color', sev: 5, note: 'Brown coloring; some types contain 4-MEI, a by-product under study.' },
      { re: /\baspartame\b/, name: 'Aspartame', sev: 7, note: 'Artificial sweetener. Classed as "possibly carcinogenic" by IARC in 2023; WHO kept the daily limit.' },
      { re: /\bsucralose\b/, name: 'Sucralose', sev: 6, note: 'Artificial sweetener, about 600 times sweeter than sugar.' },
      { re: /acesulfame|ace-k/, name: 'Acesulfame potassium', sev: 6, note: 'Artificial sweetener, usually paired with another.' },
      { re: /\bsaccharin\b/, name: 'Saccharin', sev: 6, note: 'The oldest artificial sweetener.' },
      { re: /\bcarrageenan\b/, name: 'Carrageenan', sev: 5, note: 'A seaweed thickener; some studies link it to gut irritation.' },
      { re: /polysorbate ?80|polysorbate/, name: 'Polysorbate', sev: 5, note: 'A synthetic emulsifier; animal studies link it to gut-lining changes.' },
      { re: /carboxymethyl ?cellulose|cellulose gum/, name: 'Cellulose gum (CMC)', sev: 5, note: 'A synthetic thickener; early human studies show gut-microbe changes.' },
      { re: /sodium benzoate|potassium benzoate/, name: 'Benzoate preservative', sev: 5, note: 'Preservative; can form benzene with vitamin C in drinks.' },
      { re: /potassium sorbate|sorbic acid/, name: 'Sorbate preservative', sev: 2, note: 'A mild, well-studied preservative.' },
      { re: /artificial flavou?r/, name: 'Artificial flavor', sev: 5, note: 'Lab-made flavor compounds; the label does not list which.' },
      { re: /natural flavou?r/, name: 'Natural flavors', sev: 3, note: 'Extracts that can be highly processed; the recipe is not disclosed.' },
      { re: /monosodium glutamate|\bmsg\b/, name: 'MSG', sev: 2, note: 'A flavor enhancer considered safe; mostly a sign of a savory processed food.' },
      { re: /disodium (inosinate|guanylate)/, name: 'Flavor enhancer', sev: 3, note: 'Used with MSG to make processed food taste richer.' },
      { re: /mono-? ?and diglycerides|monoglycerides/, name: 'Mono- and diglycerides', sev: 3, note: 'Emulsifiers that can carry small amounts of trans fat.' },
      { re: /\bmaltodextrin\b/, name: 'Maltodextrin', sev: 5, note: 'A starch powder that raises blood sugar faster than table sugar.' },
      { re: /modified (food |corn |tapioca )?starch/, name: 'Modified starch', sev: 3, note: 'Starch altered to thicken; a texture filler.' },
      { re: /\b(sorbitol|maltitol|xylitol|erythritol|glycerin|glycerol)\b/, name: 'Sugar alcohol or humectant', sev: 2, note: 'Keeps bars soft or replaces sugar; can upset the stomach in large amounts.' },
      { re: /soy lecithin|sunflower lecithin|\blecithin\b/, name: 'Lecithin', sev: 1, note: 'A common emulsifier with a clean safety record.' },
      { re: /xanthan gum|guar gum|gellan gum|gum arabic|acacia gum/, name: 'Plant gum', sev: 1, note: 'Thickener; generally harmless.' },
      { re: /\bcarmine\b|cochineal/, name: 'Carmine', sev: 3, note: 'Red color made from insects; a known allergen for a few people.' },
      { re: /protein isolate|soy protein isolate|whey protein isolate/, name: 'Protein isolate', sev: 2, note: 'Purified protein powder; a marker of a formulated food.' }
    ]
  };
  var labelExamples = [
    { id: 'yogurt', name: 'Fruit yogurt', text: 'Ingredients: Cultured pasteurized grade A low fat milk, sugar, strawberries, modified corn starch, fructose, natural flavor, pectin, carmine (for color), vitamin D3.' },
    { id: 'bar', name: 'Chewy granola bar', text: 'Ingredients: Granola (whole grain rolled oats, brown sugar, crisp rice (rice flour, sugar, salt, malted barley extract), whole grain rolled wheat, soybean oil, whole wheat flour, sodium bicarbonate, soy lecithin, caramel color), corn syrup, brown rice syrup, chocolate chips, glycerin, sorbitol, palm kernel oil, natural flavor, BHT (to preserve freshness).' },
    { id: 'drink', name: 'Sports drink', text: 'Ingredients: Water, sugar, dextrose, citric acid, salt, sodium citrate, monopotassium phosphate, gum arabic, natural flavor, glycerol ester of rosin, Yellow 6.' },
    { id: 'oats', name: 'Plain oats', text: 'Ingredients: 100% whole grain rolled oats.' }
  ];

  /* ---------- 8. Higher or Lower foods (per stated serving) ----------
     kcal, p (protein g), fib (fiber g), sug (sugars g). */
  var hlFoods = [
    { id: 'broccoli', name: 'Broccoli', emoji: '🥦', serving: '1 cup, raw', kcal: 31, p: 2.5, fib: 2.4, sug: 1.5 },
    { id: 'chia', name: 'Chia seeds', emoji: '🌱', serving: '2 tbsp', kcal: 117, p: 4.0, fib: 8.3, sug: 0 },
    { id: 'avotoast', name: 'Avocado toast', emoji: '🥑', serving: '1 slice whole-grain, ½ avocado', kcal: 220, p: 6.4, fib: 6.6, sug: 2.2 },
    { id: 'smoothiebowl', name: 'Café smoothie bowl', emoji: '🫐', serving: 'açaí, banana, granola', kcal: 490, p: 7, fib: 10, sug: 48 },
    { id: 'banana', name: 'Banana', emoji: '🍌', serving: '1 medium', kcal: 105, p: 1.3, fib: 3.1, sug: 14.4 },
    { id: 'apple', name: 'Apple', emoji: '🍎', serving: '1 medium', kcal: 95, p: 0.5, fib: 4.4, sug: 19 },
    { id: 'raspberries', name: 'Raspberries', emoji: '🍓', serving: '1 cup', kcal: 64, p: 1.5, fib: 8.0, sug: 5.4 },
    { id: 'grapes', name: 'Grapes', emoji: '🍇', serving: '1 cup', kcal: 104, p: 1.1, fib: 1.4, sug: 23 },
    { id: 'lentils', name: 'Lentils', emoji: '🍲', serving: '1 cup, cooked', kcal: 230, p: 17.9, fib: 15.6, sug: 3.6 },
    { id: 'whiterice', name: 'White rice', emoji: '🍚', serving: '1 cup, cooked', kcal: 205, p: 4.3, fib: 0.6, sug: 0.1 },
    { id: 'quinoa', name: 'Quinoa', emoji: '🌾', serving: '1 cup, cooked', kcal: 222, p: 8.1, fib: 5.2, sug: 1.6 },
    { id: 'eggs', name: 'Eggs', emoji: '🥚', serving: '2 large', kcal: 143, p: 12.6, fib: 0, sug: 0.4 },
    { id: 'milk', name: '2% milk', emoji: '🥛', serving: '1 cup', kcal: 122, p: 8.1, fib: 0, sug: 12.3 },
    { id: 'greekyogurt', name: 'Plain Greek yogurt', emoji: '🍶', serving: '6 oz, nonfat', kcal: 100, p: 17.3, fib: 0, sug: 5.5 },
    { id: 'almonds', name: 'Almonds', emoji: '🌰', serving: '1 oz, about 23', kcal: 164, p: 6.0, fib: 3.5, sug: 1.2 },
    { id: 'pb', name: 'Peanut butter', emoji: '🥜', serving: '2 tbsp', kcal: 188, p: 8.0, fib: 1.9, sug: 3.0 },
    { id: 'potato', name: 'Baked potato', emoji: '🥔', serving: '1 medium, with skin', kcal: 161, p: 4.3, fib: 3.8, sug: 2.0 },
    { id: 'sweetpotato', name: 'Sweet potato', emoji: '🍠', serving: '1 medium, baked', kcal: 103, p: 2.3, fib: 3.8, sug: 7.4 },
    { id: 'blackbeans', name: 'Black beans', emoji: '🫘', serving: '½ cup, cooked', kcal: 114, p: 7.6, fib: 7.5, sug: 0.3 },
    { id: 'oatmeal', name: 'Oatmeal', emoji: '🥣', serving: '1 cup, cooked', kcal: 166, p: 5.9, fib: 4.0, sug: 0.6 },
    { id: 'oj', name: 'Orange juice', emoji: '🧃', serving: '1 cup', kcal: 112, p: 1.7, fib: 0.5, sug: 20.8 },
    { id: 'orange', name: 'Orange', emoji: '🍊', serving: '1 medium', kcal: 62, p: 1.2, fib: 3.1, sug: 12.2 },
    { id: 'cola', name: 'Cola', emoji: '🥤', serving: '12 oz can', kcal: 140, p: 0, fib: 0, sug: 39 },
    { id: 'spinach', name: 'Spinach', emoji: '🥬', serving: '1 cup, cooked', kcal: 41, p: 5.3, fib: 4.3, sug: 0.8 },
    { id: 'edamame', name: 'Edamame', emoji: '🫛', serving: '1 cup, shelled', kcal: 188, p: 18.5, fib: 8.0, sug: 3.4 },
    { id: 'salmon', name: 'Salmon', emoji: '🐟', serving: '3 oz, cooked', kcal: 175, p: 18.8, fib: 0, sug: 0 },
    { id: 'chicken', name: 'Chicken breast', emoji: '🍗', serving: '3 oz, cooked', kcal: 140, p: 26.4, fib: 0, sug: 0 },
    { id: 'cheddar', name: 'Cheddar', emoji: '🧀', serving: '1 oz', kcal: 114, p: 7.0, fib: 0, sug: 0.1 },
    { id: 'pizza', name: 'Cheese pizza', emoji: '🍕', serving: '1 slice', kcal: 285, p: 12.2, fib: 2.5, sug: 3.8 },
    { id: 'popcorn', name: 'Popcorn', emoji: '🍿', serving: '3 cups, air-popped', kcal: 93, p: 3.1, fib: 3.5, sug: 0.2 },
    { id: 'chips', name: 'Potato chips', emoji: '🥔', serving: '1 oz bag', kcal: 154, p: 1.9, fib: 1.2, sug: 0.1 },
    { id: 'darkchoc', name: 'Dark chocolate', emoji: '🍫', serving: '1 oz, 70–85%', kcal: 170, p: 2.2, fib: 3.1, sug: 6.8 },
    { id: 'hummus', name: 'Hummus', emoji: '🫙', serving: '¼ cup', kcal: 102, p: 4.9, fib: 3.7, sug: 0.2 },
    { id: 'avocado', name: 'Avocado', emoji: '🥑', serving: '1 whole', kcal: 227, p: 2.7, fib: 9.2, sug: 0.4 },
    { id: 'wwpasta', name: 'Whole-wheat pasta', emoji: '🍝', serving: '1 cup, cooked', kcal: 174, p: 7.5, fib: 6.3, sug: 1.1 },
    { id: 'pasta', name: 'White pasta', emoji: '🍝', serving: '1 cup, cooked', kcal: 221, p: 8.1, fib: 2.5, sug: 0.8 },
    { id: 'donut', name: 'Glazed doughnut', emoji: '🍩', serving: '1 medium', kcal: 269, p: 4.3, fib: 0.8, sug: 13 },
    { id: 'granolabars', name: 'Crunchy granola bars', emoji: '🌾', serving: '2-bar pouch', kcal: 190, p: 4, fib: 2, sug: 11 },
    { id: 'soymilk', name: 'Soy milk, unsweetened', emoji: '🥛', serving: '1 cup', kcal: 80, p: 7, fib: 1, sug: 1 },
    { id: 'honey', name: 'Honey', emoji: '🍯', serving: '1 tbsp', kcal: 64, p: 0.1, fib: 0, sug: 17.3 },
    { id: 'carrot', name: 'Carrot', emoji: '🥕', serving: '1 medium', kcal: 25, p: 0.6, fib: 1.7, sug: 2.9 },
    { id: 'brownrice', name: 'Brown rice', emoji: '🍚', serving: '1 cup, cooked', kcal: 218, p: 4.5, fib: 3.5, sug: 0.7 },
    { id: 'blueberries', name: 'Blueberries', emoji: '🫐', serving: '1 cup', kcal: 84, p: 1.1, fib: 3.6, sug: 14.7 },
    { id: 'cottage', name: 'Cottage cheese', emoji: '🥛', serving: '½ cup, 2%', kcal: 92, p: 12, fib: 0, sug: 4.1 },
    { id: 'chickpeas', name: 'Chickpeas', emoji: '🧆', serving: '1 cup, cooked', kcal: 269, p: 14.5, fib: 12.5, sug: 7.9 }
  ];
  var hlMetrics = {
    fib: { label: 'fiber', unit: 'g', min: 0.8 },
    p: { label: 'protein', unit: 'g', min: 1.5 },
    kcal: { label: 'calories', unit: 'kcal', min: 20 },
    sug: { label: 'sugar', unit: 'g', min: 1.5 }
  };
  /* The first pairs of every daily run (from the brief), then seeded random pairs. */
  var hlOpeners = [
    { a: 'broccoli', b: 'chia', m: 'fib' },
    { a: 'avotoast', b: 'smoothiebowl', m: 'kcal' }
  ];

  /* ---------- 9. Build the Balanced Plate ----------
     micros: nutrients this portion supplies at 20% of the Daily Value or more. */
  var MICROS = ['Vitamin A', 'Vitamin C', 'Vitamin K', 'Folate', 'Iron', 'Calcium', 'Magnesium', 'B12'];
  var plateFoods = [
    { id: 'lentils', name: 'Lentils', emoji: '🍲', portion: '1 cup', kcal: 230, p: 17.9, fib: 15.6, price: 0.40, micros: ['Folate', 'Iron'] },
    { id: 'broccoli', name: 'Broccoli', emoji: '🥦', portion: '1 cup', kcal: 55, p: 3.7, fib: 5.1, price: 0.60, micros: ['Vitamin C', 'Vitamin K', 'Folate'] },
    { id: 'spinach', name: 'Spinach', emoji: '🥬', portion: '2 cups', kcal: 14, p: 1.7, fib: 1.3, price: 0.50, micros: ['Vitamin A', 'Vitamin K', 'Folate'] },
    { id: 'sweetpotato', name: 'Sweet potato', emoji: '🍠', portion: '1 medium', kcal: 103, p: 2.3, fib: 3.8, price: 0.75, micros: ['Vitamin A', 'Vitamin C'] },
    { id: 'pepper', name: 'Red pepper', emoji: '🫑', portion: '1 pepper', kcal: 37, p: 1.2, fib: 2.5, price: 1.00, micros: ['Vitamin C', 'Vitamin A'] },
    { id: 'blackbeans', name: 'Black beans', emoji: '🫘', portion: '½ cup', kcal: 114, p: 7.6, fib: 7.5, price: 0.25, micros: ['Folate'] },
    { id: 'chickpeas', name: 'Chickpeas', emoji: '🧆', portion: '½ cup', kcal: 134, p: 7.3, fib: 6.2, price: 0.35, micros: ['Folate'] },
    { id: 'tofu', name: 'Calcium-set tofu', emoji: '🥢', portion: '½ cup', kcal: 139, p: 15, fib: 1.5, price: 0.75, micros: ['Calcium'] },
    { id: 'quinoa', name: 'Quinoa', emoji: '🌾', portion: '1 cup', kcal: 222, p: 8.1, fib: 5.2, price: 0.60, micros: ['Magnesium'] },
    { id: 'pumpkinseeds', name: 'Pumpkin seeds', emoji: '🎃', portion: '1 oz', kcal: 158, p: 8.5, fib: 1.7, price: 0.60, micros: ['Magnesium'] },
    { id: 'salmon', name: 'Salmon', emoji: '🐟', portion: '4 oz', kcal: 233, p: 25, fib: 0, price: 3.00, micros: ['B12'] },
    { id: 'sardines', name: 'Sardines', emoji: '🐠', portion: '1 can', kcal: 191, p: 22.7, fib: 0, price: 2.00, micros: ['Calcium', 'B12'] },
    { id: 'chicken', name: 'Chicken breast', emoji: '🍗', portion: '4 oz', kcal: 187, p: 35, fib: 0, price: 1.10, micros: [] },
    { id: 'eggs', name: 'Eggs', emoji: '🥚', portion: '2 large', kcal: 143, p: 12.6, fib: 0, price: 0.60, micros: ['B12'] },
    { id: 'yogurt', name: 'Greek yogurt', emoji: '🍶', portion: '6 oz', kcal: 100, p: 17.3, fib: 0, price: 1.00, micros: ['B12'] },
    { id: 'soymilk', name: 'Fortified soy milk', emoji: '🥛', portion: '1 cup', kcal: 100, p: 7, fib: 1, price: 0.40, micros: ['Calcium', 'B12'] },
    { id: 'strawberries', name: 'Strawberries', emoji: '🍓', portion: '1 cup', kcal: 49, p: 1, fib: 3, price: 1.00, micros: ['Vitamin C'] },
    { id: 'orange', name: 'Orange', emoji: '🍊', portion: '1 medium', kcal: 62, p: 1.2, fib: 3.1, price: 0.70, micros: ['Vitamin C'] },
    { id: 'avocado', name: 'Avocado', emoji: '🥑', portion: '½ fruit', kcal: 114, p: 1.3, fib: 4.6, price: 0.75, micros: [] },
    { id: 'brownrice', name: 'Brown rice', emoji: '🍚', portion: '1 cup', kcal: 218, p: 4.5, fib: 3.5, price: 0.25, micros: [] },
    { id: 'fries', name: 'Fries', emoji: '🍟', portion: 'medium', kcal: 365, p: 4, fib: 4, price: 2.50, micros: [] }
  ];
  var plateGoals = { p: 30, fib: 12, micros: 6, kcalCap: 750, budgetCap: 6, maxItems: 6, seconds: 20 };

  /* ---------- 10. Myth or Fact ---------- */
  var myths = [
    { q: 'Frozen vegetables are less nutritious than fresh ones.', fact: false, why: 'Frozen vegetables are picked ripe and frozen within hours. Fresh ones lose vitamin C on the truck and in your fridge.' },
    { q: 'Most American adults do not eat enough fiber.', fact: true, why: 'More than 90% of women and 97% of men fall short of the fiber target, according to the Dietary Guidelines for Americans.' },
    { q: 'Brown sugar is meaningfully healthier than white sugar.', fact: false, why: 'Brown sugar is white sugar with a little molasses. The mineral difference is too small to matter.' },
    { q: 'Vegans need to combine proteins at every single meal.', fact: false, why: 'Your body pools amino acids over the day. Beans at lunch and oats at breakfast still pair up.' },
    { q: 'The WHO counts the sugar in 100% fruit juice as "free sugar".', fact: true, why: 'Juicing releases sugar from the fruit cells, so WHO counts it with table sugar and honey.' },
    { q: 'Ingredients on a US label are listed by weight, largest first.', fact: true, why: 'FDA rules require descending order by weight. If sugar is near the top, there is a lot of it.' },
    { q: '"Multigrain" on the front of the bag means whole grain.', fact: false, why: 'Multigrain only means more than one grain. Look for "100% whole wheat" or a whole grain listed first.' },
    { q: 'Microwaving vegetables destroys most of their nutrients.', fact: false, why: 'Short cooking with little water keeps more vitamin C than boiling. Microwaving is one of the gentler methods.' },
    { q: 'Sea salt has much less sodium than table salt.', fact: false, why: 'Both are about 40% sodium by weight. Bigger flakes just fit fewer grams in a teaspoon.' },
    { q: 'A label can say "0 g trans fat" and still contain some.', fact: true, why: 'Under 0.5 g per serving can be rounded down to zero on a US label.' },
    { q: 'Detox teas clean toxins out of your liver.', fact: false, why: 'Your liver and kidneys do that work. Most detox teas are laxatives or diuretics.' },
    { q: 'A tablespoon of chia seeds has more fiber than a cup of raw broccoli.', fact: true, why: 'About 4 g in the chia versus 2.4 g in the broccoli.' },
    { q: 'Eating after 8 p.m. makes your body store more fat.', fact: false, why: 'Total food over the day matters far more than the clock. Late snacks just tend to be the big ones.' },
    { q: 'Coffee counts toward your daily fluid intake.', fact: true, why: 'Moderate coffee hydrates you about as well as water. The mild diuretic effect fades with regular drinking.' },
    { q: 'Gluten-free foods are healthier for everyone.', fact: false, why: 'Only people with celiac disease or gluten sensitivity benefit. Many gluten-free products have more sugar and less fiber.' },
    { q: 'Potatoes are empty calories.', fact: false, why: 'A medium potato with skin has about 4 g of fiber, some vitamin C and twice the potassium of a banana.' },
    { q: 'Canned beans keep most of the fiber and protein of home-cooked beans.', fact: true, why: 'Canning barely changes fiber or protein. Rinsing cuts the added sodium by about 40%.' },
    { q: 'Oat milk labelled "no added sugar" can still contain sugar from processing.', fact: true, why: 'Enzymes break the oat starch into maltose during production, so the carton can list sugar but 0 g added.' },
    { q: 'Avocados are unhealthy because they are high in fat.', fact: false, why: 'Most of that fat is monounsaturated, the type linked to better cholesterol. Half an avocado has 4.6 g of fiber too.' },
    { q: 'Dark chocolate with 70% cocoa or more contains fiber.', fact: true, why: 'About 3 g per ounce, along with iron and magnesium.' },
    { q: 'You need to eat every 2 to 3 hours to keep your metabolism running.', fact: false, why: 'Studies find no metabolic advantage to frequent small meals over fewer larger ones with the same food.' },
    { q: 'Plant protein can build muscle as well as animal protein.', fact: true, why: 'When total protein is high enough, trials show similar muscle gains.' },
    { q: 'Honey is a "free" sugar, just like table sugar.', fact: true, why: 'WHO and the US label both count honey as added or free sugar.' },
    { q: '"Natural flavors" are always minimally processed.', fact: false, why: 'Natural flavors can be lab-extracted and blended with solvents. "Natural" refers only to the original source.' },
    { q: 'An egg a day raises blood cholesterol for most people.', fact: false, why: 'For most people, eggs have a small effect. Saturated fat moves LDL cholesterol more than dietary cholesterol.' }
  ];
  var blitzBadges = [
    { min: 5, name: 'Certified Label Detective', emoji: '🕵️' },
    { min: 4, name: 'Myth Buster', emoji: '🏅' },
    { min: 3, name: 'Fact Checker', emoji: '✅' },
    { min: 0, name: 'Curious Cook', emoji: '🍳' }
  ];

  var DATA = {
    AA_REF: AA_REF, AA_NAMES: AA_NAMES, proteinFoods: proteinFoods,
    fiberFoods: fiberFoods, fiberTargets: fiberTargets, fiberSwaps: fiberSwaps, fiberAdds: fiberAdds,
    sugarStaples: sugarStaples, sugarLimits: sugarLimits,
    groceryItems: groceryItems, groceryProduce: groceryProduce, DIET_ORDER: DIET_ORDER,
    fridgeItems: fridgeItems, pantryOil: pantryOil, goalBoosts: goalBoosts,
    cravings: cravings, labelRules: labelRules, labelExamples: labelExamples,
    hlFoods: hlFoods, hlMetrics: hlMetrics, hlOpeners: hlOpeners,
    MICROS: MICROS, plateFoods: plateFoods, plateGoals: plateGoals,
    myths: myths, blitzBadges: blitzBadges
  };
  root.HT_DATA = DATA;
  if (typeof module === 'object' && module.exports) module.exports = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
