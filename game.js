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
const rushSeconds = 60;
const cafeShopItems = {
  neonBowl: { name: "Rainbow water bowl", icon: "🌈", price: 12 },
  cupcakeStand: { name: "Cupcake stand", icon: "🧁", price: 16 },
  fern: { name: "Parlour fern", icon: "🌿", price: 24 },
  loungeChair: { name: "Lounge chair", icon: "🛋️", price: 32 },
  jukebox: { name: "Jukebox", icon: "🎵", price: 40 },
};
const wallet = { coins: 0, unlocked: [] };
const cafeShop = document.getElementById("cafe-shop");
let rush = null;
let storyDay;
let bestScore = 0;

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
    bestScore = saved.bestScore || 0;
    if (Number.isSafeInteger(saved.wallet?.coins) && saved.wallet.coins >= 0) wallet.coins = saved.wallet.coins;
    if (Array.isArray(saved.wallet?.unlocked)) {
      wallet.unlocked = [...new Set(saved.wallet.unlocked.filter((id) => Object.hasOwn(cafeShopItems, id)))];
    }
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
    localStorage.setItem(saveKey, JSON.stringify({ preferences, day: rush ? storyDay : day, bestScore, wallet }));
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
let recipeId = currentOrder().recipe;
const added = new Set();
let selectedTreat = null;

const shopButtons = new Map();
const formatCoins = (coins) => `${coins} Paw Coin${coins === 1 ? "" : "s"}`;

function ownsCafeItem(id) {
  return wallet.unlocked.includes(id);
}

for (const [id, item] of Object.entries(cafeShopItems)) {
  const row = document.createElement("li");
  const label = document.createElement("span");
  label.textContent = item.icon + " " + item.name;
  label.id = `cafe-item-${id}`;
  const button = document.createElement("button");
  button.className = "outline";
  button.type = "button";
  button.setAttribute("aria-describedby", label.id);
  button.addEventListener("click", () => {
    if (ownsCafeItem(id) || wallet.coins < item.price) return;
    wallet.coins -= item.price;
    wallet.unlocked.push(id);
    save();
    renderWallet();
    get("cafe-shop-status").textContent = `${item.name} unlocked in Decorate.`;
    document.dispatchEvent(new Event("cafe-purchase"));
  });
  row.append(label, button);
  get("cafe-shop-items").append(row);
  shopButtons.set(id, button);
}

function renderWallet() {
  const balance = formatCoins(wallet.coins);
  get("cafe-balance").textContent = balance;
  get("open-cafe-shop").setAttribute("aria-label", `Café shop · ${balance}`);
  get("shop-balance").textContent = `Your balance · ${balance}`;
  for (const [id, button] of shopButtons) {
    const item = cafeShopItems[id];
    const owned = ownsCafeItem(id);
    button.disabled = owned || wallet.coins < item.price;
    button.textContent = owned ? "Owned" : `Buy · ${item.price} coins`;
  }
}

function openCafeShop() {
  if (rush && !rush.finished) return;
  get("cafe-shop-status").textContent = "";
  renderWallet();
  if (!cafeShop.open) cafeShop.showModal();
}

get("open-cafe-shop").addEventListener("click", openCafeShop);
get("open-decor-shop").addEventListener("click", openCafeShop);
get("close-cafe-shop").addEventListener("click", () => cafeShop.close());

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
const ingredientKeys = "1234567890-=";
for (const [i, [id, [icon, name]]] of Object.entries(ingredients).entries()) {
  const button = makeTile(null, icon + " " + name);
  const shortcut = document.createElement("kbd");
  shortcut.textContent = ingredientKeys[i];
  shortcut.setAttribute("aria-hidden", "true");
  button.append(shortcut);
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
  if (rush) {
    renderRushOrder(order, customer);
    return;
  }
  get("replay").textContent = "Open for a new day →";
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

  if (day.phase !== "ordering" && day.lastReward) orderText.append(` +${formatCoins(day.lastReward)}.`);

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
  const closed = day.phase === "won" || Boolean(rush?.finished);
  recipePicker.disabled = closed;
  recipePicker.value = recipeId;
  for (const [id, button] of Object.entries(ingredientButtons)) {
    button.setAttribute("aria-pressed", added.has(id));
    button.disabled = closed || !recipeId;
  }
  get("recipe-note").textContent = recipeId
    ? recipes[recipeId].ingredients.map((id) => ingredients[id][1]).join(" + ") : "";
  get("ingredient-count").textContent = `${added.size} / 2 added`;
  const ready = !closed && Boolean(recipeId) && added.size === 2;
  get("cook").disabled = !ready;
  get("quick-serve").disabled = !ready || day.phase !== "ordering";
}

function renderCabinet() {
  const canServe = day.phase === "ordering" && !rush?.finished;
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
  renderMode();
}

function cookRecipe() {
  if (!recipeId || added.size !== 2 || day.phase === "won" || !canPlayRush()) return false;
  const recipe = recipes[recipeId];
  if (!recipe.ingredients.every((id) => added.has(id))) {
    get("kitchen-feedback").textContent = `Try ${recipe.ingredients.map((id) => ingredients[id][1]).join(" and ")} for this recipe.`;
    resetStreak();
    return false;
  }
  added.clear();
  get("kitchen-feedback").textContent = "";
  return true;
}

get("cook").addEventListener("click", () => {
  if (!cookRecipe()) return;
  day.stock[recipeId] = (day.stock[recipeId] || 0) + 1;
  selectedTreat = day.phase === "ordering" ? recipeId : null;
  save();
  renderKitchen();
  renderCabinet();
  get("kitchen-feedback").textContent = `${recipes[recipeId].name} added to the display cabinet.`;
  if (selectedTreat) get("serve").focus();
});

get("quick-serve").addEventListener("click", () => {
  if (day.phase !== "ordering" || !cookRecipe()) return;
  serveRecipe(recipeId);
  if (day.phase === "ordering" && !rush?.finished) renderKitchen();
});

get("serve").addEventListener("click", () => {
  if (day.phase !== "ordering" || !selectedTreat || !day.stock[selectedTreat] || !canPlayRush()) return;
  day.stock[selectedTreat] -= 1;
  serveRecipe(selectedTreat);
});

function serveRecipe(servedRecipe) {
  const { recipe } = currentOrder();
  const isJudge = day.customerIndex >= customerSlots;
  if (servedRecipe === recipe) {
    day.lastReward = rush ? 4 : isJudge ? 12 : 8;
    wallet.coins += day.lastReward;
    renderWallet();
  }
  if (servedRecipe !== recipe) {
    resetStreak();
    get("serve-feedback").textContent = `They'd still like the ${recipes[recipe].name}. Try again!`;
    selectedTreat = Object.keys(day.stock).find((id) => day.stock[id]) ?? null;
    renderCabinet();
    if (!selectedTreat) (rush ? customerName : recipePicker).focus({ preventScroll: Boolean(rush) });
  } else if (rush) {
    scoreRushOrder();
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
}

function nextOrder() {
  get("kitchen-feedback").textContent = "";
  get("serve-feedback").textContent = "";
  save();
  render();
  if (!rush) customerName.focus();
}

function openOrder(index) {
  day.customerIndex = index;
  day.phase = "ordering";
  day.lastReward = 0;
  recipeId = currentOrder().recipe;
  selectedTreat = day.stock[recipeId] ? recipeId : null;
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
  if (rush?.finished) {
    startRush();
    return;
  }
  if (day.phase !== "won") return;
  const previousDogs = day.queue.slice(0, customerSlots).map(({ dog }) => dog);
  day = emptyDay(1 - day.menu, previousDogs);
  openOrder(0);
});

function renderMode() {
  get("mode-title").textContent = rush ? "Rush Mode" : "Café Day";
  get("mode-detail").textContent = rush
    ? "Fast orders earn bonus points. Every third correct order in a row adds 3 seconds."
    : "Serve customers and earn the Gold Paw Award.";
  get("start-rush").hidden = Boolean(rush);
  get("open-cafe-shop").disabled = Boolean(rush && !rush.finished);
  get("enter-room").hidden = Boolean(rush);
  get("exit-rush").hidden = !rush;
  get("rush-stats").hidden = !rush;
  get("rush-shortcuts").hidden = !rush || rush.finished;
  get("rush-next").hidden = !rush || rush.finished || day.customerIndex === day.queue.length - 1;
  document.body.classList.toggle("rush-playing", Boolean(rush && !rush.finished));
  get("open-design").disabled = Boolean(rush);
  if (rush) updateRushStats();
}

function renderRushOrder(order, customer) {
  get("order-stage").textContent = rush.finished ? "RUSH COMPLETE" : `ORDER ${day.customerIndex + 1} OF ${day.queue.length}`;
  customerName.textContent = rush.finished ? rush.result : customer.name;
  get("customer-image").src = `dog_${order.dog}.png`;
  if (rush.finished) {
    get("order-text").textContent = `You served ${rush.served} dogs and scored ${rush.score} points. Earned ${formatCoins(rush.coinsEarned)}. Best streak: ${rush.longest}.`;
  } else {
    const treat = document.createElement("strong");
    treat.textContent = recipes[order.recipe].name;
    const express = (day.customerIndex + 1) % 4 === 0;
    get("order-text").replaceChildren(express ? "⚡ Express order! One " : "One ", treat, ", please!");
    const next = day.queue[day.customerIndex + 1];
    get("rush-next").textContent = next ? `Up next: ${recipes[next.recipe].name}` : "";
  }
  get("progress").textContent = `${rush.served} served · ${day.queue.length} orders on the menu`;
  get("next-customer").hidden = true;
  get("start-judging").hidden = true;
  get("replay").hidden = !rush.finished;
  get("replay").textContent = "Play Rush again →";
}

function updateRushStats() {
  const seconds = Math.max(0, (rush.deadline - performance.now()) / 1000);
  get("rush-time").textContent = `${rush.finished ? 0 : Math.ceil(seconds)}s`;
  get("rush-clock").value = rush.finished ? 0 : seconds;
  get("rush-stats").classList.toggle("running-low", !rush.finished && seconds <= 10);
  get("rush-score").textContent = rush.score;
  get("rush-streak").textContent = rush.streak;
  get("rush-best").textContent = bestScore;
}

function startRush() {
  if (!rush) storyDay = day;
  const orders = shuffled(Object.keys(recipes));
  const lineup = [...shuffled(regulars), ...shuffled(regulars)];
  day = {
    ...emptyDay(),
    queue: orders.map((recipe, i) => ({ dog: lineup[i], recipe })),
  };
  const now = performance.now();
  rush = {
    deadline: now + rushSeconds * 1000, orderStarted: now,
    score: 0, coinsEarned: 0, streak: 0, longest: 0, served: 0, finished: false,
    timer: setInterval(() => {
      if (canPlayRush()) updateRushStats();
    }, 100),
  };
  get("stars").hidden = true;
  openOrder(0);
  customerName.focus({ preventScroll: true });
}

function finishRush(result) {
  clearInterval(rush.timer);
  rush.finished = true;
  rush.result = result;
  bestScore = Math.max(bestScore, rush.score);
  save();
  render();
  get("replay").focus();
}

function canPlayRush() {
  if (!rush) return true;
  if (rush.finished) return false;
  if (performance.now() < rush.deadline) return true;
  finishRush("Time’s up!");
  return false;
}

function resetStreak() {
  if (!rush) return;
  rush.streak = 0;
  updateRushStats();
}

function scoreRushOrder() {
  const now = performance.now();
  rush.served += 1;
  rush.coinsEarned += day.lastReward;
  rush.streak += 1;
  rush.longest = Math.max(rush.longest, rush.streak);
  const fast = now - rush.orderStarted < 5000;
  const extraTime = rush.streak % 3 === 0;
  const express = rush.served % 4 === 0;
  const points = 10 + (fast ? (express ? 15 : 5) : 0) + Math.min(rush.streak - 1, 4) * 2;
  rush.score += points;
  const reward = day.lastReward;
  if (extraTime) rush.deadline = Math.min(now + rushSeconds * 1000, rush.deadline + 3000);
  if (rush.served === day.queue.length) {
    finishRush("You served the whole queue!");
    return;
  }

  rush.orderStarted = now;
  openOrder(day.customerIndex + 1);
  get("kitchen-feedback").textContent = `+${points} points · +${formatCoins(reward)}${fast ? (express ? " · Express bonus!" : " · Speed bonus!") : ""}${extraTime ? " · +3 seconds!" : ""}`;
  get("customer-image").animate(
    [{ opacity: 0.65 }, { opacity: 1 }],
    { duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 220 },
  );
}

get("start-rush").addEventListener("click", startRush);
get("exit-rush").addEventListener("click", () => {
  clearInterval(rush.timer);
  bestScore = Math.max(bestScore, rush.score);
  day = storyDay;
  rush = null;
  get("stars").hidden = false;
  recipeId = currentOrder().recipe;
  selectedTreat = day.stock[recipeId] ? recipeId : null;
  added.clear();
  nextOrder();
});

document.addEventListener("keydown", (event) => {
  if (!rush || rush.finished || cafeShop.open || event.repeat || event.ctrlKey || event.metaKey || event.altKey
      || event.target.matches?.("input, select, textarea, [contenteditable]")) return;
  const index = event.key.length === 1 ? ingredientKeys.indexOf(event.key) : -1;
  if (index >= 0) {
    event.preventDefault();
    Object.values(ingredientButtons)[index].click();
  } else if (event.key.toLowerCase() === "s") {
    event.preventDefault();
    get("quick-serve").click();
  }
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
renderWallet();
save();
render();
