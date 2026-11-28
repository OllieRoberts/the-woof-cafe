"use strict";

const ingredients = {
  banana: ["🍌", "Banana"],
  oats: ["🌾", "Oats"],
  chicken: ["🍗", "Chicken"],
  carrot: ["🥕", "Carrot"],
  pumpkin: ["🎃", "Pumpkin"],
  yoghurt: ["🥛", "Yoghurt"],
};

const recipes = {
  biscuit: { name: "Banana Biscuit", icon: "🍪", ingredients: ["banana", "oats"] },
  bowl: { name: "Chicken Bowl", icon: "🍲", ingredients: ["chicken", "carrot"] },
  pupcup: { name: "Pumpkin Pup Cup", icon: "🍦", ingredients: ["pumpkin", "yoghurt"] },
};

const customers = [
  { name: "Pip the Chihuahua", image: "chihuahua", recipe: "biscuit", line: "Something crunchy, please!" },
  { name: "Scout the Kelpie", image: "kelpie", recipe: "bowl", line: "Herding makes me hungry." },
  { name: "Maple the Springer Spaniel", image: "english_springer_spaniel", recipe: "pupcup", line: "I'd love a cool treat after my run." },
];

const judge = {
  name: "Judge Pickles the Pug",
  image: "pug",
  recipe: "biscuit",
  line: "I'll try a café classic for my judging round.",
};

const saveKey = "the-woof-cafe-v1";
const defaultName = "The Woof Cafe";
const emptyDay = () => ({
  customerIndex: 0,
  stars: 0,
  phase: "ordering",
  stock: { biscuit: 0, bowl: 0, pupcup: 0 },
});

const preferences = { name: defaultName, theme: "rose" };
let day = emptyDay();
try {
  const saved = JSON.parse(localStorage.getItem(saveKey));
  if (saved) {
    Object.assign(preferences, saved.preferences);
    day = saved.day || day;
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

let recipeId = "biscuit";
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

const recipeButtons = {};
const stockButtons = {};

for (const [id, recipe] of Object.entries(recipes)) {
  const recipeButton = makeTile(recipe.icon, recipe.name);
  recipeButton.addEventListener("click", () => {
    if (recipeId === id) return;
    recipeId = id;
    added.clear();
    get("kitchen-feedback").textContent = "";
    renderKitchen();
  });
  recipeButtons[id] = recipeButton;
  get("recipes").append(recipeButton);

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

function currentCustomer() {
  return customers[day.customerIndex] ?? judge;
}

function renderOrder() {
  const customer = currentCustomer();
  const name = get("cafe-title").textContent;
  const isJudge = customer === judge;
  const stage = isJudge ? "CAFÉ JUDGING" : `CUSTOMER 0${day.customerIndex + 1}`;
  get("order-stage").textContent = stage;
  customerName.textContent = customer.name;
  get("customer-image").src = `dog_${customer.image}.png`;

  const orderText = get("order-text");
  if (day.phase === "won") {
    orderText.textContent = `🏆 Gold Paw Award! The judges loved your biscuit. Congratulations, ${name}!`;
  } else if (day.phase === "served") {
    orderText.textContent = "That was delicious! You've earned one star.";
  } else {
    const treat = document.createElement("strong");
    treat.textContent = recipes[customer.recipe].name;
    orderText.replaceChildren(customer.line + " Could I have a ", treat, "?");
  }

  const stars = get("stars");
  stars.textContent = "★".repeat(day.stars) + "☆".repeat(customers.length - day.stars);
  stars.setAttribute("aria-label", `${day.stars} of ${customers.length} stars`);
  get("progress").textContent = day.stars < customers.length
    ? `${day.stars} of ${customers.length} happy dogs to unlock judging`
    : "3 happy dogs · Judging unlocked";

  get("next-customer").hidden = day.phase !== "served" || day.stars === customers.length;
  get("start-judging").hidden = day.phase !== "served" || day.stars !== customers.length;
  get("replay").hidden = day.phase !== "won";
}

function renderKitchen() {
  const closed = day.phase === "won";
  for (const [id, button] of Object.entries(recipeButtons)) {
    button.setAttribute("aria-pressed", id === recipeId);
    button.disabled = closed;
  }
  for (const [id, button] of Object.entries(ingredientButtons)) {
    button.setAttribute("aria-pressed", added.has(id));
    button.disabled = closed;
  }
  get("recipe-note").textContent = recipes[recipeId].ingredients
    .map((id) => ingredients[id][1]).join(" + ");
  get("ingredient-count").textContent = `${added.size} / 2 added`;
  get("cook").disabled = closed || added.size !== 2;
}

function renderCabinet() {
  const canServe = day.phase === "ordering";
  for (const [id, { button, quantity }] of Object.entries(stockButtons)) {
    const count = day.stock[id];
    quantity.textContent = count ? `${count} ready` : "Empty";
    button.disabled = !count || !canServe;
    button.setAttribute("aria-pressed", selectedTreat === id);
  }
  const total = Object.values(day.stock).reduce((sum, count) => sum + count, 0);
  get("stock-count").textContent = `${total} ${total === 1 ? "treat" : "treats"} stocked`;
  get("serve").disabled = !canServe || !selectedTreat || !day.stock[selectedTreat];
}

function render() {
  renderOrder();
  renderKitchen();
  renderCabinet();
}

get("cook").addEventListener("click", () => {
  if (day.phase === "won" || added.size !== 2) return;
  const recipe = recipes[recipeId];
  if (!recipe.ingredients.every((id) => added.has(id))) {
    get("kitchen-feedback").textContent = `Try ${recipe.ingredients.map((id) => ingredients[id][1]).join(" and ")} for this recipe.`;
    return;
  }
  day.stock[recipeId] += 1;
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
  const customer = currentCustomer();
  day.stock[selectedTreat] -= 1;
  if (selectedTreat !== customer.recipe) {
    get("serve-feedback").textContent = `They'd still like a ${recipes[customer.recipe].name}. Try again!`;
    const nextTreat = Object.keys(day.stock).find((id) => day.stock[id]);
    selectedTreat = nextTreat ?? null;
    renderCabinet();
    if (!selectedTreat) recipeButtons[recipeId].focus();
  } else {
    selectedTreat = null;
    if (customer === judge) {
      day.phase = "won";
      get("serve-feedback").textContent = "Gold Paw Award earned!";
    } else {
      day.stars += 1;
      day.phase = "served";
      get("serve-feedback").textContent = "Happy customer. One star earned!";
    }
    render();
    const nextAction = day.phase === "won" ? "replay"
      : day.stars === customers.length ? "start-judging" : "next-customer";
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

function advanceCustomer() {
  if (day.phase !== "served") return;
  day.customerIndex += 1;
  day.phase = "ordering";
  nextOrder();
}

get("next-customer").addEventListener("click", advanceCustomer);
get("start-judging").addEventListener("click", advanceCustomer);
get("replay").addEventListener("click", () => {
  if (day.phase !== "won") return;
  day = emptyDay();
  recipeId = "biscuit";
  added.clear();
  nextOrder();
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
render();
