// ── Dungeon Fall world: seeded RNG, procedural floors, shop stock ─────────
import { OFFENSE, MODIFIERS, DEEP_OFFENSE, DEEP_MODIFIERS, DEEP_DEPTH, ARMOR_TIERS, WEAPON_TIERS, depthScale, makeWand, bossForDepth, spellEntry, spellDisplayName, enemyKindForDepth, petPrice } from './data.js';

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
  // A sloped ridge jutting from the wall face: a staircase of chunk rects
  // whose surface slopes (mostly downhill toward the cave centre, so travel
  // flows diagonally down the shaft) with small bumps. Returns meta info;
  // the chunks themselves are the collision solids.
  const CH = 18;
  function ridge(y, side, protrusion, type = 'ridge') {
    const x0 = side === 'L' ? faceL(y) - 6 : faceR(y) - protrusion;
    const x1 = side === 'L' ? faceL(y) + protrusion : faceR(y) + 6;
    const drop = rand(rng, 36, 125) * (rng() < 0.78 ? 1 : -0.55); // +ve = tip lower than wall
    const yWall = y, yTip = y + drop;
    const meta = {
      x: Math.round(x0), y: Math.round(y), w: Math.round(x1 - x0), h: 46, type, side,
      slopeFrom: side === 'L' ? { x: x0, y: yWall } : { x: x0, y: yTip },
      slopeTo:   side === 'L' ? { x: x1, y: yTip }  : { x: x1, y: yWall },
    };
    for (let cx = x0; cx < x1; cx += CH) {
      const ccx = Math.min(cx + CH / 2, x1);
      const t = (ccx - x0) / Math.max(1, x1 - x0);
      const surfY = meta.slopeFrom.y + (meta.slopeTo.y - meta.slopeFrom.y) * t + rand(rng, -2, 5); // bumps
      add(cx, surfY, CH + 2, 46, 'ridge');
    }
    return meta;
  }

  // Flat rocky roof across the top (bottom at y=40) — you can slide along its
  // underside while flying; jagged teeth are drawn decoratively in the renderer.
  add(0, -30, width, 70, 'wallC');

  // Spawn ledge near the top-left wall.
  const spawnPlat = ridge(150, 'L', rand(rng, 460, 540), 'spawn');
  const spawn = { x: faceL(150) + 50, y: surfaceYAt(spawnPlat, faceL(150) + 50) - 60 };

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
  const bottom = { x: 0, y: height - 90, w: width, h: 90, type: 'bottom' };
  for (let bx = 0; bx < width; bx += 18) add(bx, height - 90, 20, 90, 'bottom'); // chunked so digging stays local
  chain.push(bottom);
  const portal = { x: width - 250, y: bottom.y - 96, w: 64, h: 96 };

  // Treasure ledges: short wall shelves tucked into indents along the shaft.
  const chests = [];
  const alcoveCount = 3 + Math.floor(height / 800) + Math.floor(rng() * 3);
  for (let i = 0; i < alcoveCount; i++) {
    const sd = rng() < 0.5 ? 'L' : 'R', y = rand(rng, 320, height - 300);
    const p = ridge(y, sd, rand(rng, 170, 300));
    const chestX = sd === 'L' ? p.x + p.w - 66 : p.x + 20;
    if (rng() < 0.8) chests.push({ x: chestX, y: surfaceYAt(p, chestX + 22) - 34, w: 44, h: 34, opened:false, plat:p });
  }
  chests.push({ x: portal.x - 190, y: bottom.y - 34, w: 44, h: 34, opened:false, plat:bottom });

  // Lava pools on some mid-chain ridges (not spawn/bottom).
  const lava = [];
  for (const p of chain.slice(2, -1)) {
    if (rng() < 0.3) { const lw = rand(rng, 60, 100), lx = p.x + rand(rng, 10, Math.max(11, p.w - 95)); lava.push({ x: lx, y: surfaceYAt(p, lx + lw / 2) - 10, w: lw, h: 10 }); }
  }

  if (rng() < 0.65) lava.push({ x: rand(rng, 240, 620), y: bottom.y - 10, w: rand(rng, 120, 220), h: 10 }); // boss-floor pool

  // Powder barrels: volatile defence on some ridges (and sometimes the boss floor, boss-side clear)
  const barrels = [];
  for (const rp of chain.slice(1, -1)) {
    if (rng() < 0.38) { const bx = rp.x + rand(rng, 40, Math.max(41, rp.w - 70)); const r = add(bx, surfaceYAt(rp, bx + 13) - 34, 26, 34, 'barrel'); if (rng() < 0.42) r.acid = true; barrels.push(r); }
  }
  if (rng() < 0.7) { const bx = rand(rng, 700, 880); const r = add(bx, bottom.y - 34, 26, 34, 'barrel'); if (rng() < 0.3) r.acid = true; barrels.push(r); }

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
    const sx = p.x + t * p.w;
    const kind = enemyKindForDepth(rng, depth); // Depth 5+: brutes & stalkers join the roster
    spawns.push({ x: sx, y: surfaceYAt(p, sx), kind, elite: rng() < Math.min(0.35, 0.04 + depth * 0.03), plat:p });
  }

  const boss = { x: portal.x - 360, y: bottom.y, type: bossForDepth(depth).id }; // guards the portal
  return { depth, seed, width, height, platforms, chain, spawn, spawnMeta: spawnPlat, portal, boss, barrels, chests, lava, torches, spawns };
}

/** Height of a ridge's sloped surface at world x (plain rects: their top). */
export function surfaceYAt(plat, x) {
  if (!plat?.slopeFrom) return plat?.y ?? 0;
  const t = Math.max(0, Math.min(1, (x - plat.slopeFrom.x) / Math.max(1, plat.slopeTo.x - plat.slopeFrom.x)));
  return plat.slopeFrom.y + (plat.slopeTo.y - plat.slopeFrom.y) * t;
}

/**
 * The between-floors shop as a real place: a cosy cavern chamber with a
 * counter, Frank the keeper behind it, item pedestals, and a descend shaft.
 * `shopItems` is filled in by the game when stock is generated.
 */
export function createShopFloor(depth, seed = (Math.random() * 1e9) | 0) {
  const width = 1600, height = 720;
  const platforms = [];
  const add = (x, y, w, h = 28, type = 'stone') => { const p = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.max(8, Math.round(h)), type }; platforms.push(p); return p; };
  add(0, -30, width, 70, 'wallC');                 // roof
  add(0, 0, 90, height, 'wallL');                  // walls
  add(width - 90, 0, 90, height, 'wallR');
  const floorRect = { x: 0, y: 630, w: width, h: 90, type: 'bottom' };
  for (let bx = 0; bx < width; bx += 18) add(bx, 630, 20, 90, 'bottom');
  add(640, 560, 330, 70, 'counter');               // keeper's counter
  const pedestalXs = [150, 268, 386, 502, 1000, 1118, 1236, 1354]; // 8: room for the Deep spell at Depth 5+
  for (const x of pedestalXs) add(x, 590, 64, 40, 'pedestal');
  const keeper = { x: 805, y: 630 };               // feet on the floor, behind the counter
  const shaft = { x: 1450, y: 548, w: 60, h: 82 }; // descend hole at the right end
  const entry = { x: 36, y: 524, w: 66, h: 106 };  // arch you arrived through (left)
  return {
    depth, seed, width, height, platforms, chain: [floorRect],
    spawn: { x: 120, y: 560 }, portal: entry, entry, keeper, shaft, pedestalXs,
    chests: [], lava: [], torches: [{ x: 120, y: 170 }, { x: 800, y: 110 }, { x: 1466, y: 170 }],
    spawns: [], barrels: [], isShop: true, shopItems: [],
  };
}

/**
 * Carve a chip out of a terrain rect from whichever edge the hit landed on.
 * The cavern shell (side walls + roof), the boss floor and shop furniture are indestructible.
 * Diggable rock (ridges, cave floor) erodes from the struck edge and can be
 * carved completely away — rect.dead is set when nothing is left.
 */
export function carveRect(rect, hx, hy, depth) {
  if (rect.dead) return false;
  if (rect.type === 'counter' || rect.type === 'pedestal') return false;
  if (rect.type === 'wallL' || rect.type === 'wallR' || rect.type === 'wallC' || rect.type === 'bottom') return false; // bedrock shell + boss floor
  const edges = [
    [Math.max(0, hx - rect.x), 'l'],
    [Math.max(0, rect.x + rect.w - hx), 'r'],
    [Math.max(0, hy - rect.y), 't'],
    [Math.max(0, rect.y + rect.h - hy), 'b'],
  ].sort((a, b) => a[0] - b[0]);
  for (const [, side] of edges) {
    if (side === 'l') { const amt = Math.min(depth, rect.w); if (amt >= 1) { rect.x += amt; rect.w -= amt; if (rect.w <= 0) rect.dead = true; return true; } }
    else if (side === 'r') { const amt = Math.min(depth, rect.w); if (amt >= 1) { rect.w -= amt; if (rect.w <= 0) rect.dead = true; return true; } }
    else if (side === 't') { const amt = Math.min(depth, rect.h); if (amt >= 1) { rect.y += amt; rect.h -= amt; if (rect.h <= 0) rect.dead = true; return true; } }
    else { const amt = Math.min(depth, rect.h); if (amt >= 1) { rect.h -= amt; if (rect.h <= 0) rect.dead = true; return true; } }
  }
  return false;
}

/** Interval gap between two platforms (≤0 means they overlap in x). */
export function xGap(a, b) {
  if (a.x + a.w < b.x) return b.x - (a.x + a.w);
  if (b.x + b.w < a.x) return a.x - (b.x + b.w);
  return 0;
}

// ── Shop ────────────────────────────────────────────────────────────────────
export function makeShopStock(rng, depth, { armorTier = 0, weaponTier = 0, petOwned = false } = {}) {
  const items = [];
  const price = (base, mul = 1) => Math.round((base + depth * 14) * mul);
  // Tiers 5+ (Voidforged/Abyssal gear) only appear from Depth 5 down.
  if (armorTier < ARMOR_TIERS.length - 1 && (armorTier + 1 < DEEP_DEPTH || depth >= DEEP_DEPTH)) {
    const t = ARMOR_TIERS[armorTier + 1];
    items.push({ id:'armor', kind:'armor', title:`${t.name}`, desc:`+${t.hp} max HP, ${Math.round(t.dr*100)}% damage reduction`, price: price(45 + armorTier * 40), tier: armorTier + 1 });
  }
  if (weaponTier < WEAPON_TIERS.length - 1 && (weaponTier + 1 < DEEP_DEPTH || depth >= DEEP_DEPTH)) {
    const t = WEAPON_TIERS[weaponTier + 1];
    items.push({ id:'weapon', kind:'weapon', title:`${t.name}`, desc:`Melee ${t.damage} dmg (X / gamepad X)`, price: price(38 + weaponTier * 34), tier: weaponTier + 1 });
  }
  const wand = makeWand(rng, depth + 1);
  items.push({ id:'wand', kind:'wand', title:`${wand.name}`, desc:`${wand.rarity} wand · dmg×${wand.damageMul} · ${wand.castRate}/s`, price: price(70, 0.8 + wand.damageMul * 0.5), wand });
  items.push({ id:'potion-heal', kind:'potion-heal', title:'Heal Potion', desc:'Restore 45 HP (LT / R)', price: price(18) });
  items.push({ id:'potion-shield', kind:'potion-shield', title:'Aegis Draught', desc:'+40 shield (LT / R when healthy)', price: price(22) });
  const spellPool = depth >= DEEP_DEPTH ? [...OFFENSE, ...MODIFIERS, ...DEEP_OFFENSE, ...DEEP_MODIFIERS] : [...OFFENSE, ...MODIFIERS];
  const entry = spellEntry(rng, depth, pick(rng, spellPool));
  items.push({ id:'spell', kind:'spell', title:`Spell: ${spellDisplayName(entry)}`, desc:'Add to your collection; slot it into a wand with Tab (inventory)', price: price(30), spell: entry });
  if (depth >= DEEP_DEPTH) { // guaranteed Deep-catalog spell on the extra pedestal
    const deep = spellEntry(rng, depth, pick(rng, [...DEEP_OFFENSE, ...DEEP_MODIFIERS]));
    items.push({ id:'spell-deep', kind:'spell', title:`Deep Spell: ${spellDisplayName(deep)}`, desc:'A Depth-5+ secret spell — stronger than anything sold shallower down', price: price(55), spell: deep });
  }
  // Until adopted, the pet sits on the shrine's pedestal at Depth 5+ —
  // buyable on ANY later shop visit, not just the Depth-5 one (Frank's
  // dialogue sells it too). Once owned, the shrine is back.
  if (depth >= DEEP_DEPTH && !petOwned) {
    items.push({ id:'pet', kind:'pet', title:'Adopt a Sparkwisp', desc:'A plucky spirit companion: follows you, shoots foes, phases through rock — cannot be harmed. Frank can upgrade it.', price: petPrice(depth) });
  } else {
    items.push({ id:'heal', kind:'heal', title:'Rest at the Shrine', desc:'Restore all HP', price: price(15) });
  }
  return items;
}
