const byId = new Map(catalog.map(game => [game.id, game]));
const finder = document.querySelector("#finder");
const form = document.querySelector("#filters");
const query = document.querySelector("#query");
const category = document.querySelector("#category");
const store = document.querySelector("#store");
const discount = document.querySelector("#discount");
const order = document.querySelector("#order");
const clear = document.querySelector("#clear");
const picks = document.querySelector("#picks");
const ledger = document.querySelector("#deals");
const savedKey = "dropframe.saved-games.v1";
const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
const deskOrder = [1222140, 289070, 2947440, 1145350, 3480, 2215430, 1091500, 1607680, 1145360];
let savedOnly = false;

function readSaved() {
  try {
    const ids = JSON.parse(localStorage.getItem(savedKey) || "[]");
    return new Set(Array.isArray(ids) ? ids.filter(id => byId.has(id)) : []);
  } catch {
    return new Set();
  }
}
let saved = readSaved();

function searchText(value) {
  return value.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "").replace(/&/g, " and ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
const searchable = new Map(catalog.map(game => [game.id, searchText(game.name)]));

function reportButton(game, offer) {
  const button = element("button", "report-link", "Price report ›");
  button.type = "button";
  button.setAttribute("aria-label", `Price report for ${game.name} at ${offer.store}`);
  button.setAttribute("aria-haspopup", "dialog");
  button.addEventListener("click", () => openReport(game, offer));
  return button;
}

function picture(game, lazy = false) {
  const img = element("img", "landscape");
  img.alt = "";
  img.width = 486;
  img.height = 174;
  if (lazy) img.loading = "lazy";
  img.src = landscape(game);
  return img;
}

function feature(game, lead) {
  const offer = quoteFor(game);
  const verdict = priceVerdict(game, offer);
  const tile = element("article", lead ? "pick lead" : "pick brief");
  const copy = element("div", "pick-copy");
  const source = element("p", "pick-source");
  source.append(externalLink(`${offer.store} ↗`, offer.url), " · ", timeElement(offer.at));
  copy.append(element("span", `signal ${verdict.tone}`, verdict.label),
    element("h2", "", game.name), priceLine(offer));
  const proof = element("div", "pick-proof");
  proof.append(element("span", "", verdict.note), reportButton(game, offer));
  copy.append(source, proof);
  tile.append(picture(game), copy);
  return tile;
}

function updateSaveButton(button, game) {
  const active = saved.has(game.id);
  button.textContent = active ? "★" : "☆";
  button.setAttribute("aria-label", `${active ? "Remove" : "Save"} ${game.name}${active ? " from saved games" : ""}`);
  button.title = active ? "Remove from saved games" : "Save game";
  button.setAttribute("aria-pressed", String(active));
}

function toggleSaved(game, button) {
  if (saved.has(game.id)) saved.delete(game.id);
  else saved.add(game.id);
  try {
    localStorage.setItem(savedKey, JSON.stringify([...saved]));
  } catch {
    document.querySelector("#storage-note").textContent = "Browser storage is unavailable. Saved games will last for this visit.";
  }
  document.querySelector("#saved-count").textContent = saved.size;
  if (savedOnly) {
    showMatches();
    (ledger.querySelector(".save") || document.querySelector("#saved-tab")).focus();
  } else {
    updateSaveButton(button, game);
  }
}

function gameRow(game, offer) {
  const row = element("li", "game-row");
  row.dataset.game = game.id;
  const identity = element("div", "identity");
  const label = element("div");
  label.append(element("small", "genre", game.category), element("h3", "", game.name));
  identity.append(picture(game, true), label);
  const seller = element("div", "row-seller");
  seller.append(externalLink(`${offer.store} ↗`, offer.url, "seller-name"), timeElement(offer.at));
  const verdict = priceVerdict(game, offer);
  const evidence = element("div", "row-evidence");
  evidence.append(element("strong", `signal ${verdict.tone}`, verdict.label),
    element("small", "", verdict.note), reportButton(game, offer));
  const save = element("button", "save");
  save.type = "button";
  updateSaveButton(save, game);
  save.addEventListener("click", () => toggleSaved(game, save));
  row.append(identity, seller, priceLine(offer), evidence, save);
  return row;
}

function deskRank(id) {
  const rank = deskOrder.indexOf(id);
  return rank < 0 ? deskOrder.length : rank;
}

function compareRows(a, b) {
  let difference = 0;
  if (order.value === "desk") difference = deskRank(a.game.id) - deskRank(b.game.id);
  if (order.value === "price") difference = a.offer.price - b.offer.price;
  if (order.value === "discount") difference = percentOff(b.offer) - percentOff(a.offer) || a.offer.price - b.offer.price;
  return difference || collator.compare(a.game.name, b.game.name) || a.game.id - b.game.id;
}

function showMatches() {
  const words = searchText(query.value).split(" ").filter(Boolean);
  const hasFilters = Boolean(query.value || category.value || store.value || Number(discount.value));
  const matches = [];
  for (const game of catalog) {
    if (savedOnly && !saved.has(game.id)) continue;
    if (category.value && game.category !== category.value) continue;
    if (!words.every(word => searchable.get(game.id).includes(word))) continue;
    const offer = quoteFor(game, store.value);
    if (offer && percentOff(offer) >= Number(discount.value)) matches.push({ game, offer });
  }
  matches.sort(compareRows);
  ledger.replaceChildren(...matches.map(({ game, offer }) => gameRow(game, offer)));
  // Keep the current control under the pointer when filtering; the picks sit above it.
  const finderTop = finder.getBoundingClientRect().top;
  const wasScrolled = window.scrollY > 0 && finderTop <= 80;
  picks.hidden = savedOnly || hasFilters || order.value !== "desk";
  if (wasScrolled) window.scrollBy(0, finder.getBoundingClientRect().top - finderTop);
  clear.hidden = !hasFilters;
  document.querySelector("#finder-title").textContent = savedOnly ? "Your saved games" : "Browse the index";
  document.querySelector("#saved-count").textContent = saved.size;
  document.querySelector("#saved-tab").setAttribute("aria-pressed", String(savedOnly));
  document.querySelector("#index-tab").setAttribute("aria-pressed", String(!savedOnly));
  const basis = store.value ? `${store.value} quotes` : "Lowest checked quote per game";
  const count = matches.length === 1 ? "1 game" : `${matches.length} games`;
  document.querySelector("#count").textContent = `${count} · ${basis}`;
  const empty = document.querySelector("#empty");
  empty.hidden = matches.length > 0;
  empty.textContent = savedOnly && !saved.size
    ? "Your saved list is empty. Use the star beside a game in the index to keep it here."
    : "No games match these filters. Try another title or clear your filters.";
}

function switchCollection(onlySaved) {
  if (savedOnly !== onlySaved) {
    savedOnly = onlySaved;
    form.reset();
    order.value = "desk";
  }
  showMatches();
}

for (const name of [...new Set(catalog.map(game => game.category))].sort()) category.add(new Option(name, name));
for (const shop of shops) store.add(new Option(shop, shop));
document.querySelector("#games-total").textContent = catalog.length;
document.querySelector("#quotes-total").textContent = catalog.reduce((sum, game) => sum + game.offers.length, 0);
picks.append(feature(byId.get(1091500), true), feature(byId.get(1607680), false), feature(byId.get(1145360), false));
form.addEventListener("submit", event => event.preventDefault());
form.addEventListener("input", showMatches);
order.addEventListener("change", showMatches);
clear.addEventListener("click", () => {
  form.reset();
  showMatches();
  query.focus();
});
document.querySelector("#index-tab").addEventListener("click", () => switchCollection(false));
document.querySelector("#saved-tab").addEventListener("click", () => switchCollection(true));
window.addEventListener("storage", event => {
  if (event.key === savedKey || event.key === null) {
    saved = readSaved();
    showMatches();
  }
});
showMatches();
