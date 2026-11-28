function readableDate(value, withTime = false) {
  const date = new Date(value.length === 10 ? value + 'T12:00:00Z' : value);
  return (
    new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
      ...(withTime ? { hour: '2-digit', minute: '2-digit', hour12: false } : {}),
    }).format(date) + (withTime ? ' UTC' : '')
  );
}
function monthlyLowBars(game) {
  if (!game.history)
    return `<p>A historical record for this edition was unavailable at the time of checking.</p>`;
  const [floor, date, months] = game.history;
  const labels = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
  const high = Math.max(...months.map((v) => v ?? 0), 1);
  return `<div class="chart-title">Monthly recorded lows <span>USD · 2026</span></div>
    <div class="bar-chart" aria-label="Lowest observed US offer by month">${months
      .map(
        (value, i) =>
          `<div class="bar-unit"><b>${value === null ? '—' : money(value)}</b><div class="track"><i style="height:${value === null ? 0 : Math.max(4, Math.round((value / high) * 100))}%" class="${i === 5 ? 'latest' : ''}"></i></div><span>${labels[i]}</span></div>`,
      )
      .join('')}</div>
    <div class="history-caption"><b>Tracked low ${money(floor)}</b>${date ? ' · ' + readableDate(date) : ''}</div>`;
}
function reportFor(game, saved) {
  const offer = game.offers[0],
    verdict = priceVerdict(game, offer);
  const floor = game.history?.[0];
  let explanation =
    'The store lists this price below its regular price. Historical coverage is unavailable.';
  if (floor !== undefined) {
    const diff = offer.price - floor;
    if (diff === 0)
      explanation = `${offer.store} matches the lowest US price IsThereAnyDeal has tracked for this edition.`;
    else if (diff < 0)
      explanation = `This quote is ${money(-diff)} below the current IsThereAnyDeal record. The tracker may update later.`;
    else
      explanation = `The best price we found is ${money(diff)} above the US low of ${money(floor)} recorded by IsThereAnyDeal.`;
  }
  if (game.history && offer.price === floor) {
    const floorMonths = game.history[2].filter((value) => value === floor).length;
    if (floorMonths >= 3)
      explanation += ' That low appears in ' + floorMonths + ' of the last six monthly readings.';
  }
  return `<div class="report-banner" style="--art:url('${coverArt(game)}')"><button class="close" data-close aria-label="Close price report">${icon('cross')}</button>
    <div class="report-eyebrow">DROPFRAME / PRICE REPORT</div><h2 id="report-title">${escapeHTML(game.name)}</h2><div class="report-sub">${game.category} <span> / </span> PC <span> / </span> US EDITION PRICING</div></div>
    <div class="report-content"><div class="report-summary"><div><span class="kicker">LOWEST CHECKED OFFER</span><div class="prices">${priceLine(offer)}</div></div>${storeLink(offer, 'Open ' + offer.store, 'primary-link')}</div>
    <div class="report-grid"><section><h3>Store comparison <span>${game.offers.length}</span></h3><div class="offer-list">${game.offers.map((o) => `<div class="offer"><div>${storeLink(o)}<small>28 Nov · ${o.checked} UTC</small></div><div><strong>${salePrice(o.price)}</strong> ${o.price < o.base ? `<del>${money(o.base)}</del>` : '<small>Regular price</small>'}</div></div>`).join('')}</div>
    ${offer.until ? `<p class="condition">${icon('clock')} Offer ends ${readableDate(offer.until, true)}.</p>` : ''}
    <p class="condition">${offer.store === 'Epic' && offer.price === 0 ? 'Claim while free to keep it in your Epic library.' : offer.steamKey ? 'WinGameStore supplies a Steam key. Check regional activation at the store.' : offer.store === 'GOG' ? 'The GOG offer is for the DRM-free PC edition.' : `A ${escapeHTML(offer.store)} account may be needed for checkout.`}</p></section>
    <section><h3>Price history</h3><div class="report-assessment">${chip(verdict)}<p>${explanation}</p></div>${monthlyLowBars(game)}
    ${game.slug ? `<a class="source" target="_blank" rel="noopener noreferrer" href="https://isthereanydeal.com/game/${escapeHTML(game.slug)}/history/">IsThereAnyDeal · US history ${icon('external')}</a>` : ''}</section></div>
    <div class="report-bottom"><span>Checked 28 November 2026 · US dollars before tax</span><button class="text-save" data-save="${game.id}" aria-pressed="${saved.has(game.id)}">${icon('bookmark')} ${saved.has(game.id) ? 'Saved' : 'Save game'}</button></div></div>`;
}
function guideMarkup() {
  return `<div class="guide-head"><button class="close" data-close aria-label="Close price guide">${icon('cross')}</button><div class="kicker">DROPFRAME / FIELD NOTES</div><h2 id="report-title">Reading the prices<span>.</span></h2></div>
    <div class="guide-copy"><h3>What was checked</h3><p>Each quote comes from a US storefront listing checked on November 28, 2026. Open the store link in any report to check availability and the current checkout price. Prices are in USD before tax. Discounts use that store’s displayed regular price, rounded to the nearest percent.</p>
    <h3>What the signals mean</h3><dl>
    <dt>Free to keep</dt><dd>The store offers a normally paid game for $0 during its claim period.</dd>
    <dt>Matches low / Below tracked low</dt><dd>The price equals or beats IsThereAnyDeal’s recorded US low for the matching Steam game ID.</dd>
    <dt>Recurring low / Fresh tracked low</dt><dd>A recurring low appears in at least three of the six monthly readings. A fresh tracked low first appears in the US history series during this Black Friday weekend, from November 26.</dd>
    <dt>Near low</dt><dd>The price is above the tracked low and within 15% of it.</dd>
    <dt>Seen lower</dt><dd>The gap is larger, or the game was previously free.</dd>
    <dt>Store-checked</dt><dd>We have a sale price and a regular price from the store, with no historical benchmark available.</dd></dl>
    <h3>Comparing editions</h3><p>The index shows one game per result. Open its report for the checked storefronts, including regular-price alternatives. The featured price and verdict in a filtered result reflect that store. Best value sorts by evidence first, then by discount and store coverage.</p>
    <h3>Reading the chart</h3><p>Each bar is the lowest US quote observed in that month’s tracker series. A dash marks a month without an observation. The November bar runs through the check date. A repeat low can recur across several sales.</p></div>`;
}
