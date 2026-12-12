// DOM rendering for every screen of Emberfall Archive.
// render(run, actions) rebuilds #app; actions are callbacks from main.js.

import { RELICS } from "./data.js";
import { cardDef, cardName, intentText, reachableNodes } from "./engine.js";
import { heroArt, enemyArt, cardArt } from "./art.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function cardHtml(card, opts = {}) {
  const d = cardDef(card);
  const classes = ["card", d.kind, d.rarity,
    opts.unplayable ? "unplayable" : "", opts.selected ? "selected" : "",
    opts.pickable ? "pickable" : ""].join(" ");
  return `<div class="${classes}" ${opts.attrs || ""} role="button" tabindex="0"
      aria-label="${esc(cardName(card))}, cost ${d.cost}. ${esc(d.text)}">
    <div class="cost">${d.cost}</div>
    ${cardArt(d)}
    <div class="cname">${esc(cardName(card))}</div>
    <div class="ckind">${d.kind}${d.exhaust ? " · exhaust" : ""}</div>
    <div class="ctext">${esc(d.text)}</div>
    <div class="crarity">${d.rarity}</div>
    ${opts.key ? `<div class="keyhint">[${opts.key}]</div>` : ""}
  </div>`;
}

function topBar(run, actions) {
  const hpPct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  const relics = run.relics.map((id) =>
    `<div class="relic" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].icon}</div>`).join("");
  return `<header class="topbar">
    <div class="brand">🪔 Emberfall Archive</div>
    <div class="stat">❤ <div class="hpbar"><div style="width:${hpPct}%"></div></div> ${run.hp}/${run.maxHp}</div>
    <div class="stat">🪙 ${run.gold}</div>
    <div class="stat">🏛 Floor ${Math.max(1, run.floor)}/8</div>
    <div class="relic-row">${relics}</div>
    <div class="spacer"></div>
    <button class="chip-btn" data-act="deck">🂠 Deck (${run.deck.length})</button>
    <button class="chip-btn" data-act="mute">${actions.muted ? "🔇 Sound off" : "🔊 Sound on"}</button>
    <button class="chip-btn" data-act="restart">↻ New run</button>
  </header>`;
}

function titleScreen(run) {
  return `<main class="screen">
    <div style="font-size:54px">🪔</div>
    <h1 class="title">Emberfall Archive</h1>
    <p class="subtitle">The great library is burning from the inside, and its ash-creatures
      nest in every aisle. You are the Lantern-Keeper: climb eight floors of rooms,
      build a deck of ember and ink, and face <b>The Pale Librarian</b> at the top.</p>
    <button class="big-btn" data-act="start">▶ &nbsp;Begin the climb</button>
    <div class="howto">
      <div><b>🂠 Play cards</b>Click a card, then click its target. Keys 1–9 select, Space ends the turn. Energy refills each turn.</div>
      <div><b>⚔ Read intents</b>Every enemy shows what it will do next — attack, block, buff or curse. Plan around it.</div>
      <div><b>🗺 Choose your road</b>Branching map: battles, elites, shops, rests and strange events. Death ends the run.</div>
      <div><b>🔥 Build synergies</b>Burn stacks, Strength multiplies multi-hits, Vulnerable makes everything hurt more.</div>
    </div>
  </main>`;
}

const NODE_ICONS = { battle: "⚔", elite: "👹", rest: "🔥", shop: "🛒", event: "❓", boss: "👑" };
const NODE_LABELS = { battle: "Battle", elite: "Elite", rest: "Rest", shop: "Shop", event: "Event", boss: "Boss" };

function mapScreen(run) {
  const reachable = new Set(reachableNodes(run).map((n) => n.id));
  const rows = run.map.length;
  const pos = (n) => ({ x: n.x * 100, y: 94 - (n.row / (rows - 1)) * 88 });
  let edges = "";
  for (const node of run.map.flat()) {
    for (const nextId of node.next) {
      const target = run.map.flat().find((n) => n.id === nextId);
      const a = pos(node), b = pos(target);
      const hot = node.id === run.nodeId && reachable.has(nextId);
      edges += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
        stroke="${hot ? "#ffd166" : "rgba(217,201,168,.35)"}" stroke-width="${hot ? 0.7 : 0.4}"
        stroke-dasharray="${hot ? "" : "1.4 1.1"}"/>`;
    }
  }
  const nodes = run.map.flat().map((n) => {
    const p = pos(n);
    const cls = ["map-node", n.type, n.done ? "done" : "",
      reachable.has(n.id) ? "reachable" : ""].join(" ");
    return `<button class="${cls}" style="left:${p.x}%;top:${p.y}%"
      ${reachable.has(n.id) ? `data-node="${n.id}"` : "disabled"}
      aria-label="${NODE_LABELS[n.type]} room, floor ${n.row + 1}">
      ${n.id === run.nodeId ? "🪔" : NODE_ICONS[n.type]}<small>${NODE_LABELS[n.type]}</small></button>`;
  }).join("");
  return `<main class="map-wrap">
    <h2>The Burning Stacks</h2>
    <div class="map-sub">Choose your next room — the Pale Librarian waits at the top 👑</div>
    <div class="map-board"><svg class="edges" viewBox="0 0 100 100" preserveAspectRatio="none">${edges}</svg>${nodes}</div>
    <div class="legend"><span>⚔ Battle</span><span>👹 Elite (relic!)</span><span>🔥 Rest / upgrade</span>
      <span>🛒 Shop</span><span>❓ Event</span><span>👑 Boss — ends the run</span></div>
  </main>`;
}

function statusPips(fighter, isHero, run) {
  const pips = [];
  if (fighter.block > 0) pips.push(`<span class="pip block">🛡 ${fighter.block} Block</span>`);
  if (fighter.strength) pips.push(`<span class="pip str">⬆ ${fighter.strength} Strength</span>`);
  if (!isHero && fighter.burn > 0) pips.push(`<span class="pip burn">🔥 ${fighter.burn} Burn</span>`);
  if (!isHero && fighter.vuln > 0) pips.push(`<span class="pip bad">💔 ${fighter.vuln} Vulnerable</span>`);
  if (fighter.weak > 0) pips.push(`<span class="pip bad">🪫 ${fighter.weak} Weak</span>`);
  if (isHero && fighter.frail > 0) pips.push(`<span class="pip bad">🥀 ${fighter.frail} Frail</span>`);
  if (isHero && fighter.phoenix) pips.push(`<span class="pip good">🦚 Phoenix Margin</span>`);
  return `<div class="status-row">${pips.join("")}</div>`;
}

function combatScreen(run) {
  const c = run.combat;
  const selected = c.hand.find((x) => x.uid === c.selectedUid);
  const targeting = !!selected;
  const enemies = c.enemies.map((e) => {
    const pct = Math.max(0, Math.round((e.hp / e.maxHp) * 100));
    const intentCls = e.intent && e.intent.kind === "block" ? "calm"
      : e.intent && (e.intent.kind === "buff" || e.intent.kind === "debuff") ? "buff" : "";
    return `<button class="fighter enemy ${e.hp <= 0 ? "dead" : ""} ${targeting && e.hp > 0 ? "targetable" : ""}"
        data-enemy="${e.uid}" aria-label="${esc(e.name)}, ${e.hp} of ${e.maxHp} HP, intent ${esc(intentText(e))}">
      <div class="intent ${intentCls}">${e.hp > 0 ? intentText(e) : "💀"}</div>
      ${enemyArt(e)}
      <div class="nameplate"><div class="fname">${e.boss ? "👑 " : e.elite ? "👹 " : ""}${esc(e.name)}</div>
        <div class="ehp"><div style="width:${pct}%"></div><span>${e.hp} / ${e.maxHp} HP</span></div></div>
      ${statusPips(e, false, run)}
    </button>`;
  }).join("");
  const hand = c.hand.map((card, i) => {
    const d = cardDef(card);
    return cardHtml(card, {
      unplayable: d.cost > c.energy,
      selected: card.uid === c.selectedUid,
      key: i + 1,
      attrs: `data-card="${card.uid}"`,
    });
  }).join("");
  const logLines = run.log.slice(-7).map((l) => `<div>${esc(l)}</div>`).join("");
  return `
  <div class="turn-banner">⚔ ${c.node.type === "boss" ? "BOSS — " : c.node.type === "elite" ? "ELITE — " : ""}Floor ${c.node.row + 1} · Turn ${c.turn}</div>
  <div class="log">${logLines}</div>
  ${targeting ? `<div class="hint-line">🎯 Choose a target for ${esc(cardName(selected))} — or press Esc to cancel</div>` : ""}
  <main class="arena">
    <div class="fighter hero" data-fighter="hero">
      ${heroArt()}
      <div class="nameplate"><div class="fname">🪔 The Lantern-Keeper</div>
        <div class="ehp"><div style="width:${Math.max(0, run.hp / run.maxHp * 100)}%"></div><span>${run.hp} / ${run.maxHp} HP</span></div></div>
      ${statusPips(c, true, run)}
    </div>
    <div class="enemies">${enemies}</div>
  </main>
  <section class="combat-bottom">
    <div class="pile"><div class="stack">🂠</div><div class="count">${c.drawPile.length}</div>Draw pile</div>
    <div class="energy-orb" title="Energy"><div class="num">${c.energy}/${c.maxEnergy}</div><div class="lbl">Energy</div></div>
    <div class="hand">${hand || `<div style="color:#d9c9a8;font-size:18px;padding-bottom:60px">No cards in hand — end the turn.</div>`}</div>
    <button class="end-turn" data-act="end-turn">End Turn ⏭<br><small style="font-size:13px">[Space]</small></button>
    <div class="pile"><div class="stack">🗑</div><div class="count">${c.discard.length}</div>Discard</div>
  </section>`;
}

function rewardScreen(run) {
  const r = run.reward;
  const choices = r.choices.map((card) =>
    cardHtml(card, { pickable: true, attrs: `data-reward="${card.uid}"` })).join("");
  return `<main class="screen">
    <div class="panel" style="width:100%">
      <h2>${r.boss ? "👑 The Librarian Falls!" : "✨ Victory!"}</h2>
      <p class="reward-line">🪙 +${r.gold} gold${r.relic ? ` &nbsp;·&nbsp; ${RELICS[r.relic].icon} Relic: <b>${esc(RELICS[r.relic].name)}</b> — ${esc(RELICS[r.relic].text)}` : ""}</p>
      <p>Choose a card to add to your deck (${run.deck.length} cards):</p>
      <div class="choice-row">${choices}</div>
      <div style="text-align:center"><button class="skip-btn" data-act="skip-reward">Skip — keep the deck lean</button></div>
    </div>
  </main>`;
}

function shopScreen(run) {
  const s = run.shop;
  const items = s.stock.map((item, i) => {
    const cant = run.gold < item.price;
    return `<div class="shop-item ${item.sold ? "sold" : cant ? "cant" : ""}">
      ${cardHtml(item.card, { pickable: !item.sold && !cant, attrs: `data-buy="${i}"` })}
      <div class="price">${item.sold ? "SOLD" : `🪙 ${item.price}`}</div></div>`;
  }).join("");
  const relic = s.relic ? `<div class="shop-item ${s.relic.sold ? "sold" : run.gold < s.relic.price ? "cant" : ""}">
      <div class="card power rare" data-buy-relic="1" role="button" tabindex="0" style="cursor:pointer">
        <div style="font-size:64px;padding-top:34px">${RELICS[s.relic.id].icon}</div>
        <div class="cname">${esc(RELICS[s.relic.id].name)}</div>
        <div class="ckind">relic</div><div class="ctext">${esc(RELICS[s.relic.id].text)}</div>
        <div class="crarity">relic</div></div>
      <div class="price">${s.relic.sold ? "SOLD" : `🪙 ${s.relic.price}`}</div></div>` : "";
  return `<main class="screen">
    <div class="panel" style="width:100%;max-width:1180px">
      <h2>🛒 The Margin Merchant</h2>
      <p>"Everything must go — the shelves are on fire." &nbsp; You have 🪙 ${run.gold}.</p>
      <div class="choice-row">${items}${relic}</div>
      <div style="text-align:center">
        ${s.removed ? "" : `<button class="skip-btn" data-act="remove-card">✂ Remove a card from your deck — 🪙 ${s.removalPrice}</button> `}
        <button class="skip-btn" data-act="leave">Leave the shop →</button>
      </div>
    </div>
  </main>`;
}

function restScreen(run) {
  const heal = Math.round(run.maxHp * 0.3);
  const upgradable = run.deck.filter((c) => !c.up);
  return `<main class="screen">
    <div class="panel" style="width:100%;max-width:1080px">
      <h2>🔥 A Quiet Alcove</h2>
      <p>The fire has not reached this corner yet. Rest, or sharpen a card by lantern-light.</p>
      <div style="text-align:center">
        <button class="big-btn" data-act="rest-heal" style="font-size:20px">😴 Rest — heal ${heal} HP</button>
      </div>
      <p style="margin-top:18px">…or upgrade one card (+):</p>
      <div class="deck-grid">${upgradable.map((card) =>
        cardHtml(card, { pickable: true, attrs: `data-upgrade="${card.uid}"` })).join("")}</div>
    </div>
  </main>`;
}

function eventScreen(run) {
  const ev = run.event;
  const body = ev.resolved
    ? `<p style="font-size:19px">${esc(ev.resolved)}</p>
       <div style="text-align:center"><button class="big-btn" data-act="leave" style="font-size:20px">Continue →</button></div>`
    : `<div class="event-choices">${ev.choices.map((ch, i) =>
        `<button class="event-choice" data-event="${i}"><b>${esc(ch.label)}</b><span>${esc(ch.detail)}</span></button>`).join("")}</div>`;
  return `<main class="screen"><div class="panel" style="width:100%;max-width:720px">
    <div class="event-icon">${ev.icon}</div><h2>${esc(ev.title)}</h2><p>${esc(ev.body)}</p>${body}
  </div></main>`;
}

function endScreen(run, won) {
  const s = run.stats;
  return `<main class="screen">
    <div style="font-size:64px">${won ? "🏆" : "💀"}</div>
    <h1 class="title" style="font-size:58px">${won ? "The Archive Is Saved" : "The Lantern Goes Out"}</h1>
    <p class="subtitle">${won
      ? "The Pale Librarian dissolves into margin-notes and morning light. The stacks cool, the ink settles, and your deck — every card you chose — becomes part of the catalogue."
      : `You fell on floor ${Math.max(1, run.floor)} of 8. The ash-creatures shelve your lantern between the atlases. Another keeper will climb tomorrow.`}</p>
    <div class="stats-grid">
      <div><b>${s.fights}</b><span>fights won</span></div>
      <div><b>${s.elites}</b><span>elites felled</span></div>
      <div><b>${run.deck.length}</b><span>cards in deck</span></div>
      <div><b>${s.cardsPlayed}</b><span>cards played</span></div>
      <div><b>${s.damageDealt}</b><span>damage dealt</span></div>
      <div><b>${run.relics.length}</b><span>relics carried</span></div>
    </div>
    <button class="big-btn" data-act="restart">↻ &nbsp;Climb again</button>
  </main>`;
}

function deckModal(run, actions) {
  if (!actions.showDeck) return "";
  const sorted = [...run.deck].sort((a, b) => cardName(a).localeCompare(cardName(b)));
  return `<div class="modal-veil" data-act="close-deck"><div class="modal">
    <h2>🂠 Your Deck — ${run.deck.length} cards</h2>
    <div class="deck-grid">${sorted.map((card) => cardHtml(card)).join("")}</div>
    <div style="text-align:center"><button class="skip-btn" data-act="close-deck">Close [Esc]</button></div>
  </div></div>`;
}

function removeModal(run, actions) {
  if (!actions.removing) return "";
  return `<div class="modal-veil"><div class="modal">
    <h2>✂ Remove one card (🪙 ${run.shop.removalPrice})</h2>
    <div class="deck-grid">${run.deck.map((card) =>
      cardHtml(card, { pickable: true, attrs: `data-remove="${card.uid}"` })).join("")}</div>
    <div style="text-align:center"><button class="skip-btn" data-act="cancel-remove">Cancel</button></div>
  </div></div>`;
}

export function render(run, actions) {
  const app = document.getElementById("app");
  let body = "";
  if (run.screen === "title") body = titleScreen(run);
  else if (run.screen === "map") body = topBar(run, actions) + mapScreen(run);
  else if (run.screen === "combat") body = topBar(run, actions) + combatScreen(run);
  else if (run.screen === "reward") body = topBar(run, actions) + rewardScreen(run);
  else if (run.screen === "shop") body = topBar(run, actions) + shopScreen(run);
  else if (run.screen === "rest") body = topBar(run, actions) + restScreen(run);
  else if (run.screen === "event") body = topBar(run, actions) + eventScreen(run);
  else if (run.screen === "victory") body = topBar(run, actions) + endScreen(run, true);
  else if (run.screen === "defeat") body = topBar(run, actions) + endScreen(run, false);
  app.innerHTML = body + deckModal(run, actions) + removeModal(run, actions);
  document.getElementById("status").textContent =
    `${run.screen}. HP ${run.hp} of ${run.maxHp}. Gold ${run.gold}. Floor ${run.floor}.`;
}
