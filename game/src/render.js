// render.js — DOM builders for cards, foes, the chart map and the HUD.
// Pure presentation: main.js owns state and wires the callbacks.

import { NODE_META } from "./map.js";
import { intentText } from "./combat.js";

export function el(tag, cls, html) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html != null) node.innerHTML = html;
  return node;
}

export function hpBar(hp, maxHp) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar"><i style="width:${pct}%"></i><b>${hp} / ${maxHp} HP</b></div>`;
}

export function cardEl(card, opts = {}) {
  const node = el("button", `card ${card.type} ${card.rarity}` +
    (opts.playable === false ? " unplayable" : opts.playable ? " playable" : "") +
    (opts.selected ? " selected" : ""));
  node.innerHTML =
    `<span class="cost">${opts.cost ?? card.cost}</span>` +
    `<div class="cname">${card.name}</div>` +
    `<div class="ctype">${card.rarity} · ${card.type}</div>` +
    `<div class="art">${card.art}</div>` +
    `<div class="ctext">${card.text}</div>` +
    (opts.hotkey ? `<span class="hotkey">${opts.hotkey}</span>` : "");
  node.title = `${card.name} — ${card.text.replace(/<[^>]+>/g, "")}`;
  if (opts.onClick) node.addEventListener("click", opts.onClick);
  return node;
}

function statusChips(unit, isHero, combat) {
  const chips = [];
  const block = isHero ? combat.block : unit.block;
  if (block > 0) chips.push(`<span class="chip block">🛡️ ${block} Block</span>`);
  const brine = isHero ? (combat.heroBrine || 0) : unit.brine;
  if (brine > 0) chips.push(`<span class="chip brine">🫧 ${brine} Brine</span>`);
  if (!isHero && unit.vuln > 0) chips.push(`<span class="chip vuln">🎯 ${unit.vuln} Vulnerable</span>`);
  const weak = isHero ? (combat.heroWeak || 0) : unit.weak;
  if (weak > 0) chips.push(`<span class="chip weak">🌀 ${weak} Weak</span>`);
  const str = isHero ? combat.strength : unit.strength;
  if (str > 0) chips.push(`<span class="chip str">💪 +${str} Strength</span>`);
  if (isHero && combat.dawnBlock) chips.push(`<span class="chip armor">🌅 +${combat.dawnBlock} Block/turn</span>`);
  if (isHero && combat.tideEnergy) chips.push(`<span class="chip str">🔱 +${combat.tideEnergy} Energy/turn</span>`);
  return `<div class="chips">${chips.join("")}</div>`;
}

export function heroEl(state) {
  const c = state.combat;
  const node = el("div", "hero");
  node.innerHTML =
    `<div class="figure">🧙‍♀️</div>` +
    `<div class="nameplate"><div class="nm">Wren, Chart-Keeper</div>${hpBar(state.hp, state.maxHp)}</div>` +
    statusChips(null, true, c);
  return node;
}

export function foeEl(state, foe, idx, opts = {}) {
  const c = state.combat;
  const node = el("div", "foe" + (foe.boss ? " boss" : "") +
    (foe.hp <= 0 ? " dead" : "") + (opts.targetable && foe.hp > 0 ? " targetable" : ""));
  node.dataset.foe = String(idx);
  const intent = foe.hp > 0
    ? `<div class="intent ${foe.intent.kind === "attack" ? "" : foe.intent.kind}">${intentText(foe)}</div>`
    : `<div class="intent def">💀 Defeated</div>`;
  node.innerHTML =
    intent +
    `<div class="figure">${foe.art}</div>` +
    `<div class="nameplate"><div class="nm">${foe.name}</div>${hpBar(foe.hp, foe.maxHp)}</div>` +
    statusChips(foe, false, c);
  if (opts.onClick) node.addEventListener("click", () => opts.onClick(idx));
  return node;
}

export function topBarEl(state, actions) {
  const bar = el("div", "topbar");
  const relics = state.relics.map((r) =>
    `<span class="relic" title="${r.name} — ${r.text}">${r.art}</span>`).join("");
  const potions = [0, 1, 2].map((i) => {
    const p = state.potions[i];
    return p
      ? `<button class="potion" data-potion="${i}" title="${p.name} — ${p.text} (click in combat)">${p.art}</button>`
      : `<span class="potion empty">·</span>`;
  }).join("");
  bar.innerHTML =
    `<div class="brand"><small>SALTCINDER</small>ATLAS</div>` +
    `<div class="stat">❤️ ${hpBar(state.hp, state.maxHp)}</div>` +
    `<div class="stat"><span class="lbl">GOLD</span> 🪙 ${state.gold}</div>` +
    `<div class="stat"><span class="lbl">FLOOR</span> 🗺️ ${state.floorLabel}</div>` +
    `<div class="stat"><span class="lbl">DECK</span> 🃏 ${state.deck.length} cards</div>` +
    `<div class="relics">${relics}${potions}</div>`;
  const deckBtn = el("button", "topbtn", "🃏 Deck (D)");
  deckBtn.addEventListener("click", actions.onDeck);
  const mapBtn = el("button", "topbtn", "🗺️ Map (M)");
  mapBtn.addEventListener("click", actions.onMap);
  const muteBtn = el("button", "topbtn", actions.muted ? "🔇" : "🔊");
  muteBtn.title = "Toggle sound";
  muteBtn.addEventListener("click", actions.onMute);
  bar.append(deckBtn, mapBtn, muteBtn);
  bar.querySelectorAll("[data-potion]").forEach((b) =>
    b.addEventListener("click", () => actions.onPotion(Number(b.dataset.potion))));
  return bar;
}

// The chart: edges under room nodes, reachable rooms pulsing gold.
export function mapEl(state, onNode) {
  const wrap = el("div", "mapwrap");
  const { map, currentId, visited } = state;
  const open = new Set(state.openNodeIds());
  const W = 1280, H = 640;
  let lines = "";
  for (const node of map.nodes) {
    for (const nextId of node.next) {
      const up = map.nodes.find((n) => n.id === nextId);
      const taken = visited.includes(node.id) && visited.includes(nextId);
      const isNext = currentId === node.id && open.has(nextId);
      lines += `<line x1="${node.x * W}" y1="${node.y * H}" x2="${up.x * W}" y2="${up.y * H}"` +
        ` class="${taken ? "taken" : isNext ? "next" : ""}"/>`;
    }
  }
  wrap.innerHTML =
    `<svg class="edges" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${lines}</svg>` +
    `<div class="maphead"><h2>🗺️ The Drowned Atlas</h2>` +
    `<p>Choose a glowing room. Every road climbs to the Drowned Cartographer — the run ends there.</p></div>` +
    `<div class="maplegend"><b>⚔️ Battle</b> · <b>💀 Elite</b> (relic!)<br>` +
    `<b>🔥 Rest</b> heal/forge · <b>🪙 Shop</b><br><b>❓ Event</b> · <b>🐙 Boss</b> ends the run</div>`;
  for (const node of map.nodes) {
    const meta = NODE_META[node.kind];
    const btn = el("button", `node ${node.kind}` +
      (node.done ? " done" : "") + (node.id === currentId ? " here" : "") +
      (open.has(node.id) ? " open" : ""),
      `${meta.art}<span class="nlabel">${meta.label}</span>`);
    btn.style.left = `${node.x * 100}%`;
    btn.style.top = `${node.y * 100}%`;
    btn.title = meta.label;
    if (open.has(node.id)) btn.addEventListener("click", () => onNode(node));
    wrap.appendChild(btn);
  }
  return wrap;
}
