// ── Dungeon Fall data: spells, wands, scaling ─────────────────────────────
// Pure data + generators (no DOM), so it is unit-testable in Node.

export const SPELLS = {
  bolt:     { id:'bolt',     name:'Ember Bolt',  kind:'offense',  damage:14, mana:6,  cooldown:0.22, speed:640, gravity:0,   radius:5,  color:'#ffd166', desc:'Reliable magic bolt.' },
  fireball: { id:'fireball', name:'Fireball',    kind:'offense',  damage:15, mana:14, cooldown:0.45, speed:460, gravity:260, radius:9,  color:'#ff7b3d', explosive:95, desc:'Explosive lobbed fireball. Mind your feet.' },
  frost:    { id:'frost',    name:'Frost Shard', kind:'offense',  damage:8,  mana:8,  cooldown:0.20, speed:600, gravity:0,   radius:5,  color:'#8be9ff', slow:0.45, slowTime:2, desc:'Chills monsters, slowing them.' },
  lightning:{ id:'lightning',name:'Arc Lightning',kind:'offense', damage:26, mana:16, cooldown:0.5,  speed:1050,gravity:0,   radius:6,  color:'#c9a7ff', chain:1, desc:'Fast arc that chains to a second foe.' },
  dig:      { id:'dig',      name:'Digging Bolt',kind:'offense',  damage:8,  mana:10, cooldown:0.3,  speed:580, gravity:0,   radius:6,  color:'#e0aa6e', dig:10, desc:'Weak vs monsters; tears rock at ~75% of a classic Fireball blast.' },
  // ── Deep catalog: only found at Depth 5+, strictly stronger than the
  // shallow spells above (more damage, plus extra effects). ──
  voidlance:{ id:'voidlance',name:'Void Lance',  kind:'offense',  damage:30, mana:16, cooldown:0.42,speed:950, gravity:0,   radius:6,  color:'#b388ff', pierce:true, desc:'Depth-5+ spell: a piercing lance that skewers every monster in its path.' },
  meteor:   { id:'meteor',   name:'Meteor',      kind:'offense',  damage:24, mana:20, cooldown:0.7, speed:430, gravity:520, radius:11, color:'#ff5a3d', explosive:135, desc:'Depth-5+ spell: a huge lobbed meteor — more damage and boom than Fireball.' },
  rime:     { id:'rime',     name:"Winter's Grasp",kind:'offense',damage:16, mana:18, cooldown:0.55,speed:640, gravity:0,   radius:6,  color:'#a5f3ff', slow:0.6, slowTime:2.5, chain:2, desc:'Depth-5+ spell: arcs between foes, chilling everything it touches.' },
  // modifiers — always apply while slotted in the wand
  scatter:  { id:'scatter',  name:'Scatter',     kind:'modifier', projectiles:2, damageMul:0.8, manaMul:1.5, desc:'+2 projectiles, wider spread, a bit weaker each.' },
  homing:   { id:'homing',   name:'Homing',      kind:'modifier', desc:'Projectiles bend slightly toward nearby monsters (weak).' },
  pierce:   { id:'pierce',   name:'Pierce',      kind:'modifier', desc:'Projectiles pass through monsters.' },
  heavy:    { id:'heavy',    name:'Heavy',       kind:'modifier', damageMul:1.8, manaMul:1.6, speedMul:0.8, desc:'Much heavier hits, slower shots.' },
  eldritch: { id:'eldritch', name:'Eldritch',    kind:'modifier', damageMul:1.45, manaMul:1.35, desc:'Depth-5+ modifier: +45% damage, +35% mana cost, no speed penalty.' },
};
export const OFFENSE = ['bolt','fireball','frost','lightning','dig'];
export const MODIFIERS = ['scatter','homing','pierce','heavy'];
/** The Depth-5+ catalog: new spells/modifiers that only appear on deep floors. */
export const DEEP_DEPTH = 5;
export const DEEP_OFFENSE = ['voidlance', 'meteor', 'rime'];
export const DEEP_MODIFIERS = ['eldritch'];
export function deepUnlocked(depth) { return depth >= DEEP_DEPTH; }

// ── Playable mages: chosen at the start of every run. Each has a starting
// wand spell and a passive trait that shapes how the run plays. ──
export const MAGES = [
  { id:'onesimus', name:'Onesimus', title:'the Ember Adept', cloak:'#5a3d99', cloakLight:'#7a5ea8', hat:'#3d2a66', hatTip:'#4a3580', accent:'#ffb84d',
    startSpell:'bolt', wand:{ damageMul:1, castRate:3.2, manaCost:6, spread:5 },
    dmgMul:1.15, maxMana:110, maxHp:100, flyMul:1, dashCdMul:1, speedMul:1, slowTimeMul:1, drBonus:0,
    blurb:'A balanced wondersmith of the ember court.', trait:'+15% spell damage · +10 max mana' },
  { id:'mira', name:'Mira', title:'the Winter Witch', cloak:'#2e5a7a', cloakLight:'#4a8ab5', hat:'#24425c', hatTip:'#2e5a7a', accent:'#8be9ff',
    startSpell:'frost', wand:{ damageMul:1.1, castRate:3.4, manaCost:7, spread:5 },
    dmgMul:1, maxMana:100, maxHp:100, flyMul:1.35, dashCdMul:1, speedMul:1, slowTimeMul:1.5, drBonus:0,
    blurb:'She rides the cold winds and never tires of flying.', trait:'Frost lasts 50% longer · +35% flight stamina' },
  { id:'kael', name:'Kael', title:'the Stormcaller', cloak:'#453a7a', cloakLight:'#6a55b8', hat:'#332a5c', hatTip:'#453a7a', accent:'#c9a7ff',
    startSpell:'lightning', wand:{ damageMul:0.85, castRate:2.0, manaCost:10, spread:4 },
    dmgMul:1, maxMana:100, maxHp:100, flyMul:1, dashCdMul:0.7, speedMul:1.08, slowTimeMul:1, drBonus:0,
    blurb:'Quick feet, quicker lightning. The storm keeps up with him.', trait:'Dash recharges 30% faster · +8% move speed' },
  { id:'bramble', name:'Bramble', title:'the Gloam Hermit', cloak:'#4a5a2e', cloakLight:'#6f8a45', hat:'#38422a', hatTip:'#4a5a2e', accent:'#d8b07a',
    startSpell:'fireball', wand:{ damageMul:0.9, castRate:2.0, manaCost:10, spread:6 },
    dmgMul:1, maxMana:100, maxHp:130, flyMul:1, dashCdMul:1, speedMul:0.96, slowTimeMul:1, drBonus:0.10,
    blurb:'Slow, sturdy, and entirely unbothered by explosions.', trait:'+30 max HP · 10% damage reduction · −4% speed' },
];
export function mageById(id) { return MAGES.find(m => m.id === id) || MAGES[0]; }

export const ARMOR_TIERS = [
  { name:'Padded Garb',  hp:0,   dr:0    },
  { name:'Leather Wrap', hp:20,  dr:0.08 },
  { name:'Scale Mail',   hp:45,  dr:0.16 },
  { name:'Amber Plate',  hp:75,  dr:0.24 },
  { name:'Runed Aegis',  hp:110, dr:0.32 },
  { name:'Voidforged Plate', hp:150, dr:0.38 }, // Depth-5+ tiers (shop-gated)
  { name:'Abyssal Aegis',    hp:200, dr:0.44 },
];
export const WEAPON_TIERS = [
  { name:'Rusty Blade',  damage:10 },
  { name:'Soldier Sword',damage:18 },
  { name:'Emberbrand',   damage:28 },
  { name:'Frostfang',    damage:42 },
  { name:'Kingsbane',    damage:62 },
  { name:'Soulrender',        damage:86 },  // Depth-5+ tiers (shop-gated)
  { name:'Starforge Greatblade', damage:118 },
];

export const ENEMIES = {
  crawler: { kind:'crawler', name:'Cave Crawler', hp:26, damage:13, speed:95,  w:34, h:24, amber:[3,7],   color:'#7ee08a' },
  bat:     { kind:'bat',     name:'Gloom Bat',    hp:18, damage:10,  speed:130, w:32, h:24, amber:[2,6],   color:'#b388ff' },
  spitter: { kind:'spitter', name:'Spitter Maw',  hp:34, damage:15, speed:0,   w:32, h:36, amber:[5,10],  color:'#ffb84d' },
  hopper:  { kind:'hopper',  name:'Crackle Imp',  hp:15, damage:9,  speed:215, w:26, h:22, amber:[2,5],   color:'#e8e34d' },
  // Depth-5+ monsters: base stats already beat the shallow roster (depth
  // scaling multiplies on top of these). Spawned via enemyKindForDepth.
  brute:   { kind:'brute',   name:'Ember Brute',   hp:92, damage:22, speed:78,  w:54, h:44, amber:[10,18], color:'#e8643c' },
  stalker: { kind:'stalker', name:'Gloom Stalker', hp:42, damage:16, speed:185, w:38, h:28, amber:[8,14],  color:'#6fb7ff' },
};

/** Which monster a spawn roll produces. Depth 5+ adds the brute/stalker. */
export function enemyKindForDepth(rng, depth) {
  const roll = rng();
  if (depth >= DEEP_DEPTH) {
    if (roll < 0.15) return 'brute';
    if (roll < 0.30) return 'stalker';
    if (roll < 0.44) return 'spitter';
    if (roll < 0.62) return 'bat';
    if (roll < 0.80) return 'hopper';
    return 'crawler';
  }
  return depth >= 2 && roll < 0.18 ? 'spitter' : roll < 0.38 ? 'bat' : roll < 0.58 ? 'hopper' : 'crawler';
}

const WAND_PREFIX = ['Amber','Gloam','Ember','Frost','Storm','Vine','Dusk','Runed','Hollow','Star'];
const WAND_SUFFIX = ['Wand','Rod','Scepter','Branch','Needle','Spire','Whisper','Fang'];

// ── Depth palettes: level 1 is warm brown earth; the deeper you go the
// darker, colder and more alien the rock becomes (brown → rust → plum →
// violet → indigo → abyss blue-black). Colours lerp smoothly by depth.
const PALETTE_STOPS = [
  { d:1,  top:'#2e2013', mid:'#1d130b', rock:'#5d4226', rockTop:'#9a744a', far:'#3a2817' },
  { d:2,  top:'#2b1a12', mid:'#1a0f0a', rock:'#5a3323', rockTop:'#96604a', far:'#382016' },
  { d:3,  top:'#241016', mid:'#150a10', rock:'#4e2a33', rockTop:'#85505e', far:'#2e1a20' },
  { d:4,  top:'#1d1026', mid:'#120a1a', rock:'#41305c', rockTop:'#7560a8', far:'#281c40' },
  { d:5,  top:'#140f2e', mid:'#0c0a20', rock:'#2f2c5e', rockTop:'#5f5bb0', far:'#1d1b3e' },
  { d:7,  top:'#0a1226', mid:'#060a18', rock:'#1f3350', rockTop:'#4a6fa0', far:'#122036' },
  { d:9,  top:'#070812', mid:'#04050c', rock:'#16202e', rockTop:'#3d5a78', far:'#0c1420' },
  { d:12, top:'#050308', mid:'#020207', rock:'#101820', rockTop:'#2e4a66', far:'#080c14' },
];
function hexLerp(a, b, t) {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return 'rgb(' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',') + ')';
}
export function paletteForDepth(depth) {
  const d = Math.max(1, depth);
  const stops = PALETTE_STOPS;
  const mix = (a, b, t) => ({ top: hexLerp(a.top, b.top, t), mid: hexLerp(a.mid, b.mid, t), rock: hexLerp(a.rock, b.rock, t), rockTop: hexLerp(a.rockTop, b.rockTop, t), far: hexLerp(a.far, b.far, t) });
  if (d <= stops[0].d) return mix(stops[0], stops[0], 0);
  const last = stops[stops.length - 1];
  if (d >= last.d) return mix(last, last, 0);
  let i = 0; while (stops[i + 1].d < d) i++;
  const a = stops[i], b = stops[i + 1];
  return mix(a, b, (d - a.d) / (b.d - a.d));
}

// ── Floor bosses: one guards the portal at the bottom of every floor. Slay it
// to unlock the shop shaft and claim its signature wand (its "power"). ──
export const BOSSES = [
  { id:'embermaw',    name:'Embermaw',    title:'the Furnace Heart', color:'#ff7b3d', move:'ground', hp:340, damage:22, speed:125, attacks:['breath', 'breath', 'summon'] },
  { id:'frostwidow',  name:'Frostwidow',  title:'the Silk Winter',   color:'#8be9ff', move:'fly',    hp:300, damage:18, speed:140, attacks:['shards', 'ring', 'shards'] },
  { id:'stormcaller', name:'Stormcaller', title:'the Iris Howl',     color:'#c9a7ff', move:'fly',    hp:320, damage:20, speed:150, attacks:['zap', 'ring', 'zap'] },
  { id:'gloamshade',  name:'Gloamshade',  title:'the Hungry Dark',   color:'#b388ff', move:'ground', hp:430, damage:24, speed:100, attacks:['spread', 'summon', 'spread'] },
  { id:'amberlord',   name:'The Amberlord', title:'King of the Deep', color:'#ffd166', move:'ground', hp:640, damage:26, speed:135, attacks:['breath', 'ring', 'summon', 'zap'] },
];
export function bossForDepth(depth) {
  return BOSSES[(Math.max(1, depth) - 1) % 5]; // 5-cycle; every 5th floor: the Amberlord
}
const BOSS_WANDS = {
  embermaw:    { name:'Embermaw Fang',          spells:['fireball', 'heavy', 'scatter'],          damageMul:1.7,  castRate:2.1, manaCost:11, spread:7,  color:'#ff7b3d' },
  frostwidow:  { name:'Frostwidow Silk Wand',   spells:['frost', 'pierce', 'homing'],             damageMul:2.0,  castRate:4.2, manaCost:9,  spread:5,  color:'#8be9ff' },
  stormcaller: { name:'Stormcaller Iris',       spells:['lightning', 'heavy', 'homing'],          damageMul:1.9,  castRate:2.6, manaCost:12, spread:4,  color:'#c9a7ff' },
  gloamshade:  { name:"Gloamshade's Maw",       spells:['bolt', 'scatter', 'pierce', 'homing'],   damageMul:1.45, castRate:3.6, manaCost:10, spread:9,  color:'#b388ff' },
  amberlord:   { name:'Amberlord Crown Wand',   spells:['lightning', 'scatter', 'heavy', 'homing'], damageMul:2.3, castRate:3.0, manaCost:14, spread:8,  color:'#ffd166' },
};
/** Frank's Sparkwisp pet: sold from Depth 5 onwards, price grows with depth. */
export function petPrice(depth) { return depth >= 5 ? 300 + (depth - 5) * 40 : Infinity; }

/** Pet upgrade tiers (Frank, after adoption). Each tier is strictly stronger:
 * more damage, faster shots, longer reach, and Twinwisp+ fires paired bolts. */
export const PET_TIERS = [
  { name:'Sparkwisp',    dmgMul:1,   rate:0.9,  shots:1, range:400, projSpeed:560, color:'#ffd166', blurb:'Shoots your foes.' },
  { name:'Emberwing',    dmgMul:1.8, rate:0.72, shots:1, range:470, projSpeed:600, color:'#ff9a3d', blurb:'+80% damage · faster shots · longer reach' },
  { name:'Twinwisp',     dmgMul:1.9, rate:0.66, shots:2, range:520, projSpeed:650, color:'#ffe29a', blurb:'Fires paired bolts · +90% damage' },
  { name:'Phoenixheart', dmgMul:2.8, rate:0.5,  shots:2, range:590, projSpeed:720, color:'#fff3cf', blurb:'A blazing heart of the deep: rapid twin bolts, nearly triple damage' },
];
export function petTier(level) { return PET_TIERS[Math.max(0, Math.min(PET_TIERS.length - 1, (level || 1) - 1))]; }
/** Price to upgrade FROM `level` (1..3) to the next tier; Infinity at max. */
export function petUpgradePrice(level, depth) {
  const base = [260, 460, 780][level - 1];
  return base === undefined ? Infinity : Math.round(base + depth * 22);
}

/** Boss-kill blessing: guaranteed +15 max mana after every boss (not boss loot). */
export const BOSS_MANA_BONUS = 15;

/** Boss loot roll: 50% signature wand, 50% a wand spell slot. */
export function spellUpgrades(ownedSpells, depth) {
  const out = [];
  for (const e of ownedSpells) {
    const lvl = spellLevel(e);
    if (lvl >= 3) continue;
    const to = `${spellBaseId(e)}#${lvl + 1}`;
    if (ownedSpells.includes(to)) continue; // already own that level
    out.push({ from: e, to, price: Math.round(30 + lvl * 45 + depth * 14) });
  }
  return out;
}
export function bossDropKind(rng) { return rng() < 0.5 ? 'spellslot' : 'wand'; }

/** The signature wand a boss drops — themed on its power, grows slightly with depth. */
export function makeBossWand(bossId, depth = 1) {
  const t = BOSS_WANDS[bossId] || BOSS_WANDS.embermaw;
  return {
    name: t.name, bossPower: bossId,
    rarity: bossId === 'amberlord' ? 'Legendary' : 'Epic', color: t.color,
    slots: t.spells.length, spells: t.spells.map((id, i) => (i === 0 && depth >= 10 ? `${id}#${depth >= 18 ? 3 : 2}` : id)),
    damageMul: +(t.damageMul + Math.min(0.8, depth * 0.04)).toFixed(2),
    castRate: t.castRate, manaCost: t.manaCost, spread: t.spread, castIndex: 0,
  };
}

// ── Spell levels: found spells can be II/III — stronger versions. Rare on
// shallow floors, increasingly common the deeper (and luckier) you go. ──
export const SPELL_DMG_MUL = [1, 1.7, 2.6];
export const SPELL_MANA_MUL = [1, 1.3, 1.7];
export function spellBaseId(entry) { return String(entry).split('#')[0]; }
export function spellLevel(entry) { return Math.max(1, Math.min(3, parseInt(String(entry).split('#')[1] || '1', 10) || 1)); }
export function spellDisplayName(entry) {
  const base = SPELLS[spellBaseId(entry)];
  const name = base ? base.name : String(entry);
  const lvl = spellLevel(entry);
  return lvl > 1 ? `${name} ${['', '', 'II', 'III'][lvl]}` : name;
}
export function rollSpellLevel(rng, depth) {
  const r3 = depth >= 4 ? Math.min(0.22, (depth - 3) * 0.015) : 0; // III: deep floors only, ramps up
  const r2 = Math.min(0.45, 0.01 + depth * 0.02);                    // II: rare early → common later
  const r = rng();
  if (r < r3) return 3;
  if (r < r3 + r2) return 2;
  return 1;
}
export function spellEntry(rng, depth, id) {
  const lvl = rollSpellLevel(rng, depth);
  return lvl > 1 ? `${id}#${lvl}` : id;
}

/** Difficulty scaling for a depth (1-based). */
export function depthScale(depth) {
  const d = Math.max(1, depth);
  return {
    hpMul:   1 + (d - 1) * 0.38,
    dmgMul:  1 + (d - 1) * 0.16,
    speedMul: Math.min(1.7, 1 + (d - 1) * 0.06),
    count:   Math.min(68, 18 + d * 6), // doubled monster density
    height:  Math.min(7600, 3300 + (d - 1) * 520),
  };
}

function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
function shuffle(rng, arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Generate a wand. `power` 0..~1 grows with depth — better wands deeper down. */
export function makeWand(rng, depth = 1, power = null) {
  const p = power ?? Math.min(1, (depth - 1) * 0.12 + rng() * 0.45);
  const slots = Math.min(4, 2 + (rng() < 0.35 + p * 0.4 ? 1 : 0) + (rng() < p * 0.35 ? 1 : 0));
  const offensePool = deepUnlocked(depth) ? [...OFFENSE, ...DEEP_OFFENSE] : OFFENSE;
  const modPool = deepUnlocked(depth) ? [...MODIFIERS, ...DEEP_MODIFIERS] : MODIFIERS;
  const bases = new Set(); const spells = [];
  const addBase = id => { if (bases.has(id) || spells.length >= slots) return; bases.add(id); spells.push(spellEntry(rng, depth, id)); };
  addBase(pick(rng, offensePool));
  if (rng() < 0.45 + p * 0.3) addBase(pick(rng, offensePool.filter(x => !bases.has(x))));
  for (const m of shuffle(rng, modPool)) { if (spells.length >= slots) break; if (rng() < 0.5) addBase(m); }
  while (spells.length < slots) addBase(pick(rng, [...offensePool, ...modPool]));
  const rarityRoll = rng() + p * 0.5;
  const rarity = rarityRoll > 1.25 ? 'Legendary' : rarityRoll > 1.0 ? 'Epic' : rarityRoll > 0.75 ? 'Rare' : rarityRoll > 0.5 ? 'Uncommon' : 'Common';
  return {
    name: `${pick(rng, WAND_PREFIX)} ${pick(rng, WAND_SUFFIX)}`,
    rarity,
    slots,
    spells: spells.slice(0, slots),
    damageMul: +(0.85 + p * 1.1 + rng() * 0.25).toFixed(2),
    castRate: +(2.4 + rng() * 1.6 + p).toFixed(2), // shots / second
    manaCost: Math.round(6 + rng() * 6 + p * 6),
    spread: +(4 + rng() * 8).toFixed(1),           // degrees
    color: { Common:'#c9d1d9', Uncommon:'#7ee08a', Rare:'#5ec8ff', Epic:'#c9a7ff', Legendary:'#ffd166' }[rarity],
    castIndex: 0,
  };
}

/** Modifiers currently slotted in the wand, folded into cast stats.
 * Spell entries may be leveled ("fireball#3"): offense stats scale by level,
 * Scatter gains projectiles, Heavy hits harder, Homing steers stronger. */
export function wandLoadout(wand) {
  const mods = { projectiles: 1, damageMul: wand.damageMul, manaMul: 1, speedMul: 1, homing: false, homingTurn: 0, pierce: false, spread: wand.spread, offense: [] };
  for (const entry of wand.spells) {
    const base = spellBaseId(entry), lvl = spellLevel(entry);
    const s = SPELLS[base]; if (!s) continue;
    if (s.kind === 'offense') {
      mods.offense.push({ ...s, lvl, damage: s.damage * SPELL_DMG_MUL[lvl - 1], mana: s.mana * SPELL_MANA_MUL[lvl - 1] });
    } else {
      if (s.projectiles) mods.projectiles += s.projectiles + (lvl - 1);
      if (s.damageMul) mods.damageMul *= base === 'heavy' ? s.damageMul + (lvl - 1) * 0.5 : s.damageMul;
      if (s.manaMul) mods.manaMul *= s.manaMul * (1 + 0.15 * (lvl - 1));
      if (base === 'homing') { mods.homing = true; mods.homingTurn += 2.3 * lvl; }
      if (base === 'pierce') mods.pierce = true;
    }
  }
  if (mods.projectiles > 1) mods.spread += 7 * (mods.projectiles - 1);
  if (!mods.offense.length) mods.offense = [SPELLS.bolt];
  return mods;
}

export function describeWand(w) {
  const names = w.spells.map(s => spellDisplayName(s)).join(' + ');
  return `${w.rarity} · dmg×${w.damageMul} · ${w.castRate}/s · ${w.manaCost} mana · [${names}]`;
}
