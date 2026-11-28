const escapeHTML = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const glyphs = {
  search: '<circle cx="10" cy="10" r="6.3"/><path d="m15 15 5 5"/>',
  bookmark: '<path d="M6.5 3.5h11v17L12 17l-5.5 3.5z"/>',
  grid: '<path d="M3.5 3.5h6v6h-6zm11 0h6v6h-6zm-11 11h6v6h-6zm11 0h6v6h-6z"/>',
  list: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1"/>',
  sort: '<path d="M3 5h17M3 12h12M3 19h6"/>',
  low: '<path d="m3 6 6 6 4-4 7 9M14 17h6v-6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v6l3 2"/>',
  check: '<path d="m4 12 5 5 11-11"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  prev: '<path d="m15 5-7 7 7 7"/>',
  external: '<path d="M6 18 18 6M6 6h12v12"/>',
  right: '<path d="M3 12h16m-7-7 7 7-7 7"/>',
  cross: '<path d="m5 5 14 14M19 5 5 19"/>',
  compare: '<path d="M4 20V9h3v11zm7 0V4h3v16zm7 0v-7h3v7z"/>',
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" class="ico" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name] || ''}</svg>`;
}
function storeLink(offer, text = offer.store, css = 'store-link') {
  return `<a class="${css}" href="${escapeHTML(offer.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(text)} ${icon('external')}</a>`;
}
function saveButton(game, saved) {
  const on = saved.has(game.id);
  return `<button class="save-btn ${on ? 'is-saved' : ''}" data-save="${game.id}" aria-label="${on ? 'Remove' : 'Save'} ${escapeHTML(game.name)}${on ? ' from saved' : ''}" aria-pressed="${on}">${icon('bookmark')}</button>`;
}
function chip(verdict) {
  return `<span class="verdict ${verdict.tone}"><i></i>${verdict.label}</span>`;
}
function priceLine(offer) {
  return `<span class="now">${salePrice(offer.price)}</span><del>${money(offer.base)}</del><span class="percent">−${offer.cut}%</span>`;
}
function dealCard({ game, offer, verdict }, saved) {
  const title = escapeHTML(game.name);
  return `<article class="deal-card">
    <div class="card-art"><button class="art-report" data-report="${game.id}" aria-label="Inspect ${title}"><img src="${coverArt(game)}" alt="" loading="lazy"></button><span class="genre-tag">${escapeHTML(game.category)}</span>${saveButton(game, saved)}</div>
    <div class="card-copy"><div class="card-heading"><h2><button data-report="${game.id}">${title}</button></h2></div>
    <div class="prices">${priceLine(offer)}</div>
    <div class="assessment">${chip(verdict)} <span>${verdict.evidence}</span></div></div>
    <div class="card-foot"><div>${storeLink(offer)}<small>28 Nov · ${offer.checked} UTC</small></div>
    <button class="inspect" data-report="${game.id}" aria-label="Price report for ${title}">${icon('compare')} ${game.offers.length > 1 ? 'Compare ' + game.offers.length : 'Report'}</button></div></article>`;
}
function dealRow({ game, offer, verdict }, saved) {
  return `<article class="deal-row"><button class="row-name" data-report="${game.id}"><img src="${coverArt(game)}" alt="" loading="lazy"><span><b>${escapeHTML(game.name)}</b><small>${game.category}</small></span></button>
    <div class="row-store">${storeLink(offer)}<small>28 Nov · ${offer.checked} UTC</small></div><div class="row-price"><strong>${salePrice(offer.price)}</strong> <del>${money(offer.base)}</del></div>
    <span class="percent">−${offer.cut}%</span><button class="row-verdict" data-report="${game.id}">${chip(verdict)}<small>${verdict.evidence}</small></button>${saveButton(game, saved)}</article>`;
}
const spotlightIds = [1091500, 1607680, 1174180].filter((id) => gameById.has(id));
function spotlightMarkup(index) {
  const game = gameById.get(spotlightIds[index]);
  const offer = game.offers[0],
    verdict = priceVerdict(game, offer);
  const peers = game.offers
    .filter((o) => o.price === offer.price && o.store !== offer.store)
    .map((o) => o.store);
  const months = game.history?.[2].filter((v) => v === offer.price).length || 0;
  const proof =
    verdict.label === 'Recurring low'
      ? 'At this price in ' + months + ' of 6 months'
      : peers.length
        ? 'Price matched by ' + peers.join(' and ')
        : verdict.evidence;
  return `<div class="hero-art"><img src="${coverArt(game)}" alt=""></div><div class="hero-shadow"></div>
    <div class="feature-copy"><div class="feature-label"><span></span> BLACK FRIDAY SPOTLIGHT</div>
    <h2>${escapeHTML(game.name)}</h2><div class="hero-money">${priceLine(offer)}</div>
    <div class="feature-proof">${chip(verdict)}<span>${proof}</span></div>
    <div class="pick-actions"><button class="report-cta" data-report="${game.id}">Price report ${icon('right')}</button>
    <span>${storeLink(offer)} · 28 Nov ${offer.checked} UTC</span></div></div>
    <div class="carousel"><button id="prev-pick" aria-label="Previous spotlight">${icon('prev')}</button><span>0${index + 1} <i>/</i> 0${spotlightIds.length}</span><button id="next-pick" aria-label="Next spotlight">${icon('next')}</button></div>`;
}
