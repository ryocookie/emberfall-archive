// Run state and rules for Emberfall Archive: map generation, combat,
// rewards, shops, rests and events. Rendering lives in render.js; this
// module only mutates state and reports what happened through `log`.

import { CARD_TYPES, STARTER_DECK, RELICS, ENEMIES, EVENTS } from "./data.js";

let uid = 1;
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function cardDef(card) {
  const base = CARD_TYPES[card.id];
  return card.up ? { ...base, ...base.up, up: base.up } : base;
}
export function cardName(card) {
  return CARD_TYPES[card.id].name + (card.up ? "+" : "");
}
const newCard = (id) => ({ uid: uid++, id, up: false });

export function newRun(seed) {
  const rng = makeRng(seed);
  const run = {
    seed, rng, hp: 80, maxHp: 80, gold: 99,
    deck: STARTER_DECK.map(newCard), relics: ["brassKey"],
    floor: 0, nodeId: null, map: buildMap(rng), screen: "title",
    combat: null, reward: null, shop: null, event: null, log: [],
    stats: { fights: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0 },
    message: "",
  };
  return run;
}

// A branching map: 8 rows of rooms, edges to the row above, boss on top.
export function buildMap(rng) {
  const rows = [];
  const widths = [3, 4, 3, 4, 3, 4, 3, 1];
  for (let r = 0; r < widths.length; r++) {
    const row = [];
    for (let i = 0; i < widths[r]; i++) {
      let type = "battle";
      if (r === widths.length - 1) type = "boss";
      else if (r === 3 && i % 2 === 0) type = "elite";
      else if (r === 6) type = i === 1 ? "rest" : "battle";
      else {
        const roll = rng();
        if (r >= 2 && roll < 0.16) type = "elite";
        else if (roll < 0.34) type = "event";
        else if (roll < 0.48) type = "shop";
        else if (roll < 0.58 && r >= 2) type = "rest";
      }
      row.push({ id: `n${r}-${i}`, row: r, col: i, type, next: [], done: false,
                 x: (i + 1) / (widths[r] + 1) + (rng() - 0.5) * 0.05 });
    }
    rows.push(row);
  }
  for (let r = 0; r < rows.length - 1; r++) {
    for (const node of rows[r]) {
      const above = rows[r + 1];
      const sorted = [...above].sort((a, b) =>
        Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (above.length > 1 && rng() < 0.55) node.next.push(sorted[1].id);
    }
    // Guarantee every room above is reachable from somewhere below.
    for (const up of rows[r + 1]) {
      if (!rows[r].some((n) => n.next.includes(up.id))) {
        const nearest = [...rows[r]].sort((a, b) =>
          Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        nearest.next.push(up.id);
      }
    }
  }
  return rows;
}

export function reachableNodes(run) {
  if (run.nodeId === null) return run.map[0];
  const flat = run.map.flat();
  const current = flat.find((n) => n.id === run.nodeId);
  return flat.filter((n) => current.next.includes(n.id));
}
export const nodeById = (run, id) => run.map.flat().find((n) => n.id === id);

function pickWeighted(rng, entries) {
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let roll = rng() * total;
  for (const [value, w] of entries) { roll -= w; if (roll <= 0) return value; }
  return entries[entries.length - 1][0];
}

export function randomCardId(rng, rarityBias = 0) {
  const pool = Object.entries(CARD_TYPES).filter(([, c]) => c.rarity !== "starter");
  const weights = { common: 62, uncommon: 30 + rarityBias, rare: 8 + rarityBias };
  return pickWeighted(rng, pool.map(([id, c]) => [id, weights[c.rarity]]));
}

function spawnEnemy(run, id, floorScale) {
  const def = ENEMIES[id];
  const hp = Math.round((def.hp[0] + run.rng() * (def.hp[1] - def.hp[0])) * floorScale);
  return { uid: uid++, id, name: def.name, shape: def.shape, hue: def.hue,
           hp, maxHp: hp, block: 0, strength: 0, weak: 0, vuln: 0, burn: 0,
           moveIndex: Math.floor(run.rng() * def.moves.length), intent: null,
           elite: !!def.elite, boss: !!def.boss };
}

function rollIntent(run, enemy) {
  const def = ENEMIES[enemy.id];
  const [kind, value] = def.moves[enemy.moveIndex % def.moves.length];
  enemy.moveIndex++;
  enemy.intent = { kind, value };
}
export function intentText(enemy) {
  const i = enemy.intent;
  if (!i) return "";
  if (i.kind === "attack") return `⚔ ${Math.max(0, i.value + enemy.strength)}`;
  if (i.kind === "attackMulti") return `⚔ ${Math.max(0, i.value + enemy.strength)}×2`;
  if (i.kind === "block") return `🛡 ${i.value}`;
  if (i.kind === "buff") return `⬆ +${i.value} Str`;
  return "☠ Debuff";
}

export function startCombat(run, node) {
  const floorScale = 1 + node.row * 0.04;
  let ids;
  if (node.type === "boss") ids = ["librarian"];
  else if (node.type === "elite") ids = [run.rng() < 0.5 ? "knight" : "serpent"];
  else if (node.row === 0) ids = [run.rng() < 0.5 ? "moth" : "imp"];
  else {
    const pool = ["moth", "imp", "hound", "wraith", "golem"];
    const count = node.row >= 2 && run.rng() < 0.55 ? 2 : 1;
    ids = Array.from({ length: count }, () => pool[Math.floor(run.rng() * pool.length)]);
    if (count === 2 && ids.includes("golem")) ids = ids.map((x) => x === "golem" ? "imp" : x);
  }
  const drawPile = shuffle(run, run.deck.map((c) => ({ ...c })));
  const c = {
    node, enemies: ids.map((id) => spawnEnemy(run, id, floorScale)),
    drawPile, hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, block: 0, strength: 0, weak: 0, frail: 0,
    turn: 0, phoenix: false, energyNext: 0, firstHitShield: 0,
    firstAttackBonus: 0, over: false, selectedUid: null, floaters: [],
  };
  if (run.relics.includes("brassKey")) c.block += 6;
  if (run.relics.includes("ironSpine")) c.strength += 1;
  if (run.relics.includes("ashCloak")) c.firstHitShield = 6;
  if (run.relics.includes("quill")) c.firstAttackBonus = 6;
  run.combat = c;
  run.screen = "combat";
  run.log = [`${c.enemies.map((e) => e.name).join(" and ")} ${c.enemies.length > 1 ? "block" : "blocks"} the aisle!`];
  for (const e of c.enemies) rollIntent(run, e);
  startTurn(run, true);
}

function shuffle(run, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(run.rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) return;
      c.drawPile = shuffle(run, c.discard);
      c.discard = [];
    }
    c.hand.push(c.drawPile.pop());
  }
}

function startTurn(run, first = false) {
  const c = run.combat;
  c.turn++;
  c.block = first ? c.block : 0;
  c.energy = c.maxEnergy + c.energyNext;
  c.energyNext = 0;
  if (first && run.relics.includes("oilFlask")) c.energy += 1;
  if (c.phoenix) { c.block += 4; }
  let draw = 5 + (c.phoenix ? 1 : 0);
  if (first && run.relics.includes("wideLens")) draw += 1;
  drawCards(run, draw);
  if (c.weak > 0) c.weak--;
  if (c.frail > 0) c.frail--;
  run.log.push(`— Turn ${c.turn}: your move. —`);
}

function floater(run, target, text, cls) {
  run.combat.floaters.push({ id: uid++, target, text, cls });
}

export function damageEnemy(run, enemy, amount, opts = {}) {
  const c = run.combat;
  let dmg = amount + (opts.fromCard ? c.strength : 0);
  if (opts.fromCard && c.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (enemy.vuln > 0 && !opts.ignoreVuln) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  run.stats.damageDealt += dealt;
  floater(run, `e${enemy.uid}`, dealt > 0 ? `-${dealt}` : "Blocked", dealt > 0 ? "dmg" : "blk");
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    run.log.push(`${enemy.name} crumbles into ash.`);
    floater(run, `e${enemy.uid}`, "ASH!", "kill");
  }
  return dealt;
}

export function damagePlayer(run, amount, source) {
  const c = run.combat;
  let dmg = Math.max(0, amount);
  if (c.firstHitShield > 0 && dmg > 0) {
    const cut = Math.min(c.firstHitShield, dmg);
    dmg -= cut; c.firstHitShield = 0;
    run.log.push(`Ash Cloak absorbs ${cut}.`);
  }
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked;
  const dealt = dmg - blocked;
  run.hp -= dealt;
  floater(run, "hero", dealt > 0 ? `-${dealt}` : "Blocked", dealt > 0 ? "hurt" : "blk");
  if (dealt > 0) run.log.push(`${source} hits you for ${dealt}.`);
  return dealt;
}

const living = (run) => run.combat.enemies.filter((e) => e.hp > 0);
export const needsTarget = (card) => {
  const d = cardDef(card);
  return !d.all && !d.random && (d.dmg !== undefined || d.burn || d.weaken || d.vuln);
};

export function playCard(run, cardUid, targetUid) {
  const c = run.combat;
  const idx = c.hand.findIndex((x) => x.uid === cardUid);
  if (idx < 0 || c.over) return { ok: false, why: "gone" };
  const card = c.hand[idx];
  const d = cardDef(card);
  if (d.cost > c.energy) return { ok: false, why: "energy" };
  let target = living(run).find((e) => e.uid === targetUid) || living(run)[0];
  if (needsTarget(card) && !target) return { ok: false, why: "target" };

  c.energy -= d.cost;
  c.hand.splice(idx, 1);
  c.selectedUid = null;
  run.stats.cardsPlayed++;
  run.log.push(`You play ${cardName(card)}.`);
  const targets = d.all ? living(run) : [target];

  if (d.dmg !== undefined) {
    const hits = d.hits || 1;
    for (let h = 0; h < hits; h++) {
      const pool = living(run);
      if (!pool.length) break;
      const victims = d.random ? [pool[Math.floor(run.rng() * pool.length)]] : targets.filter((e) => e.hp > 0);
      for (const v of victims) {
        let amount = d.dmg;
        if (d.bonusVsAttack && v.intent && v.intent.kind.startsWith("attack")) amount += d.bonusVsAttack;
        if (c.firstAttackBonus > 0) { amount += c.firstAttackBonus; c.firstAttackBonus = 0; }
        damageEnemy(run, v, amount, { fromCard: true });
      }
    }
  }
  if (d.burn) { target.burn += d.burn; floater(run, `e${target.uid}`, `🔥${target.burn}`, "burn"); }
  if (d.burnAll) for (const v of living(run)) { v.burn += d.burnAll; floater(run, `e${v.uid}`, `🔥${v.burn}`, "burn"); }
  if (d.doubleBurn && target.hp > 0) { target.burn *= 2; floater(run, `e${target.uid}`, `🔥${target.burn}`, "burn"); }
  if (d.weaken) target.strength -= d.weaken;
  if (d.vuln) target.vuln += d.vuln;
  if (d.weakAll) for (const v of living(run)) v.weak += d.weakAll;
  if (d.block) {
    const gained = c.frail > 0 ? Math.floor(d.block * 0.75) : d.block;
    c.block += gained; floater(run, "hero", `🛡+${gained}`, "blk");
  }
  if (d.blockPerEnergy) { const g = d.blockPerEnergy * c.energy; c.block += g; floater(run, "hero", `🛡+${g}`, "blk"); }
  if (d.strength) { c.strength += d.strength; floater(run, "hero", `⬆Str ${c.strength}`, "buff"); }
  if (d.phoenix) c.phoenix = true;
  if (d.energy) c.energy += d.energy;
  if (d.energyNext) c.energyNext += d.energyNext;
  if (d.heal) { run.hp = Math.min(run.maxHp, run.hp + d.heal); floater(run, "hero", `+${d.heal} HP`, "heal"); }
  if (d.draw) drawCards(run, d.draw);

  if (d.kind === "power" || d.exhaust) c.exhaust.push(card);
  else c.discard.push(card);

  checkCombatEnd(run);
  return { ok: true };
}

export function endTurn(run) {
  const c = run.combat;
  if (!c || c.over) return;
  c.discard.push(...c.hand);
  c.hand = [];
  c.selectedUid = null;
  for (const enemy of living(run)) {
    if (enemy.burn > 0) {
      enemy.hp -= enemy.burn;
      floater(run, `e${enemy.uid}`, `🔥-${enemy.burn}`, "burn");
      run.log.push(`${enemy.name} burns for ${enemy.burn}.`);
      enemy.burn = Math.max(0, enemy.burn - 1);
      if (enemy.hp <= 0) { enemy.hp = 0; run.log.push(`${enemy.name} crumbles into ash.`); continue; }
    }
    enemy.block = 0;
    const i = enemy.intent;
    if (i.kind === "attack" || i.kind === "attackMulti") {
      const times = i.kind === "attackMulti" ? 2 : 1;
      for (let t = 0; t < times; t++) {
        let dmg = Math.max(0, i.value + enemy.strength);
        if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
        damagePlayer(run, dmg, enemy.name);
        if (run.hp <= 0) break;
      }
    } else if (i.kind === "block") {
      enemy.block += i.value;
      run.log.push(`${enemy.name} raises ${i.value} Block.`);
    } else if (i.kind === "buff") {
      enemy.strength += i.value;
      run.log.push(`${enemy.name} grows stronger (+${i.value} Strength).`);
    } else if (i.kind === "debuff") {
      if (run.rng() < 0.5) { c.weak += 1; run.log.push(`${enemy.name} dims your flame: Weak.`); }
      else { c.frail += 1; run.log.push(`${enemy.name} cracks your guard: Frail.`); }
    }
    if (enemy.weak > 0) enemy.weak--;
    if (enemy.vuln > 0) enemy.vuln--;
    if (run.hp <= 0) break;
  }
  if (run.hp <= 0) { run.hp = 0; c.over = true; run.screen = "defeat"; return; }
  if (checkCombatEnd(run)) return;
  for (const e of living(run)) rollIntent(run, e);
  startTurn(run);
}

function checkCombatEnd(run) {
  const c = run.combat;
  if (living(run).length > 0 || c.over) return false;
  c.over = true;
  const node = c.node;
  node.done = true;
  run.stats.fights++;
  if (node.type === "elite") run.stats.elites++;
  let gold = node.type === "boss" ? 120 : node.type === "elite" ? 65 : 22 + Math.floor(run.rng() * 18) + node.row * 3;
  if (run.relics.includes("coinPurse")) gold = Math.round(gold * 1.4);
  run.gold += gold;
  run.stats.goldEarned += gold;
  if (run.relics.includes("emberHeart")) run.hp = Math.min(run.maxHp, run.hp + 4);
  const choices = [0, 1, 2].map(() => newCard(randomCardId(run.rng, node.type === "elite" ? 14 : 0)));
  let relic = null;
  if (node.type === "elite" || node.type === "boss") {
    const missing = Object.keys(RELICS).filter((r) => !run.relics.includes(r));
    if (missing.length) relic = missing[Math.floor(run.rng() * missing.length)];
  }
  run.reward = { gold, choices, relic, boss: node.type === "boss" };
  run.screen = "reward";
  return true;
}

export function takeReward(run, cardUid) {
  const r = run.reward;
  if (!r) return;
  const card = r.choices.find((x) => x.uid === cardUid);
  if (card) { run.deck.push(card); run.log.push(`${cardName(card)} added to your deck.`); }
  if (r.relic && !run.relics.includes(r.relic)) run.relics.push(r.relic);
  run.reward = null;
  run.screen = r.boss ? "victory" : "map";
}

export function enterNode(run, node) {
  run.nodeId = node.id;
  run.floor = node.row + 1;
  run.message = "";
  if (node.type === "battle" || node.type === "elite" || node.type === "boss") {
    startCombat(run, node);
  } else if (node.type === "rest") {
    run.screen = "rest";
  } else if (node.type === "shop") {
    const stock = [0, 1, 2, 3].map(() => {
      const card = newCard(randomCardId(run.rng, 6));
      const rarity = CARD_TYPES[card.id].rarity;
      return { card, price: rarity === "rare" ? 145 : rarity === "uncommon" ? 82 : 48, sold: false };
    });
    const missing = Object.keys(RELICS).filter((r) => !run.relics.includes(r));
    const relic = missing.length
      ? { id: missing[Math.floor(run.rng() * missing.length)], price: 150, sold: false } : null;
    run.shop = { stock, relic, removalPrice: 75, removed: false };
    node.done = true;
    run.screen = "shop";
  } else if (node.type === "event") {
    run.event = { ...EVENTS[Math.floor(run.rng() * EVENTS.length)], resolved: null };
    node.done = true;
    run.screen = "event";
  }
}

export function resolveEvent(run, choiceIndex) {
  const ev = run.event;
  const choice = ev.choices[choiceIndex];
  const fx = choice.fx;
  const notes = [];
  if (fx.heal) { run.hp = Math.min(run.maxHp, run.hp + fx.heal); notes.push(`Healed ${fx.heal} HP.`); }
  if (fx.hp) { run.hp = Math.max(1, run.hp + fx.hp); notes.push(`Lost ${-fx.hp} HP.`); }
  if (fx.gold) {
    run.gold = Math.max(0, run.gold + fx.gold);
    notes.push(fx.gold > 0 ? `Gained ${fx.gold} gold.` : `Paid ${-fx.gold} gold.`);
  }
  if (fx.upgradeRandom) {
    const candidates = run.deck.filter((c) => !c.up);
    if (candidates.length) {
      const card = candidates[Math.floor(run.rng() * candidates.length)];
      card.up = true;
      notes.push(`${cardName(card)} was upgraded.`);
    }
  }
  if (fx.relic) {
    const missing = Object.keys(RELICS).filter((r) => !run.relics.includes(r));
    if (missing.length) {
      const id = missing[Math.floor(run.rng() * missing.length)];
      run.relics.push(id);
      notes.push(`Gained relic: ${RELICS[id].name}.`);
    } else notes.push("You already carry every relic here.");
  }
  if (fx.card) {
    const pool = Object.keys(CARD_TYPES).filter((id) => CARD_TYPES[id].rarity === fx.card);
    const card = newCard(pool[Math.floor(run.rng() * pool.length)]);
    run.deck.push(card);
    notes.push(`${cardName(card)} added to your deck.`);
  }
  ev.resolved = notes.join(" ") || "You move on, lantern held high.";
}

export function restHeal(run) {
  run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.3));
  nodeById(run, run.nodeId).done = true;
  run.screen = "map";
}
export function restUpgrade(run, cardUid) {
  const card = run.deck.find((c) => c.uid === cardUid);
  if (card) card.up = true;
  nodeById(run, run.nodeId).done = true;
  run.screen = "map";
}
