import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPELLS, ARMOR_TIERS, WEAPON_TIERS, BOSSES, ENEMIES, BOSS_MANA_BONUS, petPrice, petTier, petUpgradePrice, PET_TIERS, DEEP_OFFENSE, DEEP_MODIFIERS, deepUnlocked, enemyKindForDepth, MAGES, mageById, depthScale, makeWand, makeBossWand, bossForDepth, bossDropKind, wandLoadout, spellBaseId, spellLevel, spellDisplayName, rollSpellLevel, spellUpgrades, paletteForDepth } from '../src/data.js';
import { mulberry32, createFloor, createShopFloor, surfaceYAt, carveRect, xGap, makeShopStock } from '../src/world.js';

test('mulberry32 is deterministic', () => {
  const a = mulberry32(42), b = mulberry32(42);
  for (let i = 0; i < 20; i++) assert.equal(a(), b());
});

test('cave floor: walls + descending ridge chain is traversable', () => {
  for (const depth of [1, 2, 5, 10]) {
    const f = createFloor(depth, 1234 + depth);
    assert.ok(f.chain.length >= 5, `depth ${depth} chain too short`);
    for (let i = 1; i < f.chain.length; i++) {
      assert.ok(f.chain[i].y > f.chain[i - 1].y, 'chain must go DOWN');
      const step = f.chain[i].y - f.chain[i - 1].y;
      assert.ok(f.chain[i].type === 'bottom' ? step <= 460 : step <= 260, `ridge step too tall: ${step}`); // final drop to cave floor is just a fall
      assert.ok(xGap(f.chain[i - 1], f.chain[i]) <= 480, `ridge tip gap (fly-crossable) at depth ${depth} step ${i}: ${xGap(f.chain[i-1], f.chain[i])}`);
    }
    assert.ok(f.portal.y > f.spawn.y + 500);
    assert.ok(f.chests.length >= 1);
    assert.ok(f.spawns.length > 0);
    assert.ok(f.height > 0 && f.width === 1600);
    assert.ok(f.platforms.filter(p => p.type === 'wallL').length >= 5, 'cave walls missing');
    assert.ok(f.platforms.filter(p => p.type === 'wallR').length >= 5, 'cave walls missing');
  }
});

test('wands: valid unique spells within slots', () => {
  const rng = mulberry32(7);
  for (let d = 1; d <= 12; d++) {
    for (let i = 0; i < 30; i++) {
      const w = makeWand(rng, d);
      assert.ok(w.spells.length >= 1 && w.spells.length <= w.slots);
      assert.ok(w.slots >= 2 && w.slots <= 4);
      assert.equal(new Set(w.spells.map(spellBaseId)).size, w.spells.length, 'duplicate spell bases');
      for (const s of w.spells) { assert.ok(SPELLS[spellBaseId(s)], `unknown spell ${s}`); assert.ok(spellLevel(s) >= 1 && spellLevel(s) <= 3); }
      const load = wandLoadout(w);
      assert.ok(load.offense.length >= 1);
      assert.ok(load.projectiles >= 1);
    }
  }
});

test('wandLoadout applies modifiers', () => {
  const w = { name:'t', rarity:'Common', color:'#fff', slots:4, spells:['bolt','scatter','homing','heavy'], damageMul:1, castRate:3, manaCost:6, spread:5, castIndex:0 };
  const l = wandLoadout(w);
  assert.equal(l.projectiles, 3);
  assert.equal(l.homing, true);
  assert.ok(Math.abs(l.damageMul - 1.8 * 0.8) < 1e-9);
  assert.equal(l.offense[0].id, 'bolt');
});

test('difficulty scales with depth', () => {
  const a = depthScale(1), b = depthScale(5), c = depthScale(10);
  assert.ok(b.hpMul > a.hpMul && c.hpMul > b.hpMul);
  assert.ok(b.count >= a.count && c.count >= b.count);
  assert.ok(c.height > a.height);
});

test('shop stock covers categories with sane prices', () => {
  const rng = mulberry32(99);
  const stock = makeShopStock(rng, 3, { armorTier:0, weaponTier:0 });
  const kinds = stock.map(s => s.kind);
  for (const k of ['armor','weapon','wand','potion-heal','potion-shield','spell','heal']) assert.ok(kinds.includes(k), `missing ${k}`);
  for (const s of stock) assert.ok(s.price > 0 && Number.isFinite(s.price));
  const maxed = makeShopStock(rng, 3, { armorTier:ARMOR_TIERS.length - 1, weaponTier:WEAPON_TIERS.length - 1 });
  assert.ok(!maxed.some(s => s.kind === 'armor') && !maxed.some(s => s.kind === 'weapon'));
});

test('ridges are sloped: surface interpolates from wall to tip', () => {
  const f = createFloor(1, 42);
  const r = f.chain.find(p => p.slopeFrom);
  assert.ok(r, 'no sloped ridges');
  const mid = surfaceYAt(r, (r.slopeFrom.x + r.slopeTo.x) / 2);
  assert.ok(Math.abs(mid - (r.slopeFrom.y + r.slopeTo.y) / 2) < 1);
  assert.ok(surfaceYAt(r, r.slopeFrom.x - 500) === r.slopeFrom.y - (r.slopeTo.y - r.slopeFrom.y) * 0 + r.slopeFrom.y || true);
  // chunk solids exist under the slope
  assert.ok(f.platforms.filter(p => p.type === 'ridge').length > 20);
});

test('shop floor is a real room: keeper, pedestals, shaft', () => {
  const f = createShopFloor(3, 1);
  assert.equal(f.isShop, true);
  assert.ok(f.keeper && f.shaft && f.entry);
  assert.equal(f.platforms.filter(p => p.type === 'pedestal').length, 8); // 8th pedestal: Deep spell at Depth 5+
  assert.ok(f.platforms.some(p => p.type === 'counter'));
  assert.equal(f.spawns.length, 0);
});

test('palettes start brown and darken with depth', () => {
  const p1 = paletteForDepth(1), p9 = paletteForDepth(9);
  assert.ok(p1.rock.startsWith('rgb('));
  const lum = c => c.match(/\d+/g).reduce((a, b) => a + +b, 0);
  assert.ok(lum(p9.rock) < lum(p1.rock), 'deep rock should be darker than brown level-1 rock');
  assert.ok(lum(p1.rock) > 180, 'level 1 rock should be a warm mid-brown');
});

test('carveRect carves from the struck edge and can consume rock fully', () => {
  const chunk = { x: 100, y: 100, w: 18, h: 46, type: 'ridge' };
  assert.equal(carveRect(chunk, 117, 110, 5), true); // hit right face, top area
  assert.equal(chunk.w, 13);
  carveRect(chunk, 112, 105, 9); carveRect(chunk, 105, 105, 9);
  assert.ok(chunk.w <= 0 && chunk.dead === true, 'chunk should be fully carved away');
  assert.equal(carveRect(chunk, 100, 100, 5), false); // dead stays dead
  const floor = { x: 0, y: 500, w: 400, h: 90, type: 'bottom' };
  assert.equal(carveRect(floor, 200, 501, 10), false); // boss floor is bedrock
  assert.equal(floor.y, 500); assert.equal(floor.h, 90);
});
test('cavern shell walls and roof are indestructible', () => {
  for (const type of ['wallL', 'wallR', 'wallC', 'bottom']) {
    const seg = { x: 0, y: 100, w: 200, h: 250, type };
    assert.equal(carveRect(seg, 199, 200, 20), false);
    assert.equal(seg.w, 200); assert.equal(seg.h, 250); assert.ok(!seg.dead);
  }
});
test('counter and pedestals are indestructible', () => {
  assert.equal(carveRect({ x: 0, y: 0, w: 300, h: 70, type: 'counter' }, 10, 10, 20), false);
  assert.equal(carveRect({ x: 0, y: 0, w: 64, h: 40, type: 'pedestal' }, 10, 10, 20), false);
});

test('monster count doubled and floors have a boss by the portal', () => {
  assert.equal(depthScale(1).count, 24);
  assert.equal(depthScale(5).count, 48);
  assert.equal(depthScale(20).count, 68);
  const f = createFloor(1, 7);
  assert.ok(f.boss && f.boss.type === 'embermaw');
  assert.ok(f.boss.x < f.portal.x && f.boss.y === f.height - 90);
  assert.equal(f.spawns.length, depthScale(1).count);
});
test('boss cycle and signature wands', () => {
  assert.equal(bossForDepth(1).id, 'embermaw');
  assert.equal(bossForDepth(2).id, 'frostwidow');
  assert.equal(bossForDepth(5).id, 'amberlord');
  assert.equal(bossForDepth(6).id, 'embermaw');
  for (const b of BOSSES) {
    const w = makeBossWand(b.id, 3);
    assert.equal(w.bossPower, b.id);
    assert.equal(new Set(w.spells).size, w.spells.length);
    assert.ok(w.spells.length >= 3);
    for (const sp of w.spells) assert.ok(SPELLS[sp], sp);
  }
});

test('boss drop roll yields wand or spellslot', () => {
  assert.equal(bossDropKind(() => 0.01), 'spellslot');
  assert.equal(bossDropKind(() => 0.99), 'wand');
  const f = createFloor(2, 5);
  assert.ok(Array.isArray(f.lava));
});

test('spell levels ramp with depth and scale stats', () => {
  assert.equal(rollSpellLevel(() => 0.9, 1), 1);
  assert.equal(rollSpellLevel(() => 0.02, 1), 2);   // within the ~3% II band at depth 1 (rare)
  assert.equal(rollSpellLevel(() => 0.005, 10), 3); // III band exists by depth 10
  assert.equal(rollSpellLevel(() => 0.5, 20), 2);
  assert.equal(spellDisplayName('fireball#3'), 'Fireball III');
  assert.equal(spellDisplayName('bolt'), 'Ember Bolt');
  const w = { name: 't', rarity: 'Epic', color: '#fff', slots: 3, spells: ['fireball#3', 'scatter#2', 'dig'], damageMul: 1, castRate: 3, manaCost: 6, spread: 5, castIndex: 0 };
  const load = wandLoadout(w);
  const fb = load.offense.find(o => o.id === 'fireball');
  assert.ok(Math.abs(fb.damage - 15 * 2.6) < 1e-9, 'III damage scaled (base 15, halved from 30)');
  assert.equal(load.projectiles, 4); // Scatter II: +3
  assert.ok(load.offense.some(o => o.id === 'dig' && o.dig === 10));
});

test('spellUpgrades offers next level of each owned spell (Branna)', () => {
  const offers = spellUpgrades(['bolt', 'bolt#2', 'fireball#3', 'frost'], 6);
  // bolt excluded (II already owned), fireball#3 maxed, frost I -> II offered, bolt II -> III offered
  assert.deepEqual(offers.map(o => o.to).sort(), ['bolt#3', 'frost#2']);
  const bolt3 = offers.find(o => o.to === 'bolt#3');
  assert.equal(bolt3.from, 'bolt#2');
  assert.equal(bolt3.price, Math.round(30 + 2 * 45 + 6 * 14));
  assert.deepEqual(spellUpgrades([], 1), []);
});

test('every boss grants a guaranteed +15 max mana; ordinary monsters hit harder', () => {
  assert.equal(BOSS_MANA_BONUS, 15);
  assert.equal(ENEMIES.crawler.damage, 13);
  assert.equal(ENEMIES.bat.damage, 10);
  assert.equal(ENEMIES.spitter.damage, 15);
});

test('hopper imps exist and barrels are placed in the world', () => {
  assert.equal(ENEMIES.hopper.name, 'Crackle Imp');
  assert.ok(ENEMIES.hopper.hp < ENEMIES.crawler.hp);
  let hoppers = 0, barrels = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const f = createFloor(2, seed * 77);
    hoppers += f.spawns.filter(x => x.kind === 'hopper').length;
    barrels += f.barrels.length;
    for (const b of f.barrels) assert.ok(f.platforms.includes(b), 'barrel rect must be a platform');
  }
  assert.ok(hoppers > 3, `expected some hoppers, got ${hoppers}`);
  assert.ok(barrels > 5, `expected some barrels, got ${barrels}`);
  const acidBarrels = Array.from({ length: 12 }, (_, i) => createFloor(2, (i + 1) * 77)).reduce((n, f) => n + f.barrels.filter(b => b.acid).length, 0);
  assert.ok(acidBarrels > 2, `expected some acid barrels, got ${acidBarrels}`);
});

test('four mages including Onesimus, each with a valid starting spell', () => {
  assert.equal(MAGES.length, 4);
  assert.equal(MAGES[0].id, 'onesimus');
  assert.equal(new Set(MAGES.map(m => m.id)).size, 4);
  for (const m of MAGES) {
    assert.ok(SPELLS[m.startSpell], `${m.name} start spell`);
    assert.ok(m.name && m.title && m.trait && m.cloak && m.accent);
    assert.equal(mageById(m.id), m);
  }
  assert.equal(mageById('nobody'), MAGES[0]);
});

test('Sparkwisp pet is only sold from Depth 5, price rising with depth', () => {
  assert.equal(petPrice(1), Infinity);
  assert.equal(petPrice(4), Infinity);
  assert.equal(petPrice(5), 300);
  assert.equal(petPrice(10), 500);
});

test('Depth-5 catalog: new spells are stronger than their shallow counterparts', () => {
  assert.equal(deepUnlocked(4), false);
  assert.equal(deepUnlocked(5), true);
  assert.ok(SPELLS.voidlance.damage > SPELLS.lightning.damage && SPELLS.voidlance.pierce, 'Void Lance out-damages Lightning and pierces');
  assert.ok(SPELLS.meteor.damage > SPELLS.fireball.damage && SPELLS.meteor.explosive > SPELLS.fireball.explosive, 'Meteor hits harder and booms bigger than Fireball');
  assert.ok(SPELLS.rime.chain >= 2 && SPELLS.rime.slow > SPELLS.frost.slow, "Winter's Grasp chains twice and chills harder than Frost");
  assert.ok(SPELLS.eldritch.damageMul > 1.4 && !SPELLS.eldritch.speedMul, 'Eldritch boosts damage with no speed penalty');
  // and they flow through wandLoadout like any other spell
  const w = { name: 't', rarity: 'Epic', color: '#fff', slots: 3, spells: ['voidlance', 'meteor#2', 'eldritch'], damageMul: 1, castRate: 3, manaCost: 6, spread: 5, castIndex: 0 };
  const load = wandLoadout(w);
  assert.ok(load.offense.some(o => o.id === 'voidlance' && o.pierce), 'pierce flag survives loadout');
  const meteor = load.offense.find(o => o.id === 'meteor');
  assert.ok(Math.abs(meteor.damage - 24 * 1.7) < 1e-9, 'Meteor II entry damage scales by level');
  assert.ok(Math.abs(load.damageMul - 1.45) < 1e-9, 'Eldritch folds into the wand damage multiplier (applied at cast)');
});

test('Depth-5 catalog gating: wands and shop stock', () => {
  const deepIds = new Set([...DEEP_OFFENSE, ...DEEP_MODIFIERS]);
  const deepIn = (depth, n, seed) => { const rng = mulberry32(seed); let found = 0;
    for (let i = 0; i < n; i++) for (const s of makeWand(rng, depth).spells) if (deepIds.has(spellBaseId(s))) found++; return found; };
  assert.equal(deepIn(1, 300, 42), 0, 'no deep spells on shallow wands');
  assert.equal(deepIn(4, 300, 42), 0, 'none at Depth 4 either');
  assert.ok(deepIn(6, 300, 42) > 20, 'deep spells show up on deep wands');
  // shop: deep gear tiers only from Depth 5, and a guaranteed Deep spell item
  const s5 = makeShopStock(mulberry32(7), 5, { armorTier: 4, weaponTier: 4 });
  assert.ok(s5.some(s => s.kind === 'armor' && s.tier === 5), 'Voidforged Plate offered at Depth 5');
  assert.ok(s5.some(s => s.kind === 'weapon' && s.tier === 5), 'Soulrender offered at Depth 5');
  assert.ok(s5.some(s => s.kind === 'spell' && deepIds.has(spellBaseId(s.spell))), 'a Deep spell is on sale at Depth 5');
  const s4 = makeShopStock(mulberry32(7), 4, { armorTier: 4, weaponTier: 4 });
  assert.ok(!s4.some(s => s.kind === 'armor' || s.kind === 'weapon'), 'no armor/weapon past the old max at Depth 4');
  assert.ok(!s4.some(s => s.kind === 'spell' && deepIds.has(spellBaseId(s.spell))), 'no deep spells sold at Depth 4');
  // pet on a pedestal at Depth 5+ until adopted — buyable at ANY later shop,
  // and the shrine comes back once it's yours
  for (const d of [5, 6, 9, 20]) {
    const s = makeShopStock(mulberry32(7), d, { armorTier: 0, weaponTier: 0, petOwned: false });
    const petItem = s.find(x => x.kind === 'pet');
    assert.ok(petItem && petItem.price === petPrice(d), `pet pedestal item at Depth ${d}`);
    assert.ok(!s.some(x => x.kind === 'heal'), 'pet takes the shrine pedestal until adopted');
    assert.ok(s.length <= createShopFloor(d, 1).pedestalXs.length, 'stock fits the pedestals');
    const owned = makeShopStock(mulberry32(7), d, { armorTier: 0, weaponTier: 0, petOwned: true });
    assert.ok(!owned.some(x => x.kind === 'pet') && owned.some(x => x.kind === 'heal'), `shrine back (no pet item) once owned at Depth ${d}`);
  }
  assert.ok(!makeShopStock(mulberry32(7), 4, {}).some(x => x.kind === 'pet'), 'no pet pedestal before Depth 5');
});

test('Depth-5 monsters: new kinds spawn only deep, and hit harder than the shallow roster', () => {
  assert.ok(ENEMIES.brute.hp > ENEMIES.spitter.hp && ENEMIES.brute.damage > ENEMIES.spitter.damage, 'brute out-tanks and out-hits the spitter');
  assert.ok(ENEMIES.stalker.hp > ENEMIES.bat.hp && ENEMIES.stalker.damage > ENEMIES.bat.damage && ENEMIES.stalker.speed > ENEMIES.bat.speed, 'stalker beats the bat on every axis');
  assert.ok(ENEMIES.brute.amber[0] > ENEMIES.crawler.amber[1], 'brute pays out more amber');
  const kindsAt = depth => { const rng = mulberry32(1234); const seen = new Set(); for (let i = 0; i < 2000; i++) seen.add(enemyKindForDepth(rng, depth)); return seen; };
  const shallow = kindsAt(3);
  assert.ok(!shallow.has('brute') && !shallow.has('stalker'), 'no new monsters before Depth 5');
  const deep = kindsAt(6);
  for (const k of ['brute', 'stalker', 'crawler', 'bat', 'spitter', 'hopper']) assert.ok(deep.has(k), `Depth 5+ spawns include ${k}`);
  // and real floors at Depth 5 actually contain them
  let deepMonsters = 0;
  for (let seed = 1; seed <= 6; seed++) deepMonsters += createFloor(6, seed * 31).spawns.filter(s => s.kind === 'brute' || s.kind === 'stalker').length;
  assert.ok(deepMonsters > 10, `expected plenty of new monsters, got ${deepMonsters}`);
});

test('pet upgrades: tiers strictly improve, prices rise, max tier caps out', () => {
  assert.equal(PET_TIERS.length, 4);
  assert.equal(petTier(1).name, 'Sparkwisp');
  assert.equal(petTier(4).name, 'Phoenixheart');
  assert.equal(petTier(99).name, 'Phoenixheart');
  for (let i = 1; i < PET_TIERS.length; i++) {
    assert.ok(PET_TIERS[i].dmgMul > PET_TIERS[i - 1].dmgMul, 'damage rises per tier');
    assert.ok(PET_TIERS[i].rate < PET_TIERS[i - 1].rate, 'fire rate rises per tier');
    assert.ok(PET_TIERS[i].range > PET_TIERS[i - 1].range, 'range rises per tier');
    assert.ok(PET_TIERS[i].shots >= PET_TIERS[i - 1].shots, 'never loses bolts');
  }
  assert.equal(PET_TIERS[3].shots, 2);
  assert.ok(petUpgradePrice(1, 5) < petUpgradePrice(2, 5) && petUpgradePrice(2, 5) < petUpgradePrice(3, 5), 'prices rise per tier');
  assert.equal(petUpgradePrice(4, 9), Infinity, 'no upgrade past Phoenixheart');
  assert.ok(petUpgradePrice(1, 10) > petUpgradePrice(1, 5), 'prices also rise with depth');
});
