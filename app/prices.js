const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const shops = ["Steam", "GOG", "Epic", "WinGameStore"];
const trackedMonths = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
const utcDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});
const utcTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC",
});

function money(cents) {
  return usd.format(cents / 100);
}

function salePrice(offer) {
  return offer.price === 0 ? "Free" : money(offer.price);
}

function percentOff(offer) {
  return Math.round(100 * (offer.base - offer.price) / offer.base);
}

function checkedAt(value) {
  return utcTime.format(new Date(value)) + " UTC";
}

function quoteFor(game, store) {
  if (store) return game.offers.find(offer => offer.store === store);
  return game.offers.reduce((best, offer) => offer.price < best.price ? offer : best);
}

function priceVerdict(game, offer) {
  const history = game.history;
  if (offer.price === offer.base) {
    return { label: "Full-price quote", note: "The seller lists the same current and regular price.", tone: "neutral" };
  }
  if (offer.price === 0) {
    const note = offer.until ? `Claim window ends ${checkedAt(offer.until)}.` : `Save ${money(offer.base)} at ${offer.store}.`;
    return { label: "Free to claim", note, tone: "low" };
  }
  if (!history) {
    return { label: "Store markdown", note: `Save ${money(offer.base - offer.price)} against this seller’s regular price.`, tone: "neutral" };
  }
  if (offer.price === history.low) {
    return { label: "Matches tracked low", note: `${money(history.low)} recorded ${utcDate.format(new Date(history.date))}.`, tone: "low" };
  }
  if (history.low === 0) {
    return { label: "Previously free", note: `US tracker recorded $0 on ${utcDate.format(new Date(history.date))}.`, tone: "watch" };
  }
  const gap = offer.price - history.low;
  if (gap < 0) {
    return { label: "Below tracked low", note: `${money(-gap)} below the tracker’s US snapshot.`, tone: "low" };
  }
  return {
    label: gap * 10 <= history.low ? "Near tracked low" : "Has been cheaper",
    note: `${money(gap)} above the ${money(history.low)} tracked low.`,
    tone: gap * 10 <= history.low ? "near" : "watch",
  };
}

// Dropframe's original landscape plates are editorial illustrations.
const platesByGame = new Map([
  [1091500, "afterglow"], [1607680, "tether"], [1145360, "underworld"], [1145350, "embers"],
  [1222140, "viaduct"], [289070, "copper"], [2947440, "night-ward"], [3480, "bumpers"],
  [264710, "fjord"], [753640, "orbital"], [1174180, "red-mesa"],
  [17470, "drift"], [4078430, "flypast"], [1172620, "cutter"], [22380, "red-mesa"],
  [2215430, "woodland"], [1931770, "clocktower"], [504230, "alpine"], [1250410, "flypast"],
]);
const platesByCategory = {
  Action: ["afterglow", "flypast", "viaduct"], RPG: ["copper", "woodland", "red-mesa"],
  Adventure: ["cutter", "fjord", "orbital"], Platformer: ["alpine", "tether"],
  Horror: ["night-ward", "snowline"], Strategy: ["clocktower", "copper"],
  Simulation: ["drift", "woodland"], Puzzle: ["moonrise", "bumpers"], Casual: ["bumpers"], Racing: ["flypast"],
};

function landscape(game) {
  const group = platesByCategory[game.category] || ["moonrise"];
  return `art/${platesByGame.get(game.id) || group[game.id % group.length]}.png`;
}

function element(tag, classes, text) {
  const node = document.createElement(tag);
  if (classes) node.className = classes;
  if (text !== undefined) node.textContent = text;
  return node;
}

function externalLink(text, url, classes) {
  const link = element("a", classes, text);
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

function timeElement(value) {
  const time = element("time", "", `Checked ${checkedAt(value)}`);
  time.dateTime = value;
  return time;
}

function priceLine(offer) {
  const line = element("div", "price-line");
  line.append(element("strong", "current", salePrice(offer)));
  if (offer.price < offer.base) {
    const usual = element("s", "", money(offer.base));
    usual.setAttribute("aria-label", `Regular price ${money(offer.base)} at ${offer.store}`);
    line.append(usual, element("span", "discount", `−${percentOff(offer)}%`));
  } else {
    line.append(element("span", "regular", "Regular price"));
  }
  return line;
}
