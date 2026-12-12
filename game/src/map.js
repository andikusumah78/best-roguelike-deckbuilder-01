// map.js — seeded branching chart of rooms. One road always ends at the
// boss; every run's chart is drawn from its seed, so no two sails match.

export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(rng, arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const NODE_META = {
  battle: { art: "⚔️", label: "BATTLE" },
  elite: { art: "💀", label: "ELITE" },
  rest: { art: "🔥", label: "REST" },
  shop: { art: "🪙", label: "SHOP" },
  event: { art: "❓", label: "EVENT" },
  boss: { art: "🐙", label: "THE CARTOGRAPHER" },
};

const FLOORS = 9; // room floors below the boss floor

function pickKind(rng, floor) {
  if (floor === 0) return "battle";
  if (floor === FLOORS - 1) return rng() < 0.55 ? "rest" : "shop";
  const r = rng();
  if (r < 0.46) return "battle";
  if (r < 0.58) return floor >= 3 ? "elite" : "battle";
  if (r < 0.72) return "event";
  if (r < 0.86) return "rest";
  return "shop";
}

// Returns { nodes, edges, bossId, startIds } with x/y in 0..1 chart space.
export function generateMap(seed) {
  const rng = makeRng(seed);
  const nodes = [];
  const rows = [];
  let id = 0;
  for (let floor = 0; floor < FLOORS; floor++) {
    const count = floor === 0 ? 3 : 3 + Math.floor(rng() * 2); // 3-4 wide
    const row = [];
    for (let i = 0; i < count; i++) {
      const node = {
        id: id++, floor, kind: pickKind(rng, floor),
        x: (i + 1) / (count + 1) + (rng() - 0.5) * 0.07,
        y: 0.94 - floor * 0.082,
        next: [], done: false,
      };
      row.push(node); nodes.push(node);
    }
    rows.push(row);
  }
  const boss = { id: id++, floor: FLOORS, kind: "boss", x: 0.5, y: 0.145, next: [], done: false };
  nodes.push(boss);
  // Wire each room to 1-2 rooms on the floor above, nearest first, then
  // guarantee every upper room has at least one road into it.
  for (let floor = 0; floor < FLOORS; floor++) {
    const above = floor + 1 < FLOORS ? rows[floor + 1] : [boss];
    for (const node of rows[floor]) {
      const sorted = above.slice().sort((a, b) =>
        Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng() < 0.55) node.next.push(sorted[1].id);
    }
    for (const up of above) {
      if (!rows[floor].some((n) => n.next.includes(up.id))) {
        const nearest = rows[floor].slice().sort((a, b) =>
          Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        nearest.next.push(up.id);
      }
    }
  }
  return { nodes, bossId: boss.id, startIds: rows[0].map((n) => n.id) };
}

export function nodeById(map, id) {
  return map.nodes.find((n) => n.id === id);
}
