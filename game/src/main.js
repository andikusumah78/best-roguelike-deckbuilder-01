// main.js — Saltcinder Atlas: run state, screens and input.
// A roguelike deckbuilder: chart a branching map of rooms, fight with a
// hand of cards against telegraphed intents, grow the deck, end the run
// at the Drowned Cartographer — or be erased trying.

import { CARD_POOL, ENCOUNTERS, ELITE_ENCOUNTERS, POTIONS, RELICS,
  cardById, rewardChoices, starterDeck } from "./cards.js";
import { generateMap, makeRng, nodeById, shuffle } from "./map.js";
import { cardCost, endPlayerTurn, playCard, startCombat, usePotion } from "./combat.js";
import { cardEl, el, foeEl, heroEl, mapEl, topBarEl } from "./render.js";
import { isMuted, setMuted, sfx } from "./audio.js";

const app = document.getElementById("app");
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");

const state = {
  screen: "title", seed: 1, rng: makeRng(1), map: null,
  currentId: null, visited: [], hp: 72, maxHp: 72, gold: 99,
  deck: [], relics: [], potions: [], combat: null,
  selected: -1, battlesWon: 0, startedAt: 0, overlay: null, toast: "",
  floorLabel: "—",
  openNodeIds() {
    if (this.currentId == null) return this.map ? this.map.startIds : [];
    return nodeById(this.map, this.currentId).next;
  },
};

function newRun(seed) {
  state.seed = seed;
  state.rng = makeRng(seed);
  state.map = generateMap(seed);
  state.currentId = null;
  state.visited = [];
  state.hp = state.maxHp = 72;
  state.gold = 99;
  state.deck = starterDeck();
  state.relics = [];
  state.potions = [POTIONS[1]];
  state.combat = null;
  state.selected = -1;
  state.battlesWon = 0;
  state.startedAt = Date.now();
  state.floorLabel = "Start";
  state.screen = "map";
}

function toast(msg) {
  state.toast = msg;
  render();
  setTimeout(() => { if (state.toast === msg) { state.toast = ""; render(); } }, 2200);
}

function gainRelic(relic) {
  if (state.relics.some((r) => r.id === relic.id)) { state.gold += 60; return; }
  state.relics.push(relic);
  if (relic.id === "drownedcrown") {
    state.maxHp += 12;
    state.hp = Math.min(state.maxHp, state.hp + 12);
  }
}

function randomRelic() {
  const left = RELICS.filter((r) => !state.relics.some((x) => x.id === r.id));
  return left.length ? left[Math.floor(state.rng() * left.length)] : null;
}

function gainPotion() {
  if (state.potions.length >= 3) return null;
  const p = POTIONS[Math.floor(state.rng() * POTIONS.length)];
  state.potions.push(p);
  return p;
}

// ---------------------------------------------------------------- screens
function render() {
  app.innerHTML = "";
  if (state.screen !== "title") {
    app.appendChild(topBarEl(state, {
      muted: isMuted(),
      onDeck: () => { state.overlay = state.overlay === "deck" ? null : "deck"; render(); },
      onMap: () => { state.overlay = state.overlay === "map" ? null : "map"; render(); },
      onMute: () => { setMuted(!isMuted()); render(); },
      onPotion: (i) => drinkPotion(i),
    }));
  }
  const screen = el("div", "screen");
  app.appendChild(screen);
  ({ title: titleScreen, map: mapScreen, combat: combatScreen,
     reward: rewardScreen, rest: restScreen, shop: shopScreen,
     event: eventScreen, end: endScreen }[state.screen] || titleScreen)(screen);
  if (state.overlay === "deck") app.appendChild(deckOverlay());
  if (state.overlay === "map" && state.screen !== "map") {
    const ov = el("div", "overlay");
    ov.innerHTML = "<h2>🗺️ The Drowned Atlas</h2>";
    const holder = el("div");
    holder.style.cssText = "width:min(1100px,94vw);height:72vh;position:relative;display:flex";
    holder.appendChild(mapEl(state, () => {}));
    ov.appendChild(holder);
    const close = el("button", "ghostbtn", "Close (M / Esc)");
    close.addEventListener("click", () => { state.overlay = null; render(); });
    ov.appendChild(close);
    app.appendChild(ov);
  }
  if (state.toast) app.appendChild(el("div", "toast", state.toast));
}

function titleScreen(screen) {
  const c = el("div", "center");
  c.innerHTML =
    `<div style="font-size:64px">🧭 🃏 🐙</div>` +
    `<h1 class="title">SALTCINDER<br><em>ATLAS</em></h1>` +
    `<p class="tagline">The sea ate the coastline and something down there is redrawing the world. ` +
    `Sail a branching chart of <b>battles, elites, rests, shops and strange events</b>, build a deck ` +
    `of tide and ember, read every enemy <b>intent</b> before it lands — and end the run at the ` +
    `<b>Drowned Cartographer</b>.</p>`;
  const start = el("button", "bigbtn", "⛵ Set Sail — New Run");
  start.addEventListener("click", () => { sfx.horn(); newRun((Math.random() * 1e9) | 0); render(); });
  const daily = el("button", "ghostbtn", "🗓️ Seeded Run #41207");
  daily.addEventListener("click", () => { sfx.horn(); newRun(41207); render(); });
  c.append(start, daily);
  c.appendChild(el("div", "keys",
    `<b>Click</b> a card, then a glowing enemy · <b>1–9</b> play card · <b>Enter</b> end turn · ` +
    `<b>D</b> deck · <b>M</b> map · <b>Esc</b> close<br>` +
    `🃏 Deck &nbsp; ✋ Hand &nbsp; 🔥 Energy &nbsp; ⚔️ Enemy intents &nbsp; 🗺️ Map of rooms — a complete run, start to boss.`));
  screen.appendChild(c);
}

function mapScreen(screen) {
  screen.appendChild(mapEl(state, enterNode));
}

function enterNode(node) {
  state.currentId = node.id;
  state.visited.push(node.id);
  state.floorLabel = node.kind === "boss" ? "BOSS" : `${node.floor + 1} / 10`;
  sfx.card();
  if (node.kind === "battle" || node.kind === "elite" || node.kind === "boss") {
    const pool = node.kind === "boss" ? [["leviathan"]]
      : node.kind === "elite" ? ELITE_ENCOUNTERS : ENCOUNTERS;
    const foes = pool[Math.floor(state.rng() * pool.length)];
    state.combatKind = node.kind;
    startCombat(state, foes, node.floor + 1);
    state.screen = "combat";
    if (node.kind === "boss") sfx.horn();
  } else {
    node.done = true;
    state.screen = node.kind; // rest | shop | event
    if (node.kind === "shop") rollShop();
    if (node.kind === "event") rollEvent();
  }
  render();
}

function combatScreen(screen) {
  const c = state.combat;
  const arena = el("div", "arena");
  arena.id = "arena";
  const banner = el("div", "turnbanner",
    `<div class="t">${state.combatKind === "boss" ? "🐙 FINAL ROOM" :
      state.combatKind === "elite" ? "💀 ELITE BATTLE" : "⚔️ BATTLE"} · TURN ${c.turn}</div>`);
  arena.appendChild(banner);
  const lastLog = c.log.slice(-2).join(" ");
  arena.appendChild(el("div", "log", lastLog ||
    "Read the intents above each enemy, then spend your Energy wisely."));
  arena.appendChild(heroEl(state));
  const foes = el("div", "foes");
  const needsTarget = state.selected >= 0;
  c.foes.forEach((foe, i) => foes.appendChild(
    foeEl(state, foe, i, { targetable: needsTarget, onClick: (idx) => clickFoe(idx) })));
  arena.appendChild(foes);
  screen.appendChild(arena);

  const bar = el("div", "handbar");
  bar.innerHTML =
    `<div class="pile"><div class="stack">🃏</div><div class="cap">DRAW PILE</div>` +
    `<div class="cnt">${c.drawPile.length}</div></div>` +
    `<div class="energy"><div class="orb"><b>${c.energy}/${c.maxEnergy + c.tideEnergy}</b></div>` +
    `<div class="cap">ENERGY</div></div>`;
  const hand = el("div", "hand");
  const n = c.hand.length;
  c.hand.forEach((card, i) => {
    const cost = card.cost;
    const node = cardEl(card, {
      cost, hotkey: i + 1, playable: c.freeFirst || cost <= c.energy,
      selected: i === state.selected,
      onClick: () => clickCard(i),
    });
    const tilt = n > 1 ? (i - (n - 1) / 2) * 3.2 : 0;
    const lift = n > 1 ? Math.abs(i - (n - 1) / 2) * 7 : 0;
    node.style.transform = `rotate(${tilt}deg) translateY(${lift}px)`;
    hand.appendChild(node);
  });
  if (n === 0) hand.appendChild(el("div", "keys", "Hand empty — end your turn."));
  bar.appendChild(hand);
  const piles = el("div");
  piles.style.cssText = "display:flex;gap:10px;align-items:flex-end";
  piles.innerHTML =
    `<div class="pile discard"><div class="stack">♻️</div><div class="cap">DISCARD</div>` +
    `<div class="cnt">${c.discardPile.length}</div></div>` +
    `<div class="pile discard"><div class="stack">🔥</div><div class="cap">EXHAUST</div>` +
    `<div class="cnt">${c.exhaustPile.length}</div></div>`;
  bar.appendChild(piles);
  const end = el("button", "endturn", "END TURN<small>ENTER ⏎</small>");
  end.addEventListener("click", doEndTurn);
  bar.appendChild(end);
  screen.appendChild(bar);
}

function floatText(text, cls, anchorEl) {
  const arena = document.getElementById("arena");
  if (!arena || !anchorEl) return;
  const a = arena.getBoundingClientRect();
  const r = anchorEl.getBoundingClientRect();
  const node = el("div", `dmgnum ${cls}`, text);
  node.style.left = `${r.left - a.left + r.width / 2 - 20 + (Math.random() * 36 - 18)}px`;
  node.style.top = `${r.top - a.top + 30}px`;
  arena.appendChild(node);
  setTimeout(() => node.remove(), 1050);
}

function showEvents(events) {
  for (const ev of events || []) {
    if (ev.type === "foeDamage") {
      const idx = state.combat.foes.indexOf(ev.foe);
      floatText(ev.amount > 0 ? `-${ev.amount}` : "BLOCKED", ev.brine ? "heal" : "",
        document.querySelector(`[data-foe="${idx}"] .figure`));
      sfx.hit();
    } else if (ev.type === "heroDamage") {
      floatText(ev.amount > 0 ? `-${ev.amount}` : "BLOCKED", ev.amount > 0 ? "hurt" : "block",
        document.querySelector(".hero .figure"));
      if (ev.amount > 0) { sfx.hurt(); document.getElementById("arena")?.classList.add("shake"); }
      else sfx.block();
    } else if (ev.type === "heal" && ev.amount > 0) {
      floatText(`+${ev.amount} HP`, "heal", document.querySelector(".hero .figure"));
      sfx.heal();
    } else if (ev.type === "block") {
      floatText(`+${ev.amount} 🛡️`, "block", document.querySelector(".hero .figure"));
      sfx.block();
    } else if (ev.type === "gold") sfx.coin();
    else if (ev.type === "potion") sfx.potion();
    else if (ev.type === "played") sfx.card();
  }
}

function clickCard(i) {
  const c = state.combat;
  const card = c.hand[i];
  if (!card) return;
  if (cardCost(state, card) > c.energy) { toast("⚡ Not enough Energy for that card!"); return; }
  const living = c.foes.filter((f) => f.hp > 0);
  const needsTarget = !card.aoe && (card.dmg || card.brine || card.vuln || card.weak);
  if (needsTarget && living.length > 1) {
    state.selected = state.selected === i ? -1 : i;
    sfx.card();
    render();
    if (state.selected >= 0) toast(`🎯 ${card.name}: click a glowing enemy`);
    return;
  }
  resolvePlay(i, c.foes.findIndex((f) => f.hp > 0));
}

function clickFoe(idx) {
  if (state.selected < 0) return;
  resolvePlay(state.selected, idx);
}

function resolvePlay(handIdx, targetIdx) {
  const result = playCard(state, handIdx, targetIdx);
  state.selected = -1;
  if (!result.ok) { toast(result.why); return; }
  render();
  showEvents(result.events);
  afterCombatAction();
}

function drinkPotion(i) {
  if (state.screen !== "combat") { toast("🧪 Potions are drunk in combat."); return; }
  const result = usePotion(state, i);
  if (!result.ok) return;
  render();
  showEvents(result.events);
  afterCombatAction();
}

function doEndTurn() {
  if (state.screen !== "combat" || state.combat.over) return;
  state.selected = -1;
  sfx.turn();
  const events = endPlayerTurn(state);
  render();
  showEvents(events);
  afterCombatAction();
}

function afterCombatAction() {
  const c = state.combat;
  if (!c.over) return;
  setTimeout(() => {
    if (c.over === "lost") { state.screen = "end"; state.won = false; sfx.lose(); render(); return; }
    state.battlesWon += 1;
    const node = nodeById(state.map, state.currentId);
    node.done = true;
    if (state.combatKind === "boss") { state.screen = "end"; state.won = true; sfx.win(); render(); return; }
    const baseGold = state.combatKind === "elite" ? 65 : 28;
    let gold = baseGold + Math.floor(state.rng() * 22);
    if (state.relics.some((r) => r.id === "saltledger")) gold = Math.round(gold * 1.4);
    state.gold += gold;
    if (state.relics.some((r) => r.id === "emberkettle")) {
      state.hp = Math.min(state.maxHp, state.hp + 4);
    }
    state.reward = {
      gold,
      cards: rewardChoices(state.rng),
      relic: state.combatKind === "elite" ? randomRelic() : null,
      potion: state.rng() < 0.45 ? gainPotion() : null,
    };
    if (state.reward.relic) gainRelic(state.reward.relic);
    state.screen = "reward";
    sfx.win();
    render();
  }, SHOT ? 0 : 650);
}

function rewardScreen(screen) {
  const r = state.reward;
  const c = el("div", "center");
  const extras = [
    `🪙 +${r.gold} gold`,
    r.relic ? `${r.relic.art} Relic: <b>${r.relic.name}</b> — ${r.relic.text}` : "",
    r.potion ? `${r.potion.art} Potion: <b>${r.potion.name}</b>` : "",
  ].filter(Boolean).join(" &nbsp;·&nbsp; ");
  c.innerHTML = `<h1 class="title" style="font-size:46px">⚔️ Victory!</h1>` +
    `<p class="tagline">${extras}<br>Add one card to your deck (${state.deck.length} cards), or sail on.</p>`;
  const grid = el("div", "cardgrid");
  r.cards.forEach((card) => grid.appendChild(cardEl(card, {
    onClick: () => { state.deck.push(card); sfx.coin(); backToMap(); },
  })));
  c.appendChild(grid);
  const skip = el("button", "ghostbtn", "Skip card — back to the map 🗺️");
  skip.addEventListener("click", backToMap);
  c.appendChild(skip);
  screen.appendChild(c);
}

function backToMap() {
  state.combat = null;
  state.screen = "map";
  render();
}

function restScreen(screen) {
  const c = el("div", "center");
  c.innerHTML = `<div style="font-size:70px">🔥</div><h1 class="title" style="font-size:46px">Ember Rest</h1>` +
    `<p class="tagline">A sheltered cove, a kettle on the coals. Choose one:</p>`;
  const choices = el("div", "choices");
  const heal = Math.round(state.maxHp * 0.3);
  const mk = (title, body, fn) => {
    const b = el("button", "choice", `<b>${title}</b>${body}`);
    b.addEventListener("click", fn);
    choices.appendChild(b);
  };
  mk("🛌 Rest", `Heal <b>${heal} HP</b> (now ${state.hp}/${state.maxHp}).`,
    () => { state.hp = Math.min(state.maxHp, state.hp + heal); sfx.heal(); backToMap(); });
  mk("🔨 Forge", "Add a strong card: choose 1 of 3 uncommon/rare cards.",
    () => {
      state.reward = { gold: 0, cards: rewardChoices(state.rng), relic: null, potion: null };
      state.screen = "reward"; render();
    });
  mk("🐚 Scavenge", "Gain <b>45 gold</b>, lose <b>6 HP</b> to sharp shells.",
    () => { state.gold += 45; state.hp = Math.max(1, state.hp - 6); sfx.coin(); backToMap(); });
  c.appendChild(choices);
  screen.appendChild(c);
}

function rollShop() {
  state.shop = {
    cards: rewardChoices(state.rng).map((card) => ({
      card, price: card.rarity === "rare" ? 150 : card.rarity === "uncommon" ? 95 : 55,
      sold: false })),
    relic: randomRelic(), relicPrice: 160, relicSold: false,
    potion: POTIONS[Math.floor(state.rng() * POTIONS.length)], potionPrice: 45, potionSold: false,
    removed: false,
  };
}

function shopScreen(screen) {
  const s = state.shop;
  const c = el("div", "center");
  c.innerHTML = `<div style="font-size:60px">🦜</div><h1 class="title" style="font-size:44px">The Gull's Stall</h1>` +
    `<p class="tagline">“Charts, charms, shiny things! You have <b>🪙 ${state.gold} gold</b>.”</p>`;
  const grid = el("div", "cardgrid");
  s.cards.forEach((item) => {
    const wrap = el("div");
    wrap.style.textAlign = "center";
    wrap.appendChild(cardEl(item.card, {
      playable: !item.sold && state.gold >= item.price,
      onClick: () => {
        if (item.sold) return;
        if (state.gold < item.price) { toast("🪙 Not enough gold!"); return; }
        state.gold -= item.price; item.sold = true;
        state.deck.push(item.card); sfx.coin(); render();
      },
    }));
    wrap.appendChild(el("div", "keys", item.sold ? "SOLD" : `🪙 ${item.price} gold`));
    grid.appendChild(wrap);
  });
  c.appendChild(grid);
  const choices = el("div", "choices");
  const mk = (title, body, fn) => {
    const b = el("button", "choice", `<b>${title}</b>${body}`);
    b.addEventListener("click", fn);
    choices.appendChild(b);
  };
  if (s.relic) mk(`${s.relic.art} ${s.relic.name}`,
    `${s.relic.text}<br><span class="price">${s.relicSold ? "SOLD" : `🪙 ${s.relicPrice}`}</span>`, () => {
      if (s.relicSold || state.gold < s.relicPrice) { toast("🪙 Not enough gold!"); return; }
      state.gold -= s.relicPrice; s.relicSold = true; gainRelic(s.relic); sfx.coin(); render();
    });
  mk(`${s.potion.art} ${s.potion.name}`,
    `${s.potion.text}<br><span class="price">${s.potionSold ? "SOLD" : `🪙 ${s.potionPrice}`}</span>`, () => {
      if (s.potionSold || state.gold < s.potionPrice) { toast("🪙 Not enough gold!"); return; }
      if (state.potions.length >= 3) { toast("🧪 Potion belt full (3)!"); return; }
      state.gold -= s.potionPrice; s.potionSold = true; state.potions.push(s.potion); sfx.coin(); render();
    });
  mk("✂️ Trim the Deck",
    `Remove a random starter card (${state.deck.length} cards).<br><span class="price">${s.removed ? "DONE" : "🪙 60"}</span>`, () => {
      if (s.removed || state.gold < 60) { toast("🪙 Not enough gold!"); return; }
      const idx = state.deck.findIndex((card) => card.rarity === "starter");
      if (idx < 0) { toast("No starter cards left to trim."); return; }
      state.gold -= 60; s.removed = true;
      toast(`✂️ Removed ${state.deck[idx].name} from your deck.`);
      state.deck.splice(idx, 1); sfx.card(); render();
    });
  c.appendChild(choices);
  const leave = el("button", "bigbtn", "⛵ Sail On");
  leave.addEventListener("click", backToMap);
  c.appendChild(leave);
  screen.appendChild(c);
}

const EVENTS = [
  { art: "🗿", title: "The Listening Statue",
    text: "A barnacled statue hums when you press an ear to it. It seems to be offering a trade.",
    options: [
      { label: "🩸 Offer 8 HP", body: "Gain a random relic.", fn: () => {
        state.hp = Math.max(1, state.hp - 8);
        const r = randomRelic(); if (r) gainRelic(r);
        return r ? `The statue gives you ${r.art} ${r.name}!` : "The statue hums, content.";
      } },
      { label: "🪙 Offer 40 gold", body: "Heal 16 HP.", fn: () => {
        if (state.gold < 40) return "You cannot pay the statue.";
        state.gold -= 40; state.hp = Math.min(state.maxHp, state.hp + 16);
        return "Warmth floods back into your limbs. +16 HP.";
      } },
      { label: "🚶 Walk away", body: "Nothing happens.", fn: () => "The humming fades behind you." },
    ] },
  { art: "🌪️", title: "A Bottled Storm",
    text: "A corked bottle rattles with its own tiny weather. The label reads: SHAKE WELL.",
    options: [
      { label: "🍾 Open it", body: "Add Maelstrom to your deck, lose 5 HP.", fn: () => {
        state.deck.push(cardById("maelstrom"));
        state.hp = Math.max(1, state.hp - 5);
        return "🌪️ Maelstrom joins your deck!";
      } },
      { label: "💰 Sell it sight unseen", body: "Gain 70 gold.", fn: () => {
        state.gold += 70; return "A gull pays 70 gold and flies off cackling.";
      } },
    ] },
  { art: "🐢", title: "The Ferryturtle",
    text: "An ancient turtle surfaces, a whole garden on her shell. “One crossing, one gift,” she says.",
    options: [
      { label: "🌿 Accept her gift", body: "Heal 12 HP and gain a potion.", fn: () => {
        state.hp = Math.min(state.maxHp, state.hp + 12);
        const p = gainPotion();
        return p ? `+12 HP and a ${p.art} ${p.name}.` : "+12 HP. Your potion belt is full.";
      } },
      { label: "🃏 Ask about charts", body: "Add a random rare card.", fn: () => {
        const rares = CARD_POOL.filter((card) => card.rarity === "rare");
        const card = rares[Math.floor(state.rng() * rares.length)];
        state.deck.push(card);
        return `${card.art} ${card.name} joins your deck!`;
      } },
    ] },
];

function rollEvent() {
  state.event = EVENTS[Math.floor(state.rng() * EVENTS.length)];
  state.eventResult = "";
}

function eventScreen(screen) {
  const ev = state.event;
  const c = el("div", "center");
  c.innerHTML = `<div style="font-size:76px">${ev.art}</div>` +
    `<h1 class="title" style="font-size:44px">${ev.title}</h1>` +
    `<p class="tagline">${state.eventResult || ev.text}</p>`;
  if (!state.eventResult) {
    const choices = el("div", "choices");
    ev.options.forEach((opt) => {
      const b = el("button", "choice", `<b>${opt.label}</b>${opt.body}`);
      b.addEventListener("click", () => {
        state.eventResult = opt.fn();
        sfx.coin();
        render();
      });
      choices.appendChild(b);
    });
    c.appendChild(choices);
  } else {
    const go = el("button", "bigbtn", "🗺️ Back to the Map");
    go.addEventListener("click", backToMap);
    c.appendChild(go);
  }
  screen.appendChild(c);
}

function endScreen(screen) {
  const mins = Math.max(1, Math.round((Date.now() - state.startedAt) / 60000));
  const c = el("div", "center");
  c.innerHTML = state.won
    ? `<div style="font-size:84px">🏆 🧭 🌅</div><h1 class="title" style="font-size:58px">THE COAST<br><em>IS YOURS AGAIN</em></h1>` +
      `<p class="tagline">The Drowned Cartographer folds into foam. Wren inks the final coastline, ` +
      `signs the atlas, and sails home under a honest sky.</p>`
    : `<div style="font-size:84px">🌊 🃏 💀</div><h1 class="title" style="font-size:58px">ERASED FROM<br><em>THE CHART</em></h1>` +
      `<p class="tagline">The tide takes the atlas, the deck, and nearly the chart-keeper. ` +
      `Every run teaches the next sail.</p>`;
  c.innerHTML += `<div class="scoregrid">` +
    `<div><b>${state.battlesWon}</b>battles won</div>` +
    `<div><b>${state.deck.length}</b>cards in deck</div>` +
    `<div><b>${state.relics.length}</b>relics</div>` +
    `<div><b>🪙 ${state.gold}</b>gold</div>` +
    `<div><b>${mins} min</b>sailing</div></div>`;
  const again = el("button", "bigbtn", "⛵ New Run (R)");
  again.addEventListener("click", () => { newRun((Math.random() * 1e9) | 0); render(); });
  c.appendChild(again);
  screen.appendChild(c);
}

function deckOverlay() {
  const ov = el("div", "overlay");
  ov.innerHTML = `<h2>🃏 Your Deck — ${state.deck.length} cards</h2>` +
    `<p class="keys">Sorted by cost. Relics: ${state.relics.map((r) => `${r.art} ${r.name}`).join(" · ") || "none yet"}</p>`;
  const grid = el("div", "deckgrid");
  state.deck.slice().sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name))
    .forEach((card) => grid.appendChild(cardEl(card)));
  ov.appendChild(grid);
  const close = el("button", "ghostbtn", "Close (D / Esc)");
  close.addEventListener("click", () => { state.overlay = null; render(); });
  ov.appendChild(close);
  return ov;
}

// ------------------------------------------------------------------ input
document.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (key === "escape") { state.overlay = null; state.selected = -1; render(); return; }
  if (key === "d" && state.screen !== "title") {
    state.overlay = state.overlay === "deck" ? null : "deck"; render(); return;
  }
  if (key === "m" && state.screen !== "title") {
    state.overlay = state.overlay === "map" ? null : "map"; render(); return;
  }
  if (state.screen === "title" && (key === "enter" || key === " ")) {
    newRun(41207); render(); return;
  }
  if (state.screen === "end" && key === "r") {
    newRun((Math.random() * 1e9) | 0); render(); return;
  }
  if (state.screen !== "combat" || state.overlay) return;
  if (/^[1-9]$/.test(key)) clickCard(Number(key) - 1);
  else if (key === "enter" || key === " ") { e.preventDefault(); doEndTurn(); }
});

// ------------------------------------------------------- screenshot scenes
// Deterministic mid-run states so screenshots show the real game at its
// most complete: deck, hand, energy, intents and the room map.
function shotSetup(kind) {
  newRun(Number(params.get("seed")) || 41207);
  state.deck = ["harpoon", "harpoon", "bulwark", "bulwark", "chart", "embertoss",
    "anchorfall", "riptide", "glassreef", "cinderheart", "secondwind", "tideslash",
    "krakenink", "maelstrom", "phoenixsail", "tidecaller"].map(cardById);
  state.relics = [RELICS[0], RELICS[3], RELICS[6]];
  state.potions = [POTIONS[0], POTIONS[1], POTIONS[2]];
  state.gold = 143;
  state.hp = 58;
  if (kind === "map") {
    // Sail part-way: mark a believable road taken toward the boss.
    let node = nodeById(state.map, state.map.startIds[1]);
    for (let step = 0; step < 5 && node; step++) {
      node.done = true;
      state.visited.push(node.id);
      state.currentId = node.id;
      const nexts = node.next.map((id) => nodeById(state.map, id));
      node = nexts[Math.min(1, nexts.length - 1)];
    }
    state.floorLabel = "6 / 10";
    state.screen = "map";
    return;
  }
  if (kind === "reward") {
    state.floorLabel = "5 / 10";
    state.reward = {
      gold: 74,
      cards: [cardById("maelstrom"), cardById("tidecaller"), cardById("riptide")],
      relic: RELICS[4], potion: POTIONS[3],
    };
    state.relics.push(RELICS[4]);
    state.screen = "reward";
    return;
  }
  const boss = kind === "boss";
  state.floorLabel = boss ? "BOSS" : "6 / 10";
  state.combatKind = boss ? "boss" : "elite";
  if (boss) { state.hp = 47; state.relics.push(RELICS[2], RELICS[4]); state.gold = 88; }
  startCombat(state, boss ? ["leviathan"] : ["hermit", "jelly"], boss ? 10 : 6);
  const c = state.combat;
  c.turn = boss ? 4 : 3;
  c.block = boss ? 12 : 9;
  c.energy = 3;
  c.hand = (boss
    ? ["maelstrom", "phoenixsail", "riptide", "glassreef", "secondwind"]
    : ["anchorfall", "riptide", "glassreef", "embertoss", "secondwind"]).map(cardById);
  c.drawPile = shuffle(state.rng, state.deck.slice(0, 7));
  c.discardPile = state.deck.slice(7, 11);
  c.exhaustPile = [cardById("sounding")];
  if (boss) {
    c.foes[0].hp = 96; c.foes[0].brine = 6; c.foes[0].vuln = 1;
    c.foes[0].intent = c.foes[0].moves[4]; // Final Sounding, 22 damage
    c.log = ["The Drowned Cartographer raises a pen the size of a mast…"];
  } else {
    c.foes[0].hp = 31; c.foes[0].brine = 4; c.foes[0].vuln = 2;
    c.foes[0].intent = c.foes[0].moves[2]; // Coin Barrage 7x2
    c.foes[1].hp = 22; c.foes[1].weak = 1;
    c.foes[1].intent = c.foes[1].moves[1]; // Pulse 8
    c.log = ["Hermit Tollkeeper rattles a purse of drowned coins."];
  }
  state.screen = "combat";
}

if (SHOT) shotSetup(SHOT);
render();
