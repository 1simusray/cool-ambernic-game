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
  const width = 1800, height = scale.height;
  const platforms = [];
  const add = (x, y, w, h = 28, type = 'stone') => { const p = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h, type }; platforms.push(p); return p; };

  // Spawn ledge (top-left) — always safe.
  const spawnPlat = add(40, 150, 420, 28, 'spawn');
  const spawn = { x: 120, y: spawnPlat.y - 60 };

  // Descending chain. Each next platform overlaps (or nearly touches) the
  // previous one's x-range, so the floor is always traversable.
  const chain = [spawnPlat];
  let cx = 230, cy = spawnPlat.y;
  while (cy < height - 420) {
    const w = rand(rng, 240, 380);
    cx = Math.max(w / 2 + 30, Math.min(width - w / 2 - 30, cx + rand(rng, -260, 260)));
    cy += rand(rng, 150, 230);
    chain.push(add(cx - w / 2, cy, w));
  }
  // Bottom floor + portal.
  const bottom = add(0, height - 90, width, 90, 'bottom');
  chain.push(bottom);
  const portal = { x: width - 260, y: bottom.y - 96, w: 64, h: 96 };

  // Side alcoves / detours (greed: chest platforms off the main path).
  const chests = [];
  const alcoveCount = 3 + Math.floor(height / 800) + Math.floor(rng() * 3); // longer floors hide more treasure
  for (let i = 0; i < alcoveCount; i++) {
    const w = rand(rng, 150, 240), x = rand(rng, 30, width - w - 30), y = rand(rng, 300, height - 260);
    const p = add(x, y, w);
    if (rng() < 0.75) chests.push({ x: x + w / 2 - 22, y: y - 34, w: 44, h: 34, opened:false, plat:p });
  }
  // A chest on the bottom floor guards the portal too.
  chests.push({ x: portal.x - 190, y: bottom.y - 34, w: 44, h: 34, opened:false, plat:bottom });

  // Lava pools on some mid-chain platforms (not spawn/bottom).
  const lava = [];
  for (const p of chain.slice(2, -1)) {
    if (rng() < 0.28) lava.push({ x: p.x + rand(rng, 10, Math.max(11, p.w - 90)), y: p.y - 10, w: rand(rng, 60, 100), h: 10 });
  }

  // Torches / decoration anchors on chain platforms.
  const torches = chain.filter((_, i) => i % 2 === 0).map(p => ({ x: p.x + rand(rng, 24, Math.max(25, p.w - 24)), y: p.y - 44 }));

  // Monster spawns: on chain platforms below the spawn ledge.
  const spawns = [];
  const hostPlats = chain.slice(1);
  for (let i = 0; i < scale.count; i++) {
    const p = pick(rng, hostPlats);
    const roll = rng();
    const kind = depth >= 2 && roll < 0.22 ? 'spitter' : roll < 0.52 ? 'bat' : 'crawler';
    spawns.push({ x: p.x + rand(rng, 30, Math.max(31, p.w - 30)), y: p.y, kind, elite: rng() < Math.min(0.35, 0.04 + depth * 0.03), plat:p });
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
