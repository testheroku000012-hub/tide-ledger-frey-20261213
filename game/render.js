// render.js — draws every screen of Tide Ledger from engine state.
// Buttons and cards carry data-action attributes; main.js listens once and
// routes each click back into the engine, then re-renders.
import { CARDS, RELICS } from "./cards.js";
import { NODE_META, cardDef, nodeById, reachableNodes } from "./engine.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function cardHtml(instance, opts = {}) {
  const card = cardDef(instance);
  const classes = ["card", card.type, card.rarity === "rare" ? "rare" : "", opts.mini ? "mini" : "",
    opts.unplayable ? "unplayable" : "", opts.selected ? "selected" : ""].join(" ");
  const tilt = opts.tilt ? ` style="transform: rotate(${opts.tilt}deg) translateY(${Math.abs(opts.tilt) * 2.2}px)"` : "";
  const tideTag = card.tide ? `<span class="tide-tag ${card.tide}">${card.tide.toUpperCase()}</span>` : "";
  const keyHint = opts.keyHint ? `<span class="key-hint">${opts.keyHint}</span>` : "";
  return `<div class="${classes}"${tilt} ${opts.attrs || ""} title="${esc(card.name)}">
    <div class="cost">${card.cost}</div>${tideTag}
    <div class="card-name">${esc(card.name)}</div>
    <div class="card-art">${card.glyph}</div>
    <div class="card-type">${card.type} · ${card.rarity}</div>
    <div class="card-text">${card.text}</div>${keyHint}
  </div>`;
}

export function renderTopbar(run) {
  const hpClass = run.hp <= run.maxHp * 0.3 ? "stat hp-low" : "stat";
  document.getElementById("run-stats").innerHTML = `
    <span class="${hpClass}"><span class="stat-label">♥ HP</span><b>${run.hp}/${run.maxHp}</b></span>
    <span class="stat"><span class="stat-label">¤ Gold</span><b>${run.gold}</b></span>
    <span class="stat"><span class="stat-label">Room</span><b>${run.floor} / 8</b></span>
    <span class="stat"><span class="stat-label">Seed</span><b>${run.seed}</b></span>`;
  document.getElementById("deck-count").textContent = run.deck.length;
  document.getElementById("relic-row").innerHTML = run.relics.map((id) =>
    `<span class="relic" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].glyph}</span>`).join("");
}

function titleScreen(run) {
  return `<section class="title-screen">
    <div class="lighthouse">♜</div>
    <h2>TIDE LEDGER</h2>
    <p class="tagline">You keep the last lighthouse on a drowned coast. Every borrowed
    light is written in the Ledger — and tonight, the Ledger Keeper comes to collect.</p>
    <div class="title-rules">
      <div class="rule-card"><h3>◐ THE TIDE TURNS</h3>
        <p>Turns alternate <b>Flood</b> and <b>Ebb</b>. Flood swells attack cards;
        Ebb deepens Block and draw. Read the dial, time your hand.</p></div>
      <div class="rule-card"><h3>§ BORROW, THEN PAY</h3>
        <p>Ledger cards are strong now and owe Energy next turn. Borrow to survive
        the big intent — or feed the debt to a Debt Collector.</p></div>
      <div class="rule-card"><h3>⚔ READ THE INTENT</h3>
        <p>Every foe shows its next move above its head. Block the 14, ignore the
        guard, kill the hexer first. Eight rooms end at the Keeper.</p></div>
    </div>
    <button class="big-btn" data-action="start-run">Light the lamp — begin the run</button>
    <p class="seed-line">Seed ${run.seed} · a full run is 8 rooms · keyboard &amp; mouse · sound on</p>
  </section>`;
}

function chartScreen(run) {
  const reachable = new Set(reachableNodes(run).map((n) => n.id));
  const edges = [];
  for (const node of run.chart) {
    for (const targetId of node.edges) {
      const target = nodeById(run, targetId);
      const taken = node.done && target.done;
      const open = reachable.has(targetId) && (run.at === node.id || !run.at);
      edges.push(`<line class="chart-edge ${taken ? "taken" : open ? "open" : ""}"
        x1="${node.x * 11.2}" y1="${node.y * 5.2}" x2="${target.x * 11.2}" y2="${target.y * 5.2}" />`);
    }
  }
  const nodes = run.chart.map((node) => {
    const meta = NODE_META[node.type];
    const state = node.id === run.at ? "current done"
      : reachable.has(node.id) ? "reachable"
      : node.done ? "done" : "locked";
    const action = reachable.has(node.id) ? `data-action="enter-node" data-node="${node.id}"` : "";
    return `<button class="node ${node.type} ${state}" style="left:${node.x}%;top:${node.y}%"
      ${action} title="${meta.label}">${meta.glyph}<span class="node-label">${meta.label}</span></button>`;
  }).join("");
  const legend = Object.values(NODE_META).map((m) => `<span><b>${m.glyph}</b> ${m.label}</span>`).join("");
  return `<section>
    <div class="screen-head"><h2>THE CHART</h2>
      <p>${esc(run.log)} Choose the next room — every road ends at the Ledger Keeper.</p></div>
    <div class="chart-wrap"><svg viewBox="0 0 1120 520" preserveAspectRatio="none">${edges.join("")}</svg>${nodes}</div>
    <div class="chart-legend">${legend}</div>
  </section>`;
}

function intentHtml(foe) {
  if (foe.hp <= 0) return `<div class="intent guard"><span class="intent-word">sunk</span></div>`;
  const move = foe.intent;
  if (move.kind === "attack") {
    let dmg = move.dmg + foe.strength;
    if (foe.weak > 0) dmg = Math.floor(dmg * 0.75);
    return `<div class="intent"><span>⚔</span> ${dmg}${move.hits ? ` ×${move.hits}` : ""}
      <span class="intent-word">${esc(move.word)}</span></div>`;
  }
  if (move.kind === "guard") return `<div class="intent guard"><span>⛨</span> ${move.block}
    <span class="intent-word">${esc(move.word)}</span></div>`;
  if (move.kind === "buff") return `<div class="intent buff"><span>▲</span> +${move.strength} Str
    <span class="intent-word">${esc(move.word)}</span></div>`;
  return `<div class="intent buff"><span>≋</span> ${move.weak} Weak
    <span class="intent-word">${esc(move.word)}</span></div>`;
}

function badgesHtml(fighter, isKeeper = false) {
  const badges = [];
  if (fighter.block > 0) badges.push(`<span class="badge block">⛨ ${fighter.block} Block</span>`);
  if (fighter.strength > 0) badges.push(`<span class="badge strength">▲ ${fighter.strength} Strength</span>`);
  if (fighter.weak > 0) badges.push(`<span class="badge weak">≋ ${fighter.weak} Weak</span>`);
  if (fighter.vulnerable > 0) badges.push(`<span class="badge vulnerable">◎ ${fighter.vulnerable} Vulnerable</span>`);
  if (isKeeper && fighter.debt > 0) badges.push(`<span class="badge debt">§ owes ${fighter.debt} Energy</span>`);
  return `<div class="badges">${badges.join("")}</div>`;
}

function hpBar(hp, maxHp) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar"><div class="fill" style="width:${pct}%"></div>
    <div class="hp-text">${Math.max(0, hp)} / ${maxHp} HP</div></div>`;
}

function battleScreen(run, ui) {
  const b = run.battle;
  const node = nodeById(run, b.nodeId);
  const title = b.nodeType === "boss" ? "THE LEDGER KEEPER"
    : b.nodeType === "elite" ? "ELITE — SOMETHING OLD" : `ROOM ${node.row + 1} — THE ROCKS`;
  const pips = Array.from({ length: 6 }, (_, i) => {
    const turn = b.turn + i;
    const tide = turn % 2 === 1 ? "flood" : "ebb";
    return `<span class="tide-pip ${tide} ${i === 0 ? "now" : ""}"></span>`;
  }).join("");
  const floatsFor = (name) => b.floats.filter((f) => f.target === name)
    .map((f) => `<span class="float-num ${f.good ? "good" : ""}">${f.text}</span>`).join("");
  const enemies = b.foes.map((foe, i) => `
    <div class="enemy ${foe.boss ? "boss" : ""} ${foe.hp <= 0 ? "dead" : ""} ${ui.selectedCard !== null && foe.hp > 0 ? "targetable" : ""}"
      data-action="target-foe" data-foe="${i}">
      ${intentHtml(foe)}${floatsFor(foe.name)}
      <div class="figure">${foe.glyph}</div>
      <div class="name">${esc(foe.name)}</div>
      <div class="kind">${esc(foe.kind)}</div>
      ${hpBar(foe.hp, foe.maxHp)}${badgesHtml(foe)}
    </div>`).join("");
  const mid = (b.hand.length - 1) / 2;
  const hand = b.hand.map((instance, i) => {
    const card = cardDef(instance);
    return cardHtml(instance, {
      tilt: (i - mid) * 3.4,
      keyHint: i + 1,
      unplayable: card.cost > b.energy,
      selected: ui.selectedCard === i,
      attrs: `data-action="play-card" data-index="${i}"`,
    });
  }).join("");
  const tideWord = b.tide === "flood" ? "FLOOD — attacks swell" : "EBB — guard &amp; draw deepen";
  return `<section>
    <div class="battle-head">
      <h2>${title}</h2><span class="room-note">turn ${b.turn} · ${esc(b.log)}</span>
      <div class="tide-dial ${b.tide}">
        <span class="tide-now">${b.tide === "flood" ? "↯ FLOOD" : "≋ EBB"}</span>
        <span class="tide-pips">${pips}</span>
        <span class="tide-next">${tideWord}</span>
      </div>
    </div>
    <div class="arena">
      <div class="keeper ${ui.keeperShake ? "shake" : ""}">
        ${floatsFor("keeper")}
        <div class="figure">♜</div>
        <div class="name">The Keeper</div>
        <div class="title-line">you, and the lamp</div>
        ${hpBar(run.hp, run.maxHp)}${badgesHtml(b, true)}
      </div>
      <div class="enemies">${enemies}</div>
    </div>
    <div class="hand-zone">
      <div class="energy-orb"><div><div class="energy-num">${b.energy}/${b.maxEnergy}</div>
        <div class="energy-word">Energy</div></div></div>
      <div class="pile-box"><div class="pile-icon">▤</div>
        <div class="pile-count">${b.drawPile.length}</div><div class="pile-label">Draw pile</div></div>
      <div class="hand">${hand || '<p class="room-note">Your hand is empty.</p>'}</div>
      <div class="pile-box"><div class="pile-icon">▦</div>
        <div class="pile-count">${b.discardPile.length}</div><div class="pile-label">Discard</div></div>
      <button class="end-turn" data-action="end-turn">End turn ⏎</button>
    </div>
    <p class="combat-log">${ui.selectedCard !== null
      ? "<b>Choose a target</b> — click a foe, or press the card again to cancel."
      : `Deck of <b>${run.deck.length}</b> cards · click a card, then a foe · <b>E</b> ends the turn`}</p>
  </section>`;
}

function rewardScreen(run) {
  const r = run.reward;
  const relicLine = r.relic
    ? `<p class="loot-line">Relic claimed: <b>${RELICS[r.relic].glyph} ${esc(RELICS[r.relic].name)}</b> — ${esc(RELICS[r.relic].text)}</p>` : "";
  return `<section>
    <div class="screen-head"><h2>${r.treasure ? "THE CACHE" : "THE ROCKS ARE QUIET"}</h2>
      <p>${r.treasure ? "Salt, brass and somebody else's savings." : "The lamp steadies. Choose one card for your deck."}</p></div>
    <p class="loot-line">+<b>${r.gold} gold</b> · HP <b>${run.hp}/${run.maxHp}</b> · deck of <b>${run.deck.length}</b></p>
    ${relicLine}
    <div class="choice-row">${r.choices.map((c, i) => `
      <div class="choice-card">${cardHtml(c, { attrs: `data-action="take-reward" data-index="${i}"` })}</div>`).join("")}
    </div>
    <div class="center-actions">
      <button class="action-btn" data-action="skip-reward">Skip the card — keep the deck lean</button>
    </div>
  </section>`;
}

function shopScreen(run) {
  const shop = run.shop;
  const cardStock = shop.cards.map((c, i) => `
    <div class="choice-card">
      ${cardHtml(c, { attrs: `data-action="buy-card" data-index="${i}"` })}
      <div class="price-tag ${run.gold < c.price ? "cannot" : ""}">¤ ${c.price} gold</div>
    </div>`).join("");
  const relicStock = shop.relic ? `
    <div class="choice-card">
      <div class="card power" data-action="buy-relic">
        <div class="card-name">${esc(RELICS[shop.relic.id].name)}</div>
        <div class="card-art">${RELICS[shop.relic.id].glyph}</div>
        <div class="card-type">relic</div>
        <div class="card-text">${esc(RELICS[shop.relic.id].text)}</div>
      </div>
      <div class="price-tag ${run.gold < shop.relic.price ? "cannot" : ""}">¤ ${shop.relic.price} gold</div>
    </div>` : "";
  return `<section>
    <div class="screen-head"><h2>THE CHANDLER</h2>
      <p>"Oil, rope, and cards the sea gave back." You carry <b>${run.gold} gold</b>.</p></div>
    <div class="choice-row">${cardStock}${relicStock}</div>
    <div class="center-actions">
      <button class="action-btn" data-action="buy-remove" ${shop.removed || run.gold < shop.removePrice ? "disabled" : ""}>
        Burn a card from your deck — ¤ ${shop.removePrice}</button>
      <button class="action-btn primary" data-action="leave-room">Back to the chart</button>
    </div>
  </section>`;
}

function restScreen(run) {
  const upgradable = run.deck.map((c, i) => ({ c, i })).filter(({ c }) => !c.up).slice(0, 5);
  return `<section>
    <div class="screen-head"><h2>THE HEARTH</h2>
      <p>A lee shore, a kettle, ten quiet minutes. Heal, or hone one card by lamplight.</p></div>
    <p class="loot-line">HP <b>${run.hp}/${run.maxHp}</b> · resting heals <b>${Math.floor(run.maxHp * 0.3)} HP</b></p>
    <div class="choice-row">${upgradable.map(({ c, i }) => `
      <div class="choice-card">${cardHtml(c, { mini: true, attrs: `data-action="rest-upgrade" data-index="${i}"` })}
        <div class="price-tag">hone this card +</div></div>`).join("")}
    </div>
    <div class="center-actions">
      <button class="action-btn primary" data-action="rest-heal">Rest — heal ${Math.floor(run.maxHp * 0.3)} HP</button>
    </div>
  </section>`;
}

function eventScreen(run) {
  const event = run.event;
  const choices = event.choices.map((choice, i) => {
    const disabled = choice.needGold && run.gold < choice.needGold;
    return `<button class="event-choice" data-action="event-choice" data-index="${i}" ${disabled ? "disabled" : ""}>
      ${choice.label}${disabled ? ` (needs ${choice.needGold} gold)` : ""}</button>`;
  }).join("");
  return `<section>
    <div class="event-panel">
      <div class="event-glyph">${event.glyph}</div>
      <h3>${esc(event.title)}</h3>
      <p>${esc(event.body)}</p>
      <div class="event-choices">${choices}</div>
    </div>
  </section>`;
}

function endScreen(run, won) {
  const s = run.stats;
  return `<section class="end-screen">
    <div class="end-glyph">${won ? "☀" : "☠"}</div>
    <h2>${won ? "THE BOOK IS CLOSED" : "THE LAMP GOES OUT"}</h2>
    <p>${won
      ? "The Ledger Keeper bows, strikes your name from the page, and rows away into a calm sea. The light holds — this season, at least."
      : "The tide takes the rocks, the lamp, and the last page with your name on it. Somewhere, a new keeper is already climbing the stairs."}</p>
    <div class="run-summary">
      <div class="summary-box"><div class="sum-num">${run.floor}/8</div><div class="sum-label">Rooms</div></div>
      <div class="summary-box"><div class="sum-num">${s.battlesWon}</div><div class="sum-label">Battles won</div></div>
      <div class="summary-box"><div class="sum-num">${s.elitesSlain}</div><div class="sum-label">Elites slain</div></div>
      <div class="summary-box"><div class="sum-num">${run.deck.length}</div><div class="sum-label">Cards in deck</div></div>
      <div class="summary-box"><div class="sum-num">${s.cardsPlayed}</div><div class="sum-label">Cards played</div></div>
      <div class="summary-box"><div class="sum-num">${run.gold}</div><div class="sum-label">Gold kept</div></div>
    </div>
    <button class="big-btn" data-action="new-run">Light the lamp again</button>
    <p class="seed-line">Seed ${run.seed} · every run charts a different coast</p>
  </section>`;
}

export function render(run, ui) {
  renderTopbar(run);
  const stage = document.getElementById("stage");
  if (run.screen === "title") stage.innerHTML = titleScreen(run);
  else if (run.screen === "chart") stage.innerHTML = chartScreen(run);
  else if (run.screen === "battle") stage.innerHTML = battleScreen(run, ui);
  else if (run.screen === "reward") stage.innerHTML = rewardScreen(run);
  else if (run.screen === "shop") stage.innerHTML = shopScreen(run);
  else if (run.screen === "rest") stage.innerHTML = restScreen(run);
  else if (run.screen === "event") stage.innerHTML = eventScreen(run);
  else if (run.screen === "victory") stage.innerHTML = endScreen(run, true);
  else if (run.screen === "defeat") stage.innerHTML = endScreen(run, false);
}

export function deckOverlay(run) {
  const counts = {};
  for (const c of run.deck) {
    const key = `${c.id}${c.up ? "+" : ""}`;
    counts[key] = (counts[key] || 0) + 1;
  }
  const cards = Object.entries(counts).map(([key, count]) => {
    const up = key.endsWith("+");
    const id = up ? key.slice(0, -1) : key;
    return `<div class="choice-card">${cardHtml({ id, up }, { mini: true })}
      <div class="price-tag">× ${count}</div></div>`;
  }).join("");
  return `<div class="overlay-card">
    <h2>YOUR DECK — ${run.deck.length} CARDS</h2>
    <p>Relics: ${run.relics.map((id) => `${RELICS[id].glyph} ${esc(RELICS[id].name)}`).join(" · ") || "none yet"}</p>
    <div class="deck-grid">${cards}</div>
    <div class="center-actions"><button class="action-btn primary" data-action="close-overlay">Close</button></div>
  </div>`;
}

export function chartOverlay(run) {
  return `<div class="overlay-card" style="max-width:1120px">
    <h2>THE CHART</h2><p>Rooms cleared are brass. The Keeper waits at the top.</p>
    ${chartScreen(run).replace(/<div class="screen-head">[\s\S]*?<\/div>/, "")}
    <div class="center-actions"><button class="action-btn primary" data-action="close-overlay">Close</button></div>
  </div>`;
}

export { CARDS };
