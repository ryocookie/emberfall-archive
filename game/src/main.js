// Emberfall Archive — entry point. Wires engine state to the DOM,
// handles mouse + keyboard, floating damage numbers and shot modes
// (?shot=cover|map|reward|boss) used to take the entry screenshots.

import { newRun, enterNode, nodeById, playCard, endTurn, needsTarget,
         takeReward, resolveEvent, restHeal, restUpgrade, cardDef } from "./engine.js";
import { render } from "./render.js";
import { sfx, setMuted, isMuted } from "./audio.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || Math.floor(Math.random() * 1e9);
let run = newRun(seed);
const ui = { showDeck: false, removing: false, muted: false };

function draw() {
  render(run, ui);
  spawnFloaters();
}

function spawnFloaters() {
  if (!run.combat) return;
  const pending = run.combat.floaters.splice(0);
  for (const f of pending) {
    const host = f.target === "hero"
      ? document.querySelector('[data-fighter="hero"]')
      : document.querySelector(`[data-enemy="${f.target.slice(1)}"]`);
    if (!host) continue;
    const el = document.createElement("div");
    el.className = `floater ${f.cls}`;
    el.textContent = f.text;
    el.style.left = `${42 + Math.random() * 16}%`;
    el.style.top = "26%";
    host.appendChild(el);
    if (f.cls === "dmg" || f.cls === "hurt" || f.cls === "kill") {
      host.classList.remove("shake");
      void host.offsetWidth;
      host.classList.add("shake");
    }
    setTimeout(() => el.remove(), 1200);
  }
}

function freshRun(toMap) {
  run = newRun(Math.floor(Math.random() * 1e9));
  ui.showDeck = false;
  ui.removing = false;
  if (toMap) run.screen = "map";
  draw();
}

function tryPlayCard(cardUid) {
  const c = run.combat;
  const card = c.hand.find((x) => x.uid === cardUid);
  if (!card) return;
  const d = cardDef(card);
  if (d.cost > c.energy) { run.log.push(`Not enough Energy for that card (needs ${d.cost}).`); draw(); return; }
  if (needsTarget(card) && c.enemies.filter((e) => e.hp > 0).length > 1) {
    c.selectedUid = c.selectedUid === cardUid ? null : cardUid;
    sfx.pick();
    draw();
    return;
  }
  const before = run.screen;
  const res = playCard(run, cardUid, null);
  if (res.ok) {
    sfx.play();
    if (d.dmg !== undefined) setTimeout(() => sfx.hit(), 90);
    if (d.block) setTimeout(() => sfx.block(), 90);
    if (d.draw) setTimeout(() => sfx.draw(), 120);
    if (run.screen === "reward") setTimeout(() => { sfx.win(); sfx.gold(); }, 250);
  }
  if (before !== run.screen) ui.showDeck = false;
  draw();
}

function clickEnemy(enemyUid) {
  const c = run.combat;
  if (!c || c.selectedUid === null) return;
  const card = c.hand.find((x) => x.uid === c.selectedUid);
  const res = playCard(run, c.selectedUid, Number(enemyUid));
  if (res.ok) {
    sfx.play();
    if (card && cardDef(card).dmg !== undefined) setTimeout(() => sfx.hit(), 90);
    if (run.screen === "reward") setTimeout(() => { sfx.win(); sfx.gold(); }, 250);
  }
  draw();
}

document.getElementById("app").addEventListener("click", (ev) => {
  const cardEl = ev.target.closest("[data-card]");
  const enemyEl = ev.target.closest("[data-enemy]");
  const nodeEl = ev.target.closest("[data-node]");
  const rewardEl = ev.target.closest("[data-reward]");
  const buyEl = ev.target.closest("[data-buy]");
  const buyRelicEl = ev.target.closest("[data-buy-relic]");
  const upgradeEl = ev.target.closest("[data-upgrade]");
  const removeEl = ev.target.closest("[data-remove]");
  const eventEl = ev.target.closest("[data-event]");
  const actEl = ev.target.closest("[data-act]");

  if (cardEl) return tryPlayCard(Number(cardEl.dataset.card));
  if (enemyEl) return clickEnemy(enemyEl.dataset.enemy);
  if (nodeEl) {
    sfx.pick();
    enterNode(run, nodeById(run, nodeEl.dataset.node));
    return draw();
  }
  if (rewardEl) { takeReward(run, Number(rewardEl.dataset.reward)); sfx.pick(); return draw(); }
  if (buyEl) {
    const item = run.shop.stock[Number(buyEl.dataset.buy)];
    if (!item.sold && run.gold >= item.price) {
      run.gold -= item.price; item.sold = true; run.deck.push(item.card); sfx.gold();
    }
    return draw();
  }
  if (buyRelicEl) {
    const r = run.shop.relic;
    if (r && !r.sold && run.gold >= r.price) {
      run.gold -= r.price; r.sold = true; run.relics.push(r.id); sfx.gold();
    }
    return draw();
  }
  if (upgradeEl) { restUpgrade(run, Number(upgradeEl.dataset.upgrade)); sfx.pick(); return draw(); }
  if (removeEl) {
    const idx = run.deck.findIndex((c) => c.uid === Number(removeEl.dataset.remove));
    if (idx >= 0 && run.gold >= run.shop.removalPrice) {
      run.gold -= run.shop.removalPrice;
      run.deck.splice(idx, 1);
      run.shop.removed = true;
      sfx.gold();
    }
    ui.removing = false;
    return draw();
  }
  if (eventEl) { resolveEvent(run, Number(eventEl.dataset.event)); sfx.pick(); return draw(); }
  if (!actEl) return;
  const act = actEl.dataset.act;
  if (act === "start") { run.screen = "map"; sfx.pick(); }
  else if (act === "restart") return freshRun(run.screen !== "title");
  else if (act === "deck") ui.showDeck = true;
  else if (act === "close-deck") ui.showDeck = false;
  else if (act === "mute") { ui.muted = !ui.muted; setMuted(ui.muted); }
  else if (act === "end-turn") {
    const hpBefore = run.hp;
    endTurn(run);
    if (run.hp < hpBefore) sfx.hurt(); else sfx.turn();
    if (run.screen === "defeat") sfx.lose();
    if (run.screen === "reward") { sfx.win(); sfx.gold(); }
  }
  else if (act === "skip-reward") { takeReward(run, -1); }
  else if (act === "leave") { run.screen = "map"; }
  else if (act === "rest-heal") { restHeal(run); sfx.pick(); }
  else if (act === "remove-card") { ui.removing = true; }
  else if (act === "cancel-remove") { ui.removing = false; }
  draw();
});

document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape") {
    if (ui.showDeck) ui.showDeck = false;
    else if (ui.removing) ui.removing = false;
    else if (run.combat) run.combat.selectedUid = null;
    return draw();
  }
  if (run.screen === "title" && (ev.key === "Enter" || ev.key === " ")) {
    run.screen = "map"; return draw();
  }
  if (run.screen !== "combat") return;
  if (ev.key === " " || ev.key.toLowerCase() === "e") {
    ev.preventDefault();
    const hpBefore = run.hp;
    endTurn(run);
    if (run.hp < hpBefore) sfx.hurt(); else sfx.turn();
    if (run.screen === "defeat") sfx.lose();
    return draw();
  }
  const n = Number(ev.key);
  if (n >= 1 && n <= 9) {
    const card = run.combat.hand[n - 1];
    if (card) tryPlayCard(card.uid);
  }
});

// ---- screenshot staging: deterministic, photogenic states ----
function stageShot(kind) {
  run = newRun(20261212);
  run.relics = ["brassKey", "oilFlask", "emberHeart"];
  run.gold = 168;
  run.hp = 58;
  const extras = ["twin", "oil", "stoke", "sweep", "expose", "heavy", "veil", "drain"];
  for (const id of extras) run.deck.push({ uid: 9000 + run.deck.length, id, up: id === "twin" });
  if (kind === "map") {
    run.screen = "map";
    const first = run.map[0][1];
    first.done = true;
    run.nodeId = first.id;
    run.floor = 1;
    run.map[1][0].done = false;
  } else if (kind === "reward") {
    run.floor = 3;
    // A reward identical in shape to the one checkCombatEnd builds.
    run.reward = {
      gold: 47, boss: false, relic: "quill",
      choices: [
        { uid: 9101, id: "immolate", up: false },
        { uid: 9102, id: "phoenix", up: false },
        { uid: 9103, id: "shatter", up: true },
      ],
    };
    run.screen = "reward";
  } else {
    // cover / boss: a rich mid-fight against two enemies (or the boss).
    const node = kind === "boss" ? run.map[7][0] : { ...run.map[3][0], type: "battle", row: 3 };
    enterNode(run, node);
    if (kind !== "boss") {
      // Guarantee two photogenic enemies with visible intents and statuses.
      const c = run.combat;
      c.enemies[0].hp = Math.round(c.enemies[0].maxHp * 0.62);
      c.enemies[0].burn = 4;
      c.enemies[0].vuln = 2;
      if (c.enemies[1]) c.enemies[1].block = 9;
      c.block = 11;
      c.strength = 2;
      c.energy = 3;
      const showcase = ["nova", "twin", "veil", "kindle", "heavy"];
      c.hand = showcase.map((id, i) => ({ uid: 9200 + i, id, up: id === "twin" }));
      run.log = ["You play Stoke the Hearth.", "Paper Moth burns for 4.",
                 "— Turn 3: your move. —"];
      c.turn = 3;
    } else {
      const c = run.combat;
      c.enemies[0].hp = 84;
      c.enemies[0].burn = 6;
      c.block = 14;
      c.strength = 3;
      c.energy = 3;
      c.hand = ["verdict", "bulwark", "barrage", "secondwind", "expose"]
        .map((id, i) => ({ uid: 9300 + i, id, up: id === "verdict" }));
      run.log = ["The Pale Librarian opens the catalogue of your mistakes.",
                 "— Turn 5: your move. —"];
      c.turn = 5;
      run.floor = 8;
    }
  }
  draw();
}

const shot = params.get("shot");
if (shot) stageShot(shot);
else draw();
