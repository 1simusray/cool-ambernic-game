// ── AMBERNIC world: seeded RNG, procedural downward floors, shop stock ────
import { OFFENSE, MODIFIERS, ARMOR_TIERS, WEAPON_TIERS, depthScale, makeWand } from './data.js';

/** Deterministic RNG (mulberry32) so a seed always builds the same floor. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = (rng, lo, hi) => lo + rng() * (hi - lo);
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

/**
 * A floor is a vertical shaft: a guaranteed-descendable chain of platforms
 * from the spawn (top) to the portal (bottom), plus side alcoves, treasure
 * chests, lava pools, torches and monster spawns.
 */
export function createFloor(depth, seed = (Math.random() * 1e9) | 0) {
  const rng = mulberry32(seed);
  const scale = depthScale(depth);
  const width = 1600, height = scale.height;
  const platforms = [];
  const add = (x, y, w, h = 28, type = 'stone') => { const p = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.max(8, Math.round(h)), type }; platforms.push(p); return p; };

  // ── Cave walls: stacked segments down both sides. Varying widths carve
  // indents/notches into the wall face; ridges protrude from the face. ──
  const wallL = [], wallR = [];
  let wy = 0;
  while (wy < height) { const h = rand(rng, 190, 330); wallL.push(add(0, wy, rand(rng, 80, 270), Math.min(h, height - wy), 'wallL')); wy += h; }
  wy = 0;
  while (wy < height) { const h = rand(rng, 190, 330); const w = rand(rng, 80, 270); wallR.push(add(width - w, wy, w, Math.min(h, height - wy), 'wallR')); wy += h; }
  const faceL = y => (wallL.find(sg => y >= sg.y && y < sg.y + sg.h) || wallL[wallL.length - 1]).w;
  const faceR = y => { const sg = wallR.find(sg => y >= sg.y && y < sg.y + sg.h) || wallR[wallR.length - 1]; return sg.x; };
  // A ridge ledge sticking out of the wall face (protrusion beyond the face).
  const ridge = (y, side, protrusion, type = 'ridge') =>
    side === 'L' ? add(faceL(y) - 6, y, protrusion + 6, 30, type)
                 : add(faceR(y) - protrusion, y, protrusion + 6, 30, type);

  // Flat rocky roof across the top (bottom at y=40) — you can slide along its
  // underside while flying; jagged teeth are drawn decoratively in the renderer.
  add(0, -30, width, 70, 'wallC');

  // Spawn ledge near the top-left wall.
  const spawnPlat = ridge(150, 'L', rand(rng, 460, 540), 'spawn');
  const spawn = { x: faceL(150) + 50, y: spawnPlat.y - 60 };

  // Descending chain of wall ridges, mostly alternating sides. You drop (and
  // fly — hold jump) from ridge to ridge; the tips nearly meet mid-cave.
  const chain = [spawnPlat];
  let cy = 150, side = 'L';
  while (cy < height - 430) {
    cy += rand(rng, 150, 225);
    side = rng() < 0.82 ? (side === 'L' ? 'R' : 'L') : side;
    chain.push(ridge(cy, side, rand(rng, 520, 680)));
  }
  // Bottom floor + portal.
  const bottom = add(0, height - 90, width, 90, 'bottom');
  chain.push(bottom);
  const portal = { x: width - 250, y: bottom.y - 96, w: 64, h: 96 };

  // Treasure ledges: short wall shelves tucked into indents along the shaft.
  const chests = [];
  const alcoveCount = 3 + Math.floor(height / 800) + Math.floor(rng() * 3);
  for (let i = 0; i < alcoveCount; i++) {
    const sd = rng() < 0.5 ? 'L' : 'R', y = rand(rng, 320, height - 300);
    const p = ridge(y, sd, rand(rng, 170, 300));
    if (rng() < 0.8) chests.push({ x: sd === 'L' ? p.x + p.w - 66 : p.x + 20, y: y - 34, w: 44, h: 34, opened:false, plat:p });
  }
  chests.push({ x: portal.x - 190, y: bottom.y - 34, w: 44, h: 34, opened:false, plat:bottom });

  // Lava pools on some mid-chain ridges (not spawn/bottom).
  const lava = [];
  for (const p of chain.slice(2, -1)) {
    if (rng() < 0.3) lava.push({ x: p.x + rand(rng, 10, Math.max(11, p.w - 95)), y: p.y - 10, w: rand(rng, 60, 100), h: 10 });
  }

  // Torches mounted on the wall faces.
  const torches = [];
  for (const sg of wallL) if (rng() < 0.55) torches.push({ x: sg.w - 14, y: sg.y + rand(rng, 30, Math.max(31, sg.h - 70)) });
  for (const sg of wallR) if (rng() < 0.55) torches.push({ x: sg.x + 6, y: sg.y + rand(rng, 30, Math.max(31, sg.h - 70)) });

  // Monster spawns on chain ridges, out beyond the wall face.
  const spawns = [];
  const hostPlats = chain.slice(1);
  for (let i = 0; i < scale.count; i++) {
    const p = pick(rng, hostPlats);
    const t = p.type === 'bottom' ? rand(rng, 0.15, 0.8) : p.x < 340 ? rand(rng, 0.42, 0.88) : rand(rng, 0.14, 0.58);
    const roll = rng();
    const kind = depth >= 2 && roll < 0.22 ? 'spitter' : roll < 0.52 ? 'bat' : 'crawler';
    spawns.push({ x: p.x + t * p.w, y: p.y, kind, elite: rng() < Math.min(0.35, 0.04 + depth * 0.03), plat:p });
  }

  return { depth, seed, width, height, platforms, chain, spawn, portal, chests, lava, torches, spawns };
}

/** Interval gap between two platforms (≤0 means they overlap in x). */
export function xGap(a, b) {
  if (a.x + a.w < b.x) return b.x - (a.x + a.w);
  if (b.x + b.w < a.x) return a.x - (b.x + b.w);
  return 0;
}

// ── Shop ────────────────────────────────────────────────────────────────────
export function makeShopStock(rng, depth, { armorTier = 0, weaponTier = 0 } = {}) {
  const items = [];
  const price = (base, mul = 1) => Math.round((base + depth * 14) * mul);
  if (armorTier < ARMOR_TIERS.length - 1) {
    const t = ARMOR_TIERS[armorTier + 1];
    items.push({ id:'armor', kind:'armor', title:`${t.name}`, desc:`+${t.hp} max HP, ${Math.round(t.dr*100)}% damage reduction`, price: price(45 + armorTier * 40), tier: armorTier + 1 });
  }
  if (weaponTier < WEAPON_TIERS.length - 1) {
    const t = WEAPON_TIERS[weaponTier + 1];
    items.push({ id:'weapon', kind:'weapon', title:`${t.name}`, desc:`Melee ${t.damage} dmg (X / gamepad X)`, price: price(38 + weaponTier * 34), tier: weaponTier + 1 });
  }
  const wand = makeWand(rng, depth + 1);
  items.push({ id:'wand', kind:'wand', title:`${wand.name}`, desc:`${wand.rarity} wand · dmg×${wand.damageMul} · ${wand.castRate}/s`, price: price(70, 0.8 + wand.damageMul * 0.5), wand });
  items.push({ id:'potion-heal', kind:'potion-heal', title:'Heal Potion', desc:'Restore 45 HP (LT / R)', price: price(18) });
  items.push({ id:'potion-shield', kind:'potion-shield', title:'Aegis Draught', desc:'+40 shield (LT / R when healthy)', price: price(22) });
  const spellId = pick(rng, [...OFFENSE, ...MODIFIERS]);
  items.push({ id:'spell', kind:'spell', title:`Spell: ${spellId}`, desc:'Add to your collection; slot it into a wand below', price: price(30), spell: spellId });
  items.push({ id:'heal', kind:'heal', title:'Rest at the Shrine', desc:'Restore all HP', price: price(15) });
  return items;
}
