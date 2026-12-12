// cards.js — the Saltcinder Atlas card pool, relics, potions and foes.
// Every name, creature and charm here is invented for this game: a chart-
// keeper sails a drowned archipelago, fighting with tide, ember and ink.

export const CARD_POOL = [
  // id, name, cost, type, rarity, art, text, effects
  { id: "harpoon", name: "Harpoon Jab", cost: 1, type: "attack", rarity: "starter", art: "🪝",
    text: "Deal <b>7</b> damage.", dmg: 7 },
  { id: "bulwark", name: "Driftwood Bulwark", cost: 1, type: "skill", rarity: "starter", art: "🛡️",
    text: "Gain <b>6 Block</b>.", block: 6 },
  { id: "chart", name: "Read the Chart", cost: 0, type: "skill", rarity: "starter", art: "🧭",
    text: "Draw <b>1</b> card.", draw: 1 },
  { id: "embertoss", name: "Ember Toss", cost: 1, type: "attack", rarity: "common", art: "🔥",
    text: "Deal <b>5</b> damage. Apply <b>2 Brine</b>.", dmg: 5, brine: 2 },
  { id: "tideslash", name: "Tide Slash", cost: 1, type: "attack", rarity: "common", art: "🌊",
    text: "Deal <b>4</b> damage to <b>ALL</b> enemies.", dmg: 4, aoe: true },
  { id: "inkveil", name: "Ink Veil", cost: 1, type: "skill", rarity: "common", art: "🦑",
    text: "Gain <b>5 Block</b>. Apply <b>1 Weak</b>.", block: 5, weak: 1 },
  { id: "gullstrike", name: "Gull Strike", cost: 0, type: "attack", rarity: "common", art: "🕊️",
    text: "Deal <b>4</b> damage.", dmg: 4 },
  { id: "saltward", name: "Salt Ward", cost: 1, type: "skill", rarity: "common", art: "🧂",
    text: "Gain <b>8 Block</b>.", block: 8 },
  { id: "knotwork", name: "Knotwork", cost: 1, type: "skill", rarity: "common", art: "🪢",
    text: "Gain <b>4 Block</b>. Draw <b>1</b> card.", block: 4, draw: 1 },
  { id: "lantern", name: "Storm Lantern", cost: 2, type: "attack", rarity: "common", art: "🏮",
    text: "Deal <b>11</b> damage.", dmg: 11 },
  { id: "brinewash", name: "Brine Wash", cost: 1, type: "skill", rarity: "common", art: "🫧",
    text: "Apply <b>4 Brine</b>. Draw <b>1</b>.", brine: 4, draw: 1 },
  { id: "anchorfall", name: "Anchorfall", cost: 2, type: "attack", rarity: "uncommon", art: "⚓",
    text: "Deal <b>14</b> damage. Apply <b>1 Vulnerable</b>.", dmg: 14, vuln: 1 },
  { id: "riptide", name: "Riptide Combo", cost: 1, type: "attack", rarity: "uncommon", art: "🌀",
    text: "Deal <b>3</b> damage <b>3</b> times.", dmg: 3, hits: 3 },
  { id: "secondwind", name: "Second Wind", cost: 1, type: "skill", rarity: "uncommon", art: "💨",
    text: "Gain <b>1 Energy</b>. Draw <b>2</b> cards. Exhaust.", energy: 1, draw: 2, exhaust: true },
  { id: "cinderheart", name: "Cinder Heart", cost: 1, type: "power", rarity: "uncommon", art: "❤️‍🔥",
    text: "Gain <b>2 Strength</b> for this fight.", strength: 2 },
  { id: "glassreef", name: "Glass Reef", cost: 2, type: "skill", rarity: "uncommon", art: "🪸",
    text: "Gain <b>14 Block</b>.", block: 14 },
  { id: "sounding", name: "Sounding Line", cost: 0, type: "skill", rarity: "uncommon", art: "📏",
    text: "Apply <b>2 Vulnerable</b>. Exhaust.", vuln: 2, exhaust: true },
  { id: "krakenink", name: "Kraken Ink", cost: 2, type: "skill", rarity: "uncommon", art: "🐙",
    text: "Apply <b>2 Weak</b> and <b>6 Brine</b> to ALL.", weak: 2, brine: 6, aoe: true },
  { id: "keelhauler", name: "Keelhauler", cost: 2, type: "attack", rarity: "uncommon", art: "🪓",
    text: "Deal <b>9</b> damage. Gain <b>7 Block</b>.", dmg: 9, block: 7 },
  { id: "dawnwatch", name: "Dawn Watch", cost: 1, type: "power", rarity: "uncommon", art: "🌅",
    text: "At each turn start, gain <b>4 Block</b>.", dawnBlock: 4 },
  { id: "maelstrom", name: "Maelstrom", cost: 3, type: "attack", rarity: "rare", art: "🌪️",
    text: "Deal <b>10</b> damage to <b>ALL</b>. Apply <b>1 Vulnerable</b> to ALL.",
    dmg: 10, vuln: 1, aoe: true },
  { id: "phoenixsail", name: "Phoenix Sail", cost: 2, type: "skill", rarity: "rare", art: "⛵",
    text: "Heal <b>8 HP</b>. Draw <b>2</b>. Exhaust.", heal: 8, draw: 2, exhaust: true },
  { id: "tidecaller", name: "Tidecaller", cost: 1, type: "power", rarity: "rare", art: "🔱",
    text: "Gain <b>1 Energy</b> at each turn start.", tideEnergy: 1 },
  { id: "starfall", name: "Starfall Chart", cost: 2, type: "attack", rarity: "rare", art: "☄️",
    text: "Deal <b>6</b> damage <b>4</b> times.", dmg: 6, hits: 4 },
  { id: "goldtide", name: "Goldtide", cost: 1, type: "skill", rarity: "rare", art: "🪙",
    text: "Gain <b>25 Gold</b>. Draw <b>1</b>. Exhaust.", gold: 25, draw: 1, exhaust: true },
  { id: "leviathan", name: "Leviathan Wake", cost: 3, type: "attack", rarity: "rare", art: "🐋",
    text: "Deal <b>26</b> damage. Apply <b>8 Brine</b>.", dmg: 26, brine: 8 },
  { id: "mendednet", name: "Mended Net", cost: 1, type: "skill", rarity: "common", art: "🥅",
    text: "Gain <b>5 Block</b>. Heal <b>3 HP</b>.", block: 5, heal: 3 },
  { id: "fogbell", name: "Fog Bell", cost: 1, type: "skill", rarity: "common", art: "🔔",
    text: "Apply <b>2 Weak</b>. Gain <b>3 Block</b>.", weak: 2, block: 3 },
];

export const cardById = (id) => CARD_POOL.find((c) => c.id === id);

export function starterDeck() {
  return ["harpoon", "harpoon", "harpoon", "harpoon", "bulwark", "bulwark",
    "bulwark", "bulwark", "chart", "embertoss"].map(cardById);
}

export function rewardChoices(rng, count = 3) {
  const pool = CARD_POOL.filter((c) => c.rarity !== "starter");
  const weighted = [];
  for (const c of pool) {
    const w = c.rarity === "rare" ? 2 : c.rarity === "uncommon" ? 5 : 9;
    for (let i = 0; i < w; i++) weighted.push(c);
  }
  const picks = [];
  while (picks.length < count) {
    const c = weighted[Math.floor(rng() * weighted.length)];
    if (!picks.includes(c)) picks.push(c);
  }
  return picks;
}

export const RELICS = [
  { id: "brasscompass", name: "Brass Compass", art: "🧭", text: "Draw +1 card on turn 1." },
  { id: "emberkettle", name: "Ember Kettle", art: "🫖", text: "Heal 4 HP after each battle." },
  { id: "tidepearl", name: "Tide Pearl", art: "🦪", text: "+1 Energy on turn 1." },
  { id: "barnacleshield", name: "Barnacle Shield", art: "🐚", text: "Start each battle with 8 Block." },
  { id: "gullfeather", name: "Gull Feather", art: "🪶", text: "First card each turn costs 0." },
  { id: "saltledger", name: "Salt Ledger", art: "📒", text: "Earn 40% more gold." },
  { id: "cinderlens", name: "Cinder Lens", art: "🔍", text: "+1 Strength in every battle." },
  { id: "drownedcrown", name: "Drowned Crown", art: "👑", text: "+12 Max HP, heal 12." },
];

export const POTIONS = [
  { id: "emberflask", name: "Ember Flask", art: "🧪", text: "Deal 14 damage to ALL enemies." },
  { id: "tidevial", name: "Tide Vial", art: "💧", text: "Gain 2 Energy and draw 2." },
  { id: "kelptonic", name: "Kelp Tonic", art: "🌿", text: "Heal 12 HP." },
  { id: "brinebomb", name: "Brine Bomb", art: "💣", text: "Apply 8 Brine to ALL enemies." },
];

// Foe move lists: intent is telegraphed one turn ahead, always.
export const FOES = {
  barnacle: { name: "Barnacle Brute", art: "🦀", hp: 34, moves: [
    { kind: "attack", dmg: 7, label: "Claw Snap" },
    { kind: "defend", block: 8, label: "Shell Up" },
    { kind: "attack", dmg: 10, label: "Crush" }] },
  gull: { name: "Cutpurse Gull", art: "🐦", hp: 26, moves: [
    { kind: "attack", dmg: 5, hits: 2, label: "Double Peck" },
    { kind: "debuff", weak: 1, label: "Shriek" },
    { kind: "attack", dmg: 8, label: "Dive" }] },
  jelly: { name: "Lantern Jelly", art: "🪼", hp: 30, moves: [
    { kind: "debuff", brine: 3, label: "Sting Drift" },
    { kind: "attack", dmg: 8, label: "Pulse" },
    { kind: "buff", strength: 2, label: "Glow Brighter" }] },
  eel: { name: "Ledger Eel", art: "🐍", hp: 38, moves: [
    { kind: "attack", dmg: 9, label: "Coil Strike" },
    { kind: "attack", dmg: 6, hits: 2, label: "Twin Bite" },
    { kind: "defend", block: 10, label: "Slip Away" }] },
  hermit: { name: "Hermit Tollkeeper", art: "🐚", hp: 44, moves: [
    { kind: "attack", dmg: 11, label: "Toll Hammer" },
    { kind: "buff", strength: 2, label: "Raise the Toll" },
    { kind: "attack", dmg: 7, hits: 2, label: "Coin Barrage" }] },
  squid: { name: "Ink Squid", art: "🦑", hp: 32, moves: [
    { kind: "debuff", weak: 2, label: "Ink Cloud" },
    { kind: "attack", dmg: 10, label: "Beak Lunge" },
    { kind: "defend", block: 9, label: "Jet Back" }] },
  // Elites guard the richer charts.
  dreadclam: { name: "Dreadclam", art: "🦪", hp: 78, elite: true, moves: [
    { kind: "attack", dmg: 13, label: "Pearl Slam" },
    { kind: "defend", block: 16, label: "Seal Shut" },
    { kind: "attack", dmg: 8, hits: 3, label: "Grit Storm" }] },
  stormroc: { name: "Storm Roc", art: "🦅", hp: 70, elite: true, moves: [
    { kind: "attack", dmg: 12, hits: 2, label: "Talon Rake" },
    { kind: "buff", strength: 3, label: "Ride the Gale" },
    { kind: "attack", dmg: 17, label: "Skyfall" }] },
  // The run ends here, one way or the other.
  leviathan: { name: "The Drowned Cartographer", art: "🐙", hp: 150, boss: true, moves: [
    { kind: "attack", dmg: 14, label: "Erase a Coastline" },
    { kind: "debuff", weak: 2, brine: 4, label: "Flood the Margins" },
    { kind: "attack", dmg: 9, hits: 3, label: "Three False Norths" },
    { kind: "buff", strength: 3, label: "Redraw the World" },
    { kind: "attack", dmg: 22, label: "Final Sounding" }] },
};

export const ENCOUNTERS = [
  ["barnacle"], ["gull", "gull"], ["jelly"], ["eel"], ["squid", "gull"],
  ["hermit"], ["barnacle", "jelly"], ["eel", "squid"], ["hermit", "gull"],
];
export const ELITE_ENCOUNTERS = [["dreadclam"], ["stormroc"], ["dreadclam", "gull"]];
