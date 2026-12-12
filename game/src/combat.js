// combat.js — turn-based card combat: hand, energy, piles, intents,
// statuses (Brine, Vulnerable, Weak, Strength) and telegraphed foe moves.

import { FOES } from "./cards.js";
import { shuffle } from "./map.js";

export function makeFoe(rng, key, floor) {
  const base = FOES[key];
  const scale = base.boss ? 1 : 1 + Math.max(0, floor - 1) * 0.045;
  const hp = Math.round(base.hp * scale * (0.92 + rng() * 0.16));
  return {
    key, name: base.name, art: base.art, boss: !!base.boss, elite: !!base.elite,
    hp, maxHp: hp, block: 0, brine: 0, vuln: 0, weak: 0, strength: 0,
    moves: base.moves, moveIdx: Math.floor(rng() * base.moves.length),
    intent: null,
  };
}

export function rollIntent(foe) {
  foe.intent = foe.moves[foe.moveIdx % foe.moves.length];
  foe.moveIdx += 1;
  return foe.intent;
}

export function intentText(foe) {
  const m = foe.intent;
  if (!m) return "…";
  if (m.kind === "attack") {
    const per = Math.max(0, m.dmg + foe.strength - (foe.weak > 0 ? Math.ceil(m.dmg * 0.25) : 0));
    return `⚔️ ${m.label} · ${per}${m.hits ? `×${m.hits}` : ""}`;
  }
  if (m.kind === "defend") return `🛡️ ${m.label} · +${m.block} Block`;
  if (m.kind === "buff") return `⬆️ ${m.label} · +${m.strength} Strength`;
  const bits = [];
  if (m.weak) bits.push(`${m.weak} Weak`);
  if (m.brine) bits.push(`${m.brine} Brine`);
  return `🌀 ${m.label} · ${bits.join(", ")}`;
}

export function startCombat(state, foeKeys, floor) {
  const rng = state.rng;
  const c = {
    foes: foeKeys.map((k) => makeFoe(rng, k, floor)),
    drawPile: shuffle(rng, state.deck.slice()),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 0, maxEnergy: 3, turn: 0, block: 0,
    strength: state.relics.some((r) => r.id === "cinderlens") ? 1 : 0,
    dawnBlock: 0, tideEnergy: 0, freeFirst: false, over: false, log: [],
  };
  if (state.relics.some((r) => r.id === "barnacleshield")) c.block += 8;
  for (const foe of c.foes) rollIntent(foe);
  state.combat = c;
  beginPlayerTurn(state, true);
  return c;
}

export function drawCards(state, n) {
  const c = state.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (c.drawPile.length === 0) {
      if (c.discardPile.length === 0) return;
      c.drawPile = shuffle(state.rng, c.discardPile);
      c.discardPile = [];
      c.log.push("Discard shuffled back into the deck.");
    }
    c.hand.push(c.drawPile.pop());
  }
}

export function beginPlayerTurn(state, first = false) {
  const c = state.combat;
  c.turn += 1;
  c.block = first ? c.block : 0;
  if (c.dawnBlock) c.block += c.dawnBlock;
  c.energy = c.maxEnergy + c.tideEnergy;
  if (first && state.relics.some((r) => r.id === "tidepearl")) c.energy += 1;
  c.freeFirst = state.relics.some((r) => r.id === "gullfeather");
  const draw = 5 + (first && state.relics.some((r) => r.id === "brasscompass") ? 1 : 0);
  drawCards(state, draw);
}

export function cardCost(state, card) {
  const c = state.combat;
  if (c && c.freeFirst) return 0;
  return card.cost;
}

function damageFoe(state, foe, raw, events) {
  let dmg = raw + state.combat.strength;
  if (state.combat.heroWeak > 0) dmg = Math.floor(dmg * 0.75);
  if (foe.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(foe.block, dmg);
  foe.block -= blocked;
  const dealt = dmg - blocked;
  foe.hp = Math.max(0, foe.hp - dealt);
  events.push({ type: "foeDamage", foe, amount: dealt, blocked });
  return dealt;
}

export function playCard(state, handIdx, targetIdx) {
  const c = state.combat;
  const card = c.hand[handIdx];
  if (!card || c.over) return { ok: false, why: "No card there." };
  const cost = cardCost(state, card);
  if (cost > c.energy) return { ok: false, why: "Not enough Energy!" };
  const living = c.foes.filter((f) => f.hp > 0);
  const needsTarget = !card.aoe && (card.dmg || card.brine || card.vuln || card.weak);
  let target = c.foes[targetIdx];
  if (needsTarget && (!target || target.hp <= 0)) {
    if (living.length === 1) target = living[0];
    else return { ok: false, why: "Choose a target enemy." };
  }
  c.energy -= cost;
  c.freeFirst = false;
  c.hand.splice(handIdx, 1);
  const events = [{ type: "played", card }];
  const targets = card.aoe ? living : target ? [target] : [];
  if (card.block) { c.block += card.block; events.push({ type: "block", amount: card.block }); }
  if (card.strength) c.strength += card.strength;
  if (card.dawnBlock) c.dawnBlock += card.dawnBlock;
  if (card.tideEnergy) c.tideEnergy += card.tideEnergy;
  if (card.energy) c.energy += card.energy;
  if (card.heal) {
    const healed = Math.min(state.maxHp - state.hp, card.heal);
    state.hp += healed;
    events.push({ type: "heal", amount: healed });
  }
  if (card.gold) { state.gold += card.gold; events.push({ type: "gold", amount: card.gold }); }
  for (const foe of targets) {
    if (card.dmg) {
      const hits = card.hits || 1;
      for (let h = 0; h < hits && foe.hp > 0; h++) damageFoe(state, foe, card.dmg, events);
    }
    if (card.brine) foe.brine += card.brine;
    if (card.vuln) foe.vuln += card.vuln;
    if (card.weak) foe.weak += card.weak;
  }
  if (card.draw) drawCards(state, card.draw);
  (card.exhaust ? c.exhaustPile : c.discardPile).push(card);
  c.log.push(`You played ${card.name}.`);
  checkCombatEnd(state);
  return { ok: true, events };
}

export function usePotion(state, potionIdx) {
  const c = state.combat;
  const potion = state.potions[potionIdx];
  if (!potion || !c || c.over) return { ok: false };
  const events = [{ type: "potion", potion }];
  const living = c.foes.filter((f) => f.hp > 0);
  if (potion.id === "emberflask") {
    for (const foe of living) {
      foe.hp = Math.max(0, foe.hp - 14);
      events.push({ type: "foeDamage", foe, amount: 14, blocked: 0 });
    }
  } else if (potion.id === "tidevial") { c.energy += 2; drawCards(state, 2); }
  else if (potion.id === "kelptonic") {
    const healed = Math.min(state.maxHp - state.hp, 12);
    state.hp += healed; events.push({ type: "heal", amount: healed });
  } else if (potion.id === "brinebomb") {
    for (const foe of living) foe.brine += 8;
  }
  state.potions.splice(potionIdx, 1);
  c.log.push(`You drank the ${potion.name}.`);
  checkCombatEnd(state);
  return { ok: true, events };
}

export function checkCombatEnd(state) {
  const c = state.combat;
  if (c.foes.every((f) => f.hp <= 0)) c.over = "won";
  else if (state.hp <= 0) c.over = "lost";
  return c.over;
}

// Enemy phase: Brine ticks, then each living foe does its telegraphed move.
export function endPlayerTurn(state) {
  const c = state.combat;
  const events = [];
  c.discardPile.push(...c.hand);
  c.hand = [];
  for (const foe of c.foes) {
    if (foe.hp <= 0) continue;
    if (foe.brine > 0) {
      foe.hp = Math.max(0, foe.hp - foe.brine);
      events.push({ type: "foeDamage", foe, amount: foe.brine, blocked: 0, brine: true });
      foe.brine = Math.max(0, foe.brine - 1);
      if (foe.hp <= 0) { c.log.push(`${foe.name} dissolves in brine!`); continue; }
    }
    foe.block = 0;
    const m = foe.intent;
    if (m.kind === "attack") {
      const hits = m.hits || 1;
      for (let h = 0; h < hits; h++) {
        let dmg = m.dmg + foe.strength;
        if (foe.weak > 0) dmg -= Math.ceil(m.dmg * 0.25);
        dmg = Math.max(0, dmg);
        const blocked = Math.min(c.block, dmg);
        c.block -= blocked;
        const dealt = dmg - blocked;
        state.hp = Math.max(0, state.hp - dealt);
        events.push({ type: "heroDamage", foe, amount: dealt, blocked });
        if (state.hp <= 0) break;
      }
      c.log.push(`${foe.name} uses ${m.label}.`);
    } else if (m.kind === "defend") {
      foe.block += m.block;
      c.log.push(`${foe.name} gains ${m.block} Block.`);
    } else if (m.kind === "buff") {
      foe.strength += m.strength;
      c.log.push(`${foe.name} grows stronger (+${m.strength} Strength).`);
    } else {
      if (m.weak) { c.heroWeak = (c.heroWeak || 0) + m.weak; }
      if (m.brine) { c.heroBrine = (c.heroBrine || 0) + m.brine; }
      c.log.push(`${foe.name} uses ${m.label} on you.`);
    }
    if (foe.vuln > 0) foe.vuln -= 1;
    if (foe.weak > 0) foe.weak -= 1;
    rollIntent(foe);
    if (state.hp <= 0) break;
  }
  if (state.hp > 0 && c.heroBrine > 0) {
    state.hp = Math.max(0, state.hp - c.heroBrine);
    events.push({ type: "heroDamage", amount: c.heroBrine, blocked: 0, brine: true });
    c.heroBrine = Math.max(0, c.heroBrine - 1);
  }
  if (c.heroWeak > 0) c.heroWeak -= 1;
  if (!checkCombatEnd(state)) beginPlayerTurn(state);
  return events;
}
