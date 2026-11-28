"use strict";

const ingredients = {
  banana: ["🍌", "Banana"],
  oats: ["🌾", "Oats"],
  chicken: ["🍗", "Chicken"],
  carrot: ["🥕", "Carrot"],
  pumpkin: ["🎃", "Pumpkin"],
  yoghurt: ["🥛", "Yoghurt"],
  apple: ["🍎", "Apple"],
  blueberry: ["🫐", "Blueberries"],
  salmon: ["🐟", "Salmon"],
  rice: ["🍚", "Rice"],
  sweetPotato: ["🍠", "Sweet potato"],
  egg: ["🥚", "Egg"],
};

const recipes = {
  biscuit: { name: "Banana Biscuit", icon: "🍪", ingredients: ["banana", "oats"] },
  bowl: { name: "Chicken Bowl", icon: "🍲", ingredients: ["chicken", "carrot"] },
  pupcup: { name: "Pumpkin Pup Cup", icon: "🍦", ingredients: ["pumpkin", "yoghurt"] },
  appleCrumble: { name: "Apple Crumble Bites", icon: "🍎", ingredients: ["apple", "oats"] },
  berrySwirl: { name: "Blueberry Swirl", icon: "🫐", ingredients: ["blueberry", "yoghurt"] },
  salmonBites: { name: "Salmon Rice Bites", icon: "🍙", ingredients: ["salmon", "rice"] },
  yamFries: { name: "Sweet Potato Fries", icon: "🍟", ingredients: ["sweetPotato", "egg"] },
  pumpkinPorridge: { name: "Pumpkin Porridge", icon: "🥣", ingredients: ["pumpkin", "oats"] },
  chickenPops: { name: "Chicken & Rice Pops", icon: "🍢", ingredients: ["chicken", "rice"] },
  berryMuffin: { name: "Blueberry Muffin", icon: "🧁", ingredients: ["blueberry", "oats"] },
  sunsetMash: { name: "Sunset Mash", icon: "🍠", ingredients: ["carrot", "sweetPotato"] },
  appleIce: { name: "Apple Frozen Yoghurt", icon: "🍨", ingredients: ["apple", "yoghurt"] },
  salmonScramble: { name: "Salmon Scramble", icon: "🍳", ingredients: ["salmon", "egg"] },
  bananaPancake: { name: "Banana Pancake", icon: "🥞", ingredients: ["banana", "egg"] },
  carrotCake: { name: "Carrot Cake Bites", icon: "🥕", ingredients: ["carrot", "oats"] },
  pumpkinRisotto: { name: "Pumpkin Risotto", icon: "🎃", ingredients: ["pumpkin", "rice"] },
  chickenPie: { name: "Chicken & Sweet Potato Pie", icon: "🥧", ingredients: ["chicken", "sweetPotato"] },
  bananaSplit: { name: "Berry Banana Split", icon: "🍌", ingredients: ["blueberry", "banana"] },
};

// Alternate order menus so two successive days never request the same dish.
const orderMenus = [
  ["biscuit", "bowl", "pupcup", "appleCrumble", "berrySwirl", "salmonBites", "yamFries", "pumpkinPorridge", "chickenPops"],
  ["berryMuffin", "sunsetMash", "appleIce", "salmonScramble", "bananaPancake", "carrotCake", "pumpkinRisotto", "chickenPie", "bananaSplit"],
];

const dogs = {
  chihuahua: { name: "Pip the Chihuahua", line: "Hello! I could do with a little snack." },
  kelpie: { name: "Scout the Kelpie", line: "I've been out running all morning." },
  english_springer_spaniel: { name: "Maple the Springer Spaniel", line: "I followed my nose straight here!" },
  golden_retriever: { name: "Sunny the Golden Retriever", line: "Can I have a treat for being a very good dog?" },
  dachshund: { name: "Bean the Dachshund", line: "Short legs, big appetite!" },
  dalmatian: { name: "Dot the Dalmatian", line: "I spotted your café from across the street." },
  border_collie: { name: "Fern the Border Collie", line: "Time for a snack between rounds of fetch." },
  shiba_inu: { name: "Mochi the Shiba Inu", line: "I know exactly what I'd like today." },
  cavalier: { name: "Peaches the Cavalier", line: "This looks like a lovely spot for a snack." },
  pug: { name: "Judge Pickles the Pug", line: "I'll start the judging with a taste test." },
  french_bulldog: { name: "Judge Brie the French Bulldog", line: "I'm ready to taste your next dish." },
  toy_poodle: { name: "Judge Truffle the Toy Poodle", line: "One more dish before we decide on the award." },
};

const judges = ["pug", "french_bulldog", "toy_poodle"];
const regulars = Object.keys(dogs).filter((id) => !judges.includes(id));
const customerSlots = 6;
const starsToQualify = 3;
const saveKey = "the-woof-cafe-v2";
const defaultName = "The Woof Cafe";

function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1));
    [result[i], result[other]] = [result[other], result[i]];
  }
  return result;
}

function emptyDay(menu = 0, previousDogs = [], keepOriginalOrders = false) {
  const familiar = regulars.slice(0, 3);
  const lineup = keepOriginalOrders ? [...familiar, ...shuffled(regulars.slice(3))]
    : [...shuffled(regulars.filter((id) => !previousDogs.includes(id))), ...shuffled(previousDogs)];
  const orders = keepOriginalOrders ? orderMenus[0] : shuffled(orderMenus[menu]);
  return {
    menu,
    queue: [...lineup.slice(0, customerSlots), ...judges].map((dog, i) => ({ dog, recipe: orders[i] })),
    customerIndex: 0,
    stars: 0,
    phase: "ordering",
    stock: {},
  };
}

const preferences = { name: defaultName, theme: "rose" };
let day = emptyDay();
try {
  const saved = JSON.parse(localStorage.getItem(saveKey));
  if (saved) {
    Object.assign(preferences, saved.preferences);
    day = saved.day || day;
  } else {
    const legacy = JSON.parse(localStorage.getItem("the-woof-cafe-v1"));
    if (legacy) {
      Object.assign(preferences, legacy.preferences);
      day = emptyDay(0, [], true);
      if (legacy.day) {
        const { customerIndex, stars, phase, stock } = legacy.day;
        Object.assign(day, { customerIndex, stars, phase, stock });
        if (customerIndex >= 3) {
          day.customerIndex = customerSlots;
          day.phase = "ordering";
        }
      }
    }
  }
} catch {
  // Storage can be unavailable in some browsers. The café still works for this session.
}

function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify({ preferences, day }));
  } catch {
    // Keep playing with the current session state.
  }
}

const get = (id) => document.getElementById(id);
const dialog = get("design-dialog");
const designForm = get("design-form");
const customerName = get("customer-name");
customerName.tabIndex = -1;

const recipePicker = get("recipes");
let recipeId = "";
const added = new Set();
let selectedTreat = null;

function makeTile(icon, label) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "tile";
  button.setAttribute("aria-pressed", "false");
  if (icon) {
    const illustration = document.createElement("span");
    illustration.className = "tile-icon";
    illustration.setAttribute("aria-hidden", "true");
    illustration.textContent = icon;
    button.append(illustration);
  }
  button.append(label);
  return button;
}

const stockButtons = {};
for (const [id, recipe] of Object.entries(recipes)) {
  recipePicker.add(new Option(recipe.name, id));

  const stockButton = makeTile(recipe.icon, recipe.name);
  const quantity = document.createElement("small");
  stockButton.append(quantity);
  stockButton.addEventListener("click", () => {
    selectedTreat = id;
    get("serve-feedback").textContent = "";
    renderCabinet();
  });
  stockButtons[id] = { button: stockButton, quantity };
  get("stock").append(stockButton);
}

recipePicker.addEventListener("change", () => {
  recipeId = recipePicker.value;
  added.clear();
  get("kitchen-feedback").textContent = "";
  renderKitchen();
});

const ingredientButtons = {};
for (const [id, [icon, name]] of Object.entries(ingredients)) {
  const button = makeTile(null, icon + " " + name);
  button.addEventListener("click", () => {
    get("kitchen-feedback").textContent = "";
    if (added.has(id)) {
      added.delete(id);
    } else if (added.size < 2) {
      added.add(id);
    } else {
      get("kitchen-feedback").textContent = "Remove an ingredient before adding another.";
    }
    renderKitchen();
  });
  ingredientButtons[id] = button;
  get("ingredients").append(button);
}

function applyDesign() {
  get("cafe-title").textContent = preferences.name;
  document.body.dataset.theme = preferences.theme;
}

function currentOrder() {
  return day.queue[day.customerIndex];
}

function renderOrder() {
  const order = currentOrder();
  const customer = dogs[order.dog];
  const judgeNumber = day.customerIndex - customerSlots + 1;
  const isJudge = judgeNumber > 0;
  const approved = isJudge ? judgeNumber - Number(day.phase === "ordering") : 0;
  const served = day.phase === "served";

  get("order-stage").textContent = isJudge ? `JUDGE ${judgeNumber} OF ${judges.length}` : `CUSTOMER ${day.customerIndex + 1}`;
  customerName.textContent = customer.name;
  get("customer-image").src = `dog_${order.dog}.png`;

  const orderText = get("order-text");
  if (day.phase === "won") {
    orderText.textContent = `🏆 Gold Paw Award! All three judges loved their dishes. Congratulations, ${preferences.name}!`;
  } else if (served) {
    orderText.textContent = isJudge ? "Delicious! This dish has my approval."
      : "That was delicious! You've earned one star.";
  } else {
    const treat = document.createElement("strong");
    treat.textContent = recipes[order.recipe].name;
    orderText.replaceChildren(customer.line + " I'd like the ", treat, ", please.");
  }

  const stars = get("stars");
  const filled = isJudge ? approved : Math.min(day.stars, starsToQualify);
  stars.textContent = "★".repeat(filled) + "☆".repeat(3 - filled);
  stars.setAttribute("aria-label", isJudge ? `${approved} of 3 judges approved` : `${day.stars} customer stars`);
  get("progress").textContent = isJudge ? `${approved} of 3 judges approved`
    : day.stars >= starsToQualify ? `${day.stars} happy dogs · Judging unlocked`
    : `${day.stars} of ${starsToQualify} happy dogs to unlock judging`;

  const canContinue = served && (isJudge || day.customerIndex < customerSlots - 1);
  const next = get("next-customer");
  next.hidden = !canContinue;
  next.textContent = isJudge ? "Meet next judge →" : "Next customer →";
  get("start-judging").hidden = !served || isJudge || day.stars < starsToQualify;
  get("replay").hidden = day.phase !== "won";
}

function renderKitchen() {
  const closed = day.phase === "won";
  recipePicker.disabled = closed;
  recipePicker.value = recipeId;
  for (const [id, button] of Object.entries(ingredientButtons)) {
    button.setAttribute("aria-pressed", added.has(id));
    button.disabled = closed || !recipeId;
  }
  get("recipe-note").textContent = recipeId
    ? recipes[recipeId].ingredients.map((id) => ingredients[id][1]).join(" + ") : "";
  get("ingredient-count").textContent = `${added.size} / 2 added`;
  get("cook").disabled = closed || !recipeId || added.size !== 2;
}

function renderCabinet() {
  const canServe = day.phase === "ordering";
  for (const [id, { button, quantity }] of Object.entries(stockButtons)) {
    const count = day.stock[id];
    quantity.textContent = `${count} ready`;
    button.hidden = !count;
    button.disabled = !count || !canServe;
    button.setAttribute("aria-pressed", selectedTreat === id);
  }
  const total = Object.values(day.stock).reduce((sum, count) => sum + count, 0);
  get("cabinet-empty").hidden = total > 0;
  get("stock").hidden = total === 0;
  get("stock-count").textContent = `${total} ${total === 1 ? "treat" : "treats"} stocked`;
  get("serve").disabled = !canServe || !selectedTreat || !day.stock[selectedTreat];
}

function render() {
  renderOrder();
  renderKitchen();
  renderCabinet();
}

get("cook").addEventListener("click", () => {
  if (day.phase === "won" || !recipeId || added.size !== 2) return;
  const recipe = recipes[recipeId];
  if (!recipe.ingredients.every((id) => added.has(id))) {
    get("kitchen-feedback").textContent = `Try ${recipe.ingredients.map((id) => ingredients[id][1]).join(" and ")} for this recipe.`;
    return;
  }
  day.stock[recipeId] = (day.stock[recipeId] || 0) + 1;
  selectedTreat = day.phase === "ordering" ? recipeId : null;
  added.clear();
  save();
  renderKitchen();
  renderCabinet();
  get("kitchen-feedback").textContent = `${recipe.name} added to the display cabinet.`;
  if (selectedTreat) get("serve").focus();
});

get("serve").addEventListener("click", () => {
  if (day.phase !== "ordering" || !selectedTreat || !day.stock[selectedTreat]) return;
  const { recipe } = currentOrder();
  const isJudge = day.customerIndex >= customerSlots;
  day.stock[selectedTreat] -= 1;
  if (selectedTreat !== recipe) {
    get("serve-feedback").textContent = `They'd still like the ${recipes[recipe].name}. Try again!`;
    selectedTreat = Object.keys(day.stock).find((id) => day.stock[id]) ?? null;
    renderCabinet();
    if (!selectedTreat) recipePicker.focus();
  } else {
    selectedTreat = null;
    if (day.customerIndex === day.queue.length - 1) {
      day.phase = "won";
      get("serve-feedback").textContent = "Gold Paw Award earned!";
    } else {
      day.phase = "served";
      if (!isJudge) day.stars += 1;
      get("serve-feedback").textContent = isJudge ? "Judge approved your dish!"
        : "Happy customer. One star earned!";
    }
    render();
    const nextAction = day.phase === "won" ? "replay"
      : get("start-judging").hidden ? "next-customer" : "start-judging";
    get(nextAction).focus();
  }
  save();
});

function nextOrder() {
  get("kitchen-feedback").textContent = "";
  get("serve-feedback").textContent = "";
  save();
  render();
  customerName.focus();
}

function openOrder(index) {
  day.customerIndex = index;
  day.phase = "ordering";
  recipeId = "";
  added.clear();
  nextOrder();
}

get("next-customer").addEventListener("click", () => {
  if (!get("next-customer").hidden) openOrder(day.customerIndex + 1);
});
get("start-judging").addEventListener("click", () => {
  if (!get("start-judging").hidden) openOrder(customerSlots);
});
get("replay").addEventListener("click", () => {
  if (day.phase !== "won") return;
  const previousDogs = day.queue.slice(0, customerSlots).map(({ dog }) => dog);
  day = emptyDay(1 - day.menu, previousDogs);
  openOrder(0);
});

get("open-design").addEventListener("click", () => {
  get("shop-name").value = preferences.name;
  designForm.elements.theme.value = preferences.theme;
  dialog.showModal();
});
get("close-design").addEventListener("click", () => dialog.close());
designForm.addEventListener("submit", (event) => {
  event.preventDefault();
  preferences.name = get("shop-name").value.trim() || defaultName;
  preferences.theme = designForm.elements.theme.value;
  applyDesign();
  save();
  renderOrder();
  dialog.close();
});

applyDesign();
save();
render();
