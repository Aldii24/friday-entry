const STORE_NAMES = ['Steam', 'GOG', 'Epic', 'WinGameStore'];
const STORE_URLS = [
  'https://store.steampowered.com/app/',
  'https://www.gog.com/en/game/',
  'https://store.epicgames.com/en-US/p/',
  'https://www.wingamestore.com/product/',
];
const GAMES = PRICE_SNAPSHOT.map(([id, name, category, slug, history, readings]) => ({
  id,
  name,
  category,
  slug,
  history,
  offers: readings
    .map(([store, price, base, path, checked, until, steamKey]) => ({
      store: STORE_NAMES[store],
      price,
      base,
      checked,
      until,
      steamKey,
      url: STORE_URLS[store] + path + (store === 0 ? '?cc=us' : ''),
      cut: Math.round((100 * (base - price)) / base),
    }))
    .sort(
      (a, b) => a.price - b.price || STORE_NAMES.indexOf(a.store) - STORE_NAMES.indexOf(b.store),
    ),
}));
const gameById = new Map(GAMES.map((game) => [game.id, game]));
const money = (cents) => '$' + (cents / 100).toFixed(2);
const salePrice = (cents) => (cents === 0 ? 'Free' : money(cents));

function priceVerdict(game, offer) {
  const history = game.history;
  if (offer.price === 0)
    return {
      level: 0,
      tone: 'low',
      label: 'Free to keep',
      evidence: offer.until
        ? 'Claim by ' +
          new Intl.DateTimeFormat('en-US', {
            month: 'short',
            day: 'numeric',
            timeZone: 'UTC',
          }).format(new Date(offer.until))
        : 'Claim at ' + offer.store,
    };
  if (!history)
    return { level: 4, tone: 'info', label: 'Store-checked', evidence: 'History unavailable' };
  const difference = offer.price - history[0];
  if (difference < 0)
    return {
      level: 0,
      tone: 'low',
      label: 'Below tracked low',
      evidence: money(-difference) + ' below record',
    };
  if (difference === 0) {
    const repeatMonths = history[2].filter((value) => value === history[0]).length;
    const isNew = history[1] >= '2026-11-26';
    const label = isNew ? 'Fresh tracked low' : repeatMonths >= 3 ? 'Recurring low' : 'Matches low';
    return {
      level: isNew ? 0 : 1,
      tone: 'low',
      label,
      evidence: 'Tracked low ' + money(history[0]),
    };
  }
  if (history[0] > 0 && difference <= Math.round(history[0] * 0.15))
    return {
      level: 2,
      tone: 'near',
      label: 'Near low',
      evidence: money(difference) + ' above low',
    };
  return {
    level: 3,
    tone: 'wait',
    label: 'Seen lower',
    evidence: 'Tracked low ' + money(history[0]),
  };
}

function findMatchingDeals(filters, saved) {
  const tokens = filters.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const hits = [];
  for (const game of GAMES) {
    if (filters.saved && !saved.has(game.id)) continue;
    if (filters.category && game.category !== filters.category) continue;
    const offer = game.offers.find(
      (o) =>
        o.price < o.base &&
        (!filters.store || o.store === filters.store) &&
        o.cut >= Number(filters.discount) &&
        tokens.every((word) =>
          (game.name + ' ' + game.category + ' ' + o.store).toLowerCase().includes(word),
        ),
    );
    if (!offer) continue;
    const verdict = priceVerdict(game, offer);
    if (filters.quick === 'low' && (!game.history || offer.price > game.history[0])) continue;
    if (filters.quick === 'ten' && offer.price >= 1000) continue;
    hits.push({ game, offer, verdict });
  }
  return hits.sort((a, b) => {
    const alpha = () => a.game.name.localeCompare(b.game.name, 'en');
    if (filters.order === 'name') return alpha();
    if (filters.order === 'cut')
      return b.offer.cut - a.offer.cut || a.offer.price - b.offer.price || alpha();
    if (filters.order === 'price')
      return a.offer.price - b.offer.price || b.offer.cut - a.offer.cut || alpha();
    return (
      a.verdict.level - b.verdict.level ||
      b.offer.cut - a.offer.cut ||
      b.game.offers.length - a.game.offers.length ||
      a.offer.price - b.offer.price ||
      alpha()
    );
  });
}

const ART_FOR_GAME = {
  1238060: 'drift',
  2060130: 'cutter',
  35140: 'night-ward',
  200260: 'viaduct',
  208650: 'clocktower',
  209000: 'snowline',
  976730: 'orbital',
  1091500: 'afterglow',
  1174180: 'red-mesa',
  3480: 'bumpers',
  233150: 'flypast',
  1145360: 'embers',
  1145350: 'embers',
  1607680: 'tether',
  1593500: 'fjord',
  504230: 'alpine',
  1931770: 'copper',
};
function coverArt(game) {
  const genre = {
    Horror: 'moonrise',
    RPG: 'underworld',
    Puzzle: 'fjord',
    Adventure: 'red-mesa',
    Platformer: 'alpine',
    Strategy: 'copper',
    Simulation: 'woodland',
    Action: 'afterglow',
    Casual: 'woodland',
  };
  return 'art/' + (ART_FOR_GAME[game.id] || genre[game.category] || 'fjord') + '.png';
}
