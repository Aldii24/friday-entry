const el = (id) => document.getElementById(id);
const report = el('report');
const preferences = {
  get(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem('dropframe.' + key)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem('dropframe.' + key, JSON.stringify(value));
    } catch {}
  },
};
const remembered = preferences.get('saved', []);
const savedGames = new Set(
  Array.isArray(remembered) ? remembered.filter((id) => gameById.has(id)) : [],
);
let layout = preferences.get('layout', 'cards') === 'list' ? 'list' : 'cards';
let shown = 12,
  pick = 0,
  activeReport = null,
  guideOpen = false,
  pendingFocus = null;
const filters = {
  q: '',
  category: '',
  store: '',
  discount: '',
  order: '',
  quick: '',
  saved: false,
};

for (const [id, values] of [
  ['category', [...new Set(GAMES.map((g) => g.category))].sort()],
  ['store', STORE_NAMES],
]) {
  for (const value of values) el(id).add(new Option(value, value));
}
for (const tag of document.querySelectorAll('[data-icon]')) tag.innerHTML = icon(tag.dataset.icon);

function syncAddress(push = false) {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries({ ...filters, game: activeReport, guide: guideOpen })) {
    if (value) url.searchParams.set(key, value === true ? '1' : String(value));
    else url.searchParams.delete(key);
  }
  try {
    history[push ? 'pushState' : 'replaceState'](
      { dropframeReport: push || Boolean(report.open && history.state?.dropframeReport) },
      '',
      url,
    );
  } catch {}
}
function renderResults() {
  const hits = findMatchingDeals(filters, savedGames);
  const totalOffers = GAMES.reduce(
    (count, g) => count + g.offers.filter((o) => o.price < o.base).length,
    0,
  );
  el('edition-counts').innerHTML =
    `<strong>${GAMES.length}</strong> games <i>/</i> <strong>${totalOffers}</strong> offers <i>/</i> <strong>${STORE_NAMES.length}</strong> stores`;
  el('index-heading').innerHTML = filters.saved
    ? 'Saved games<span>.</span>'
    : 'The deal index<span>.</span>';
  el('spotlight').hidden =
    filters.saved ||
    Boolean(filters.q || filters.category || filters.store || filters.discount || filters.quick);
  el('saved-count').textContent = savedGames.size;
  for (const [id, selected] of [
    ['browse', !filters.saved],
    ['saved', filters.saved],
  ]) {
    if (selected) el(id).setAttribute('aria-current', 'page');
    else el(id).removeAttribute('aria-current');
  }
  el('result-count').textContent =
    `${hits.length} ${hits.length === 1 ? 'game' : 'games'}${filters.saved ? ' saved' : ''} found`;
  el('reset').hidden = !['q', 'category', 'store', 'discount', 'quick', 'order'].some(
    (k) => filters[k],
  );
  el('query').value = filters.q;
  for (const id of ['category', 'store', 'discount', 'order']) el(id).value = filters[id];
  for (const button of el('quick').querySelectorAll('button'))
    button.setAttribute('aria-pressed', String(button.dataset.quick === filters.quick));
  for (const id of ['cards', 'list']) el(id).setAttribute('aria-pressed', String(layout === id));
  el('results').classList.toggle('is-list', layout === 'list');
  if (hits.length) {
    const headings =
      layout === 'list'
        ? '<div class="table-head"><span>Game / category</span><span>Store / checked</span><span>Sale / usual</span><span>Cut</span><span>Price signal</span><span></span></div>'
        : '';
    el('results').innerHTML =
      headings +
      hits
        .slice(0, shown)
        .map((hit) => (layout === 'list' ? dealRow : dealCard)(hit, savedGames))
        .join('');
  } else {
    const emptySaved = filters.saved && savedGames.size === 0;
    el('results').innerHTML =
      `<div class="empty"><span>${icon(emptySaved ? 'bookmark' : 'search')}</span><h2>${emptySaved ? 'Your saved shelf is empty.' : 'No matching games.'}</h2><p>${emptySaved ? 'Use the bookmark on a game to keep its price report here.' : 'Try a different search or clear the active filters.'}</p><button data-empty>${emptySaved ? 'Browse deals' : 'Clear filters'}</button></div>`;
  }
  el('more').hidden = hits.length <= shown;
  el('more').textContent = `Show ${Math.min(12, hits.length - shown)} more games ↓`;
}
function showSpotlight() {
  el('spotlight').innerHTML = spotlightMarkup(pick);
}
function updateFilters(change, write = true) {
  Object.assign(filters, change);
  shown = 12;
  renderResults();
  if (write) syncAddress();
}
function clearFilters(saved = filters.saved) {
  updateFilters({ q: '', category: '', store: '', discount: '', order: '', quick: '', saved });
}

function paintDialog() {
  if (!activeReport && !guideOpen) {
    if (report.open) report.close();
    document.body.classList.remove('dialog-open');
    return;
  }
  el('report-body').innerHTML = guideOpen
    ? guideMarkup()
    : reportFor(gameById.get(activeReport), savedGames);
  report.classList.toggle('is-guide', guideOpen);
  if (!report.open) {
    pendingFocus = document.activeElement;
    report.showModal();
  }
  document.body.classList.add('dialog-open');
  report.scrollTop = 0;
  report.querySelector('[data-close]').focus({ preventScroll: true });
}
function openReport(id = null) {
  activeReport = id;
  guideOpen = id === null;
  syncAddress(true);
  paintDialog();
}
function closeReport() {
  if (history.state?.dropframeReport) {
    history.back();
    return;
  }
  activeReport = null;
  guideOpen = false;
  syncAddress();
  paintDialog();
}
function readAddress() {
  const query = new URL(location.href).searchParams;
  filters.q = query.get('q') ?? '';
  for (const key of ['store', 'category', 'discount', 'order']) {
    const value = query.get(key);
    filters[key] = [...el(key).options].some((o) => o.value === value) ? value : '';
  }
  filters.quick = ['low', 'ten'].includes(query.get('quick')) ? query.get('quick') : '';
  filters.saved = query.get('saved') === '1';
  const id = Number(query.get('game'));
  activeReport = gameById.has(id) ? id : null;
  guideOpen = !activeReport && query.get('guide') === '1';
  renderResults();
  paintDialog();
}
function announce(message) {
  const node = el('notice');
  node.textContent = message;
  clearTimeout(announce.timer);
  announce.timer = setTimeout(() => (node.textContent = ''), 1800);
}
function toggleSaved(id, trigger) {
  const had = savedGames.delete(id);
  if (!had) savedGames.add(id);
  preferences.set('saved', [...savedGames]);
  renderResults();
  if (report.open && activeReport) {
    trigger.setAttribute('aria-pressed', String(!had));
    trigger.innerHTML = icon('bookmark') + (had ? ' Save game' : ' Saved');
  } else {
    const replacement = el('results').querySelector(`[data-save="${id}"]`);
    (replacement || el('saved')).focus({ preventScroll: true });
  }
  announce(had ? 'Removed from saved games' : 'Game saved');
}

el('filter-form').addEventListener('submit', (event) => event.preventDefault());
el('query').addEventListener('input', (event) => updateFilters({ q: event.target.value }));
for (const id of ['store', 'category', 'discount', 'order'])
  el(id).addEventListener('change', () => updateFilters({ [id]: el(id).value }));
document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const data = button.dataset;
  if (data.report) return openReport(Number(data.report));
  if (data.save) return toggleSaved(Number(data.save), button);
  if ('close' in data) return closeReport();
  if ('quick' in data)
    return updateFilters({ quick: filters.quick === data.quick ? '' : data.quick });
  if ('empty' in data) return clearFilters(filters.saved && savedGames.size > 0);
  switch (button.id) {
    case 'reset':
      clearFilters();
      break;
    case 'browse':
      clearFilters(false);
      break;
    case 'saved':
      clearFilters(true);
      break;
    case 'footer-guide':
    case 'guide':
      openReport();
      break;
    case 'prev-pick':
    case 'next-pick':
      pick =
        (pick + (button.id === 'next-pick' ? 1 : -1) + spotlightIds.length) % spotlightIds.length;
      showSpotlight();
      el(button.id).focus({ preventScroll: true });
      break;
    case 'list':
    case 'cards':
      layout = button.id;
      preferences.set('layout', layout);
      renderResults();
      break;
    case 'more': {
      const first = shown;
      shown += 12;
      renderResults();
      el('results')
        .querySelectorAll('article')
        [first]?.querySelector('[data-report]')
        ?.focus({ preventScroll: true });
      break;
    }
  }
});
for (const home of document.querySelectorAll('a.brand'))
  home.addEventListener('click', (event) => {
    event.preventDefault();
    clearFilters(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
report.addEventListener('cancel', (event) => {
  event.preventDefault();
  closeReport();
});
report.addEventListener('click', (event) => {
  if (event.target !== report) return;
  const box = report.getBoundingClientRect();
  if (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  )
    closeReport();
});
report.addEventListener('close', () => {
  if (pendingFocus?.isConnected) pendingFocus.focus({ preventScroll: true });
  else if (pendingFocus?.dataset.report)
    document
      .querySelector(`[data-report="${pendingFocus.dataset.report}"]`)
      ?.focus({ preventScroll: true });
});
document.addEventListener('keydown', (event) => {
  if (
    event.key === '/' &&
    !report.open &&
    !event.ctrlKey &&
    !event.metaKey &&
    !['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target.tagName)
  ) {
    event.preventDefault();
    el('query').focus();
  }
});
window.addEventListener('popstate', readAddress);
showSpotlight();
readAddress();
