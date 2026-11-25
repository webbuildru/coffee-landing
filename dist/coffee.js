"use strict";

const drinks = {
  cappuccino: { name: "Капучино", price: 290 },
  flat: { name: "Флэт уайт", price: 310 },
  tonic: { name: "Эспрессо-тоник", price: 350 },
  iced: { name: "Айс-латте", price: 330 }
};
const extras = {
  shot: { name: "Шот эспрессо", price: 50 },
  vanilla: { name: "Ваниль", price: 40 }
};
const form = document.querySelector("#coffee-form");
const stage = document.querySelector(".cup-stage");
const summary = document.querySelector("#drink-summary");
const extraList = document.querySelector("#drink-extras");
const totalOutput = document.querySelector("#drink-total");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const money = value => value + " ₽";
let cupAnimation;
let cupViewer;

function loadCupViewer() {
  const script = document.createElement("script");
  script.src = "cup-viewer.bundle.js";
  script.addEventListener("load", () => {
    cupViewer = window.CoffeeCup3D?.mount(stage);
  }, { once: true });
  document.head.append(script);
}

function loadRecipe() {
  const params = new URLSearchParams(location.search);
  const drink = params.get("drink");
  const size = params.get("size");
  const selectedExtras = params.getAll("extra");
  form.elements.drink.value = Object.hasOwn(drinks, drink) ? drink : "cappuccino";
  form.elements.size.value = size === "350" ? "350" : "250";
  for (const input of form.querySelectorAll('[name="extra"]')) {
    input.checked = selectedExtras.includes(input.value);
  }
}

function showRecipe(animate = false) {
  const values = new FormData(form);
  const key = values.get("drink");
  const size = values.get("size");
  const extraKeys = values.getAll("extra");
  const drink = drinks[key];
  const sizePrice = size === "350" ? 60 : 0;
  const additions = extraKeys.map(id => extras[id]);
  const drinkPrice = drink.price + sizePrice;
  const total = drinkPrice + additions.reduce((sum, item) => sum + item.price, 0);
  const visualChange = stage.dataset.drink !== key || stage.dataset.size !== size;
  stage.dataset.drink = key;
  stage.dataset.size = size;
  cupViewer?.setRecipe(key, size);
  document.querySelector("#drink-name").textContent = drink.name;
  document.querySelector("#drink-base").textContent = money(drinkPrice);
  document.querySelector("#drink-size").textContent = "· " + size + " мл";
  extraList.replaceChildren(...additions.map(({ name, price }) => {
    const row = document.createElement("div");
    const label = document.createElement("dt");
    const amount = document.createElement("dd");
    label.textContent = name;
    amount.textContent = "+" + money(price);
    row.append(label, amount);
    return row;
  }));
  extraList.hidden = additions.length === 0;
  if (totalOutput.value !== money(total)) totalOutput.value = money(total);
  if (animate && !reducedMotion.matches) {
    if (visualChange && !cupViewer?.ready) {
      cupAnimation?.cancel();
      cupAnimation = stage.querySelector(".cup").animate(
        [{ translate: "0 4px", rotate: "-3deg" }, { translate: "0 -8px", rotate: "2deg", offset: .48 }, { translate: "0 0", rotate: "0deg" }],
        { duration: 400, easing: "cubic-bezier(.2,.72,.22,1)" }
      );
    }
    summary.animate([{ translate: "0 -5px" }, { translate: "0 0" }], { duration: 250, easing: "ease-out" });
  }
}

form.addEventListener("change", () => showRecipe(true));
window.addEventListener("popstate", () => { loadRecipe(); showRecipe(); });

loadRecipe();
showRecipe();
if ("IntersectionObserver" in window) {
  const cupObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    cupObserver.disconnect();
    loadCupViewer();
  }, { rootMargin: "240px" });
  cupObserver.observe(stage);
} else {
  loadCupViewer();
}
