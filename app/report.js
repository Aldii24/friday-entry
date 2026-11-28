const report = document.querySelector("#report");
const reportBody = document.querySelector("#report-body");

function sellerEvidence(game, selected) {
  const section = element("section", "seller-evidence");
  section.append(element("h3", "", "Checked sellers"));
  const quotes = [...game.offers].sort((a, b) => a.price - b.price);
  const cheapest = quotes[0].price;
  for (const offer of quotes) {
    const row = element("div", "quote");
    const source = element("div", "quote-source");
    source.append(externalLink(`${offer.store} ↗`, offer.url, "seller-name"));
    const kind = offer.steamKey ? "Steam key" : "Store listing";
    const relation = offer.price === cheapest ? "Lowest checked" : `${money(offer.price - cheapest)} more`;
    source.append(element("small", "", `${kind} · ${relation}`));
    if (offer === selected) row.classList.add("selected-quote");
    const receipt = element("div", "receipt");
    receipt.append(timeElement(offer.at));
    if (offer.source !== offer.url) {
      receipt.append(externalLink("Store response ↗", offer.source));
    }
    if (offer.until) receipt.append(element("small", "", `Listed end ${checkedAt(offer.until)}`));
    row.append(source, priceLine(offer), receipt);
    section.append(row);
  }
  const absent = shops.filter(store => !quotes.some(offer => offer.store === store));
  if (absent.length) section.append(element("p", "footnote", `No quote collected from ${absent.join(", ")}.`));
  return section;
}

function historyPanel(game, offer) {
  const section = element("section", "history-panel");
  section.append(element("h3", "", "US price history"));
  const history = game.history;
  if (!history) {
    section.append(element("p", "history-note", game.historyNote),
      element("p", "", `This check compares ${salePrice(offer)} with ${offer.store}’s regular ${money(offer.base)}.`));
    return section;
  }
  const summary = element("p", "history-total");
  summary.append(element("strong", "", money(history.low)), " tracked low");
  section.append(summary, element("p", "footnote", `Recorded ${utcDate.format(new Date(history.date))} across tracked US sellers.`));
  const months = element("ul", "months");
  months.setAttribute("aria-label", "Monthly US low prices, June through November 2026");
  const maximum = Math.max(1, ...history.months.filter(value => value !== null));
  history.months.forEach((value, index) => {
    const month = element("li", value === null ? "missing" : "");
    const column = element("div", "bar-well");
    column.setAttribute("aria-hidden", "true");
    if (value !== null) {
      const bar = element("i");
      bar.style.height = `${Math.max(4, 100 * value / maximum)}%`;
      column.append(bar);
    }
    month.append(element("b", "", value === null ? "—" : money(value)), column, element("span", "", trackedMonths[index]));
    if (value === null) month.setAttribute("aria-label", `${trackedMonths[index]}: no observation`);
    months.append(month);
  });
  section.append(months, element("p", "footnote", "Monthly lows, June–November 2026. November runs through this snapshot."));
  if (history.months.includes(null)) section.append(element("p", "footnote", "A dash means no observation in that month."));
  section.append(externalLink("IsThereAnyDeal history ↗", history.url, "history-source"));
  return section;
}

function openReport(game, offer) {
  const lead = element("header", "report-lead");
  lead.append(element("p", "kicker", `${game.category} / ${offer.store}`));
  const title = element("h2", "", game.name);
  title.id = "report-title";
  lead.append(title, priceLine(offer));
  const verdict = priceVerdict(game, offer);
  const read = element("div", "report-verdict");
  read.append(element("strong", `signal ${verdict.tone}`, verdict.label), element("span", "", verdict.note));
  lead.append(read);
  const evidence = element("div", "report-columns");
  evidence.append(sellerEvidence(game, offer), historyPanel(game, offer));
  reportBody.replaceChildren(lead, evidence);
  report.showModal();
  report.scrollTop = 0;
}

document.querySelector("#close-report").addEventListener("click", () => report.close());
report.addEventListener("click", event => {
  if (event.target !== report) return;
  const box = report.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
    report.close();
  }
});
