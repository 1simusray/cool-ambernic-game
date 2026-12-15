// ── AMBERNIC data: spells, wands, scaling ─────────────────────────────────
// Pure data + generators (no DOM), so it is unit-testable in Node.

export const SPELLS = {
  bolt:     { id:'bolt',     name:'Ember Bolt',  kind:'offense',  damage:14, mana:6,  cooldown:0.22, speed:640, gravity:0,   radius:5,  color:'#ffd166', desc:'Reliable magic bolt.' },
  fireball: { id:'fireball', name:'Fireball',    kind:'offense',  damage:30, mana:14, cooldown:0.45, speed:460, gravity:260, radius:9,  color:'#ff7b3d', explosive:95, desc:'Explosive lobbed fireball. Mind your feet.' },
  frost:    { id:'frost',    name:'Frost Shard', kind:'offense',  damage:8,  mana:8,  cooldown:0.20, speed:600, gravity:0,   radius:5,  color:'#8be9ff', slow:0.45, slowTime:2, desc:'Chills monsters, slowing them.' },
  lightning:{ id:'lightning',name:'Arc Lightning',kind:'offense', damage:26, mana:16, cooldown:0.5,  speed:1050,gravity:0,   radius:6,  color:'#c9a7ff', chain:1, desc:'Fast arc that chains to a second foe.' },
  // modifiers — always apply while slotted in the wand
  scatter:  { id:'scatter',  name:'Scatter',     kind:'modifier', projectiles:2, damageMul:0.8, manaMul:1.5, desc:'+2 projectiles, wider spread, a bit weaker each.' },
  homing:   { id:'homing',   name:'Homing',      kind:'modifier', desc:'Projectiles curve toward nearby monsters.' },
  pierce:   { id:'pierce',   name:'Pierce',      kind:'modifier', desc:'Projectiles pass through monsters.' },
  heavy:    { id:'heavy',    name:'Heavy',       kind:'modifier', damageMul:1.8, manaMul:1.6, speedMul:0.8, desc:'Much heavier hits, slower shots.' },
};
export const OFFENSE = ['bolt','fireball','frost','lightning'];
export const MODIFIERS = ['scatter','homing','pierce','heavy'];

export const ARMOR_TIERS = [
  { name:'Padded Garb',  hp:0,   dr:0    },
  { name:'Leather Wrap', hp:20,  dr:0.08 },
  { name:'Scale Mail',   hp:45,  dr:0.16 },
  { name:'Amber Plate',  hp:75,  dr:0.24 },
  { name:'Runed Aegis',  hp:110, dr:0.32 },
];
export const WEAPON_TIERS = [
  { name:'Rusty Blade',  damage:10 },
  { name:'Soldier Sword',damage:18 },
  { name:'Emberbrand',   damage:28 },
  { name:'Frostfang',    damage:42 },
  { name:'Kingsbane',    damage:62 },
];

export const ENEMIES = {
  crawler: { kind:'crawler', name:'Cave Crawler', hp:26, damage:10, speed:95,  w:34, h:24, amber:[3,7],   color:'#7ee08a' },
  bat:     { kind:'bat',     name:'Gloom Bat',    hp:18, damage:8,  speed:130, w:32, h:24, amber:[2,6],   color:'#b388ff' },
  spitter: { kind:'spitter', name:'Spitter Maw',  hp:34, damage:12, speed:0,   w:32, h:36, amber:[5,10],  color:'#ffb84d' },
};

const WAND_PREFIX = ['Amber','Gloam','Ember','Frost','Storm','Vine','Dusk','Runed','Hollow','Star'];
const WAND_SUFFIX = ['Wand','Rod','Scepter','Branch','Needle','Spire','Whisper','Fang'];

/** Difficulty scaling for a depth (1-based). */
export function depthScale(depth) {
  const d = Math.max(1, depth);
  return {
    hpMul:   1 + (d - 1) * 0.38,
    dmgMul:  1 + (d - 1) * 0.16,
    speedMul: Math.min(1.7, 1 + (d - 1) * 0.06),
    count:   Math.min(34, 9 + d * 3),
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
  const spells = [pick(rng, OFFENSE)];
  if (rng() < 0.45 + p * 0.3 && spells.length < slots) {
    const other = OFFENSE.filter(s => s !== spells[0]);
    spells.push(pick(rng, other));
  }
  for (const m of shuffle(rng, MODIFIERS)) {
    if (spells.length >= slots) break;
    if (rng() < 0.5) spells.push(m);
  }
  while (spells.length < slots) { const s = pick(rng, [...OFFENSE, ...MODIFIERS]); if (!spells.includes(s)) spells.push(s); }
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

/** Modifiers currently slotted in the wand, folded into cast stats. */
export function wandLoadout(wand) {
  const mods = { projectiles:1, damageMul:wand.damageMul, manaMul:1, speedMul:1, homing:false, pierce:false, spread:wand.spread, offense:[] };
  for (const id of wand.spells) {
    const s = SPELLS[id]; if (!s) continue;
    if (s.kind === 'offense') mods.offense.push(s);
    else {
      if (s.projectiles) mods.projectiles += s.projectiles;
      if (s.damageMul) mods.damageMul *= s.damageMul;
      if (s.manaMul) mods.manaMul *= s.manaMul;
      if (s.speedMul) mods.speedMul *= s.speedMul;
      if (id === 'homing') mods.homing = true;
      if (id === 'pierce') mods.pierce = true;
    }
  }
  if (mods.projectiles > 1) mods.spread += 7 * (mods.projectiles - 1);
  if (!mods.offense.length) mods.offense = [SPELLS.bolt];
  return mods;
}

export function describeWand(w) {
  const names = w.spells.map(s => SPELLS[s]?.name ?? s).join(' + ');
  return `${w.rarity} · dmg×${w.damageMul} · ${w.castRate}/s · ${w.manaCost} mana · [${names}]`;
}
