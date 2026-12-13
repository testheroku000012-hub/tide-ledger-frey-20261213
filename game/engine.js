// engine.js — the rules of Tide Ledger: seeded runs, the chart of rooms,
// turn-based card combat with the Flood/Ebb tide, rewards, shops and rests.
// Pure state in, state out; render.js draws whatever this file decides.
import { CARDS, STARTER_DECK, RELICS, FOES, ENCOUNTERS, EVENTS } from "./cards.js";

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export const pick = (rng, list) => list[Math.floor(rng() * list.length)];
export const randInt = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
export function shuffle(rng, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const NODE_META = {
  battle: { glyph: "⚔", label: "Battle" },
  elite: { glyph: "♞", label: "Elite" },
  rest: { glyph: "♨", label: "Hearth" },
  shop: { glyph: "¤", label: "Chandler" },
  event: { glyph: "?", label: "Tale" },
  treasure: { glyph: "⚱", label: "Cache" },
  boss: { glyph: "♜", label: "The Ledger Keeper" },
};

// Eight rows of rooms: a gentle first fight, a hearth before the boss, and
// the Ledger Keeper alone at the top — the room that ends the run.
export function buildChart(rng) {
  const rows = [];
  const rowTypes = [
    ["battle", "battle", "battle"],
    ["battle", "event", "battle", "shop"],
    ["elite", "battle", "event", "battle"],
    ["rest", "battle", "treasure", "event"],
    ["battle", "elite", "shop", "battle"],
    ["event", "battle", "elite", "rest"],
    ["rest", "rest", "shop"],
    ["boss"],
  ];
  rowTypes.forEach((types, row) => {
    const shuffled = row === 0 || row === 7 ? types : shuffle(rng, types);
    rows.push(shuffled.map((type, col) => ({
      id: `r${row}c${col}`, row, col, type,
      x: ((col + 1) / (shuffled.length + 1)) * 100 + (rng() * 6 - 3),
      y: 90 - row * 11.3,
      edges: [], done: false,
    })));
  });
  for (let row = 0; row < rows.length - 1; row++) {
    for (const node of rows[row]) {
      const next = rows[row + 1];
      const sorted = [...next].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      const count = next.length === 1 ? 1 : (rng() < 0.55 ? 2 : 1);
      node.edges = sorted.slice(0, count).map((n) => n.id);
    }
    // Every room above must be reachable from somewhere below.
    for (const above of rows[row + 1]) {
      if (!rows[row].some((n) => n.edges.includes(above.id))) {
        const nearest = [...rows[row]].sort((a, b) => Math.abs(a.x - above.x) - Math.abs(b.x - above.x))[0];
        nearest.edges.push(above.id);
      }
    }
  }
  return rows.flat();
}

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng,
    hp: 72, maxHp: 72, gold: 60,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: ["brass_compass"],
    chart: buildChart(rng),
    at: null,            // node id the keeper stands on
    floor: 0,            // rooms cleared
    screen: "title",
    battle: null, reward: null, shop: null, event: null,
    stats: { battlesWon: 0, cardsPlayed: 0, goldEarned: 0, elitesSlain: 0 },
    log: "The lamp is lit. The tide is coming in.",
  };
}

export const nodeById = (run, id) => run.chart.find((n) => n.id === id);
export function reachableNodes(run) {
  if (!run.at) return run.chart.filter((n) => n.row === 0);
  return nodeById(run, run.at).edges.map((id) => nodeById(run, id));
}

// An upgraded card hits and guards harder; the name gains a brass plus.
export function cardDef(instance) {
  const base = CARDS[instance.id];
  if (!instance.up) return { ...base, id: instance.id, up: false };
  const fx = { ...base.fx };
  if (fx.dmg) fx.dmg += 3;
  if (fx.block) fx.block += 3;
  if (fx.heal) fx.heal += 3;
  return { ...base, id: instance.id, up: true, name: `${base.name} +`, fx };
}

export function rewardChoices(run, elite = false) {
  const pool = Object.keys(CARDS).filter((id) => {
    const rarity = CARDS[id].rarity;
    return rarity !== "starter" && (elite || rarity !== "rare" || run.rng() < 0.35);
  });
  return shuffle(run.rng, pool).slice(0, 3).map((id) => ({ id, up: false }));
}

export function gainRelic(run) {
  const missing = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  if (!missing.length) { run.gold += 60; return null; }
  const id = pick(run.rng, missing);
  run.relics.push(id);
  if (id === "barnacle_heart") { run.maxHp += 12; run.hp += 12; }
  return id;
}

function spawnFoe(run, foeId, floor) {
  const def = FOES[foeId];
  const hp = randInt(run.rng, def.hp[0], def.hp[1]) + Math.floor(floor * 1.2);
  return {
    foeId, name: def.name, kind: def.kind, glyph: def.glyph, boss: Boolean(def.boss),
    hp, maxHp: hp, block: 0, strength: 0, weak: 0, vulnerable: 0,
    moveIndex: randInt(run.rng, 0, def.moves.length - 1),
    intent: null,
  };
}
function rollIntent(run, foe) {
  const moves = FOES[foe.foeId].moves;
  foe.intent = moves[foe.moveIndex % moves.length];
  foe.moveIndex += 1;
}

export function startBattle(run, node) {
  const tier = node.type === "boss" ? "boss"
    : node.type === "elite" ? "elite"
    : node.row <= 1 ? "early" : node.row <= 4 ? "mid" : "late";
  const foes = pick(run.rng, ENCOUNTERS[tier]).map((id) => spawnFoe(run, id, node.row));
  foes.forEach((foe) => rollIntent(run, foe));
  const battle = {
    nodeId: node.id, nodeType: node.type, foes,
    drawPile: shuffle(run.rng, run.deck.map((c) => ({ ...c }))),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 3, maxEnergy: 3, debt: 0, debtForgiven: false,
    block: run.relics.includes("brass_compass") ? 8 : 0,
    strength: run.relics.includes("storm_glass") ? 1 : 0,
    weak: 0, powers: [], turn: 0, tide: "flood", over: false, won: false,
    log: node.type === "boss"
      ? "The Ledger Keeper opens the book to your page."
      : "Something climbs the rocks toward the light.",
    floats: [],
  };
  run.battle = battle;
  run.screen = "battle";
  beginTurn(run, true);
  return battle;
}

export function drawCards(run, count) {
  const b = run.battle;
  for (let i = 0; i < count; i++) {
    if (!b.drawPile.length) {
      if (!b.discardPile.length) return;
      b.drawPile = shuffle(run.rng, b.discardPile);
      b.discardPile = [];
    }
    if (b.hand.length < 10) b.hand.push(b.drawPile.pop());
  }
}

// The tide turns every round: Flood swells attacks, Ebb deepens guard and draw.
export function beginTurn(run, first = false) {
  const b = run.battle;
  b.turn += 1;
  b.tide = b.turn % 2 === 1 ? "flood" : "ebb";
  if (!first && !b.powers.includes("keeper_oath")) b.block = 0;
  if (b.powers.includes("storm_lantern")) b.block += 4;
  let owed = b.debt;
  if (owed > 0 && run.relics.includes("keeper_key") && !b.debtForgiven) {
    owed = 0; b.debtForgiven = true;
    b.log = "The Keeper's Key turns; the debt is forgiven.";
  }
  b.energy = Math.max(0, b.maxEnergy - owed);
  b.debt = 0;
  drawCards(run, 5 + (first && run.relics.includes("gull_feather") ? 1 : 0));
}

function tideBonus(run, card) {
  if (!card.tide || card.tide !== run.battle.tide) return 0;
  return 4 + (run.relics.includes("tide_table") ? 2 : 0);
}

function damageFoe(run, foe, raw) {
  let amount = raw;
  if (foe.vulnerable > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(foe.block, amount);
  foe.block -= blocked;
  foe.hp -= amount - blocked;
  run.battle.floats.push({ target: foe.name, text: `-${amount - blocked}`, good: false });
  return amount - blocked;
}

export function livingFoes(run) {
  return run.battle.foes.filter((f) => f.hp > 0);
}

// Play hand[index] at foes[targetIndex]. Returns a log line, or null if illegal.
export function playCard(run, index, targetIndex = 0) {
  const b = run.battle;
  const instance = b.hand[index];
  if (!instance || b.over) return null;
  const card = cardDef(instance);
  if (card.cost > b.energy) return null;
  const targets = card.fx.allFoes ? livingFoes(run)
    : [b.foes[targetIndex]].filter((f) => f && f.hp > 0);
  const needsTarget = Boolean(card.fx.dmg || card.fx.weak || card.fx.vulnerable);
  if (needsTarget && !targets.length) return null;

  b.energy -= card.cost;
  b.hand.splice(index, 1);
  run.stats.cardsPlayed += 1;
  const bonus = tideBonus(run, card);
  const fx = card.fx;
  const notes = [];

  if (fx.dmg) {
    let dmg = fx.dmg + b.strength + (card.tide === "flood" ? bonus : 0);
    if (fx.debtBonus) dmg += fx.debtBonus * b.debt;
    if (b.weak > 0) dmg = Math.max(0, Math.floor(dmg * 0.75));
    for (const foe of targets) {
      for (let hit = 0; hit < (fx.hits || 1); hit++) {
        if (foe.hp > 0) damageFoe(run, foe, dmg);
      }
    }
    notes.push(`${card.name} strikes for ${dmg}${fx.hits ? ` ×${fx.hits}` : ""}.`);
  }
  if (fx.block) {
    const gained = fx.block + (card.tide === "ebb" ? bonus : 0);
    b.block += gained;
    notes.push(`+${gained} Block.`);
  }
  if (fx.weak) targets.forEach((f) => { f.weak += fx.weak; });
  if (fx.vulnerable) targets.forEach((f) => { f.vulnerable += fx.vulnerable; });
  if (fx.strength) { b.strength += fx.strength; notes.push(`+${fx.strength} Strength.`); }
  if (fx.energy) { b.energy += fx.energy; notes.push(`+${fx.energy} Energy.`); }
  if (fx.debt) { b.debt += fx.debt; notes.push(`You owe ${b.debt} Energy next turn.`); }
  if (fx.heal) {
    run.hp = Math.min(run.maxHp, run.hp + fx.heal);
    notes.push(`Healed ${fx.heal} HP.`);
  }
  if (fx.power && !b.powers.includes(fx.power)) {
    b.powers.push(fx.power);
    notes.push(`${card.name} takes hold.`);
  }
  if (fx.draw) {
    const extra = card.tide === "ebb" && bonus ? 1 : 0;
    drawCards(run, fx.draw + extra);
    notes.push(`Drew ${fx.draw + extra}.`);
  }
  if (fx.exhaust || card.type === "power") b.exhaustPile.push(instance);
  else b.discardPile.push(instance);

  b.log = notes.join(" ") || `${card.name} is played.`;
  checkBattleEnd(run);
  return b.log;
}

export function endTurn(run) {
  const b = run.battle;
  if (!b || b.over) return;
  b.discardPile.push(...b.hand);
  b.hand = [];
  for (const foe of livingFoes(run)) {
    const move = foe.intent;
    foe.block = 0;
    if (move.kind === "attack") {
      let dmg = move.dmg + foe.strength;
      if (foe.weak > 0) dmg = Math.floor(dmg * 0.75);
      for (let hit = 0; hit < (move.hits || 1); hit++) {
        const blocked = Math.min(b.block, dmg);
        b.block -= blocked;
        run.hp -= dmg - blocked;
        b.floats.push({ target: "keeper", text: `-${dmg - blocked}`, good: false });
      }
      b.log = `${foe.name}: ${move.word} for ${dmg}${move.hits ? ` ×${move.hits}` : ""}.`;
    } else if (move.kind === "guard") {
      foe.block += move.block;
      b.log = `${foe.name} guards (+${move.block} Block).`;
    } else if (move.kind === "buff") {
      foe.strength += move.strength;
      b.log = `${foe.name} grows stronger (+${move.strength} Strength).`;
    } else if (move.kind === "hex") {
      b.weak += move.weak;
      b.log = `${foe.name} hexes you (${move.weak} Weak).`;
    }
    if (foe.weak > 0) foe.weak -= 1;
    if (foe.vulnerable > 0) foe.vulnerable -= 1;
    rollIntent(run, foe);
    if (run.hp <= 0) break;
  }
  if (b.weak > 0) b.weak -= 1;
  if (run.hp <= 0) {
    run.hp = 0; b.over = true; b.won = false;
    run.screen = "defeat";
    return;
  }
  beginTurn(run);
}

function checkBattleEnd(run) {
  const b = run.battle;
  if (livingFoes(run).length > 0) return;
  b.over = true;
  b.won = true;
  run.stats.battlesWon += 1;
  if (b.nodeType === "elite") run.stats.elitesSlain += 1;
  if (run.relics.includes("oil_can")) run.hp = Math.min(run.maxHp, run.hp + 4);
  const baseGold = b.nodeType === "boss" ? 0 : b.nodeType === "elite" ? randInt(run.rng, 55, 80) : randInt(run.rng, 22, 38);
  const gold = Math.round(baseGold * (run.relics.includes("smuggler_purse") ? 1.25 : 1));
  run.gold += gold;
  run.stats.goldEarned += gold;
  const relic = b.nodeType === "elite" ? gainRelic(run) : null;
  run.reward = {
    gold, relic,
    choices: b.nodeType === "boss" ? [] : rewardChoices(run, b.nodeType === "elite"),
    boss: b.nodeType === "boss",
  };
  run.screen = b.nodeType === "boss" ? "victory" : "reward";
}

// ---- rooms that are not battles ----
export function openShop(run) {
  const cards = rewardChoices(run, true).map((c) => ({
    ...c, price: CARDS[c.id].rarity === "rare" ? 150 : CARDS[c.id].rarity === "uncommon" ? 95 : 60,
  }));
  const missing = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  run.shop = {
    cards,
    relic: missing.length ? { id: pick(run.rng, missing), price: 160 } : null,
    removePrice: 75, removed: false,
  };
  run.screen = "shop";
}
export function openEvent(run) {
  run.event = pick(run.rng, EVENTS);
  run.screen = "event";
}
export function applyEventChoice(run, choice) {
  const fx = choice.fx;
  const notes = [];
  if (fx.gold) { run.gold += fx.gold; notes.push(`${fx.gold > 0 ? "+" : ""}${fx.gold} gold`); }
  if (fx.hp) { run.hp = Math.max(1, run.hp + fx.hp); notes.push(`${fx.hp} HP`); }
  if (fx.heal) { run.hp = Math.min(run.maxHp, run.hp + fx.heal); notes.push(`healed ${fx.heal}`); }
  if (fx.maxHp) { run.maxHp += fx.maxHp; run.hp += fx.maxHp; notes.push(`+${fx.maxHp} Max HP`); }
  if (fx.card) { run.deck.push({ id: fx.card, up: false }); notes.push(`gained ${CARDS[fx.card].name}`); }
  if (fx.relic) { const id = gainRelic(run); notes.push(id ? `gained ${RELICS[id].name}` : "gained 60 gold"); }
  if (fx.removeCard && run.deck.length > 5) {
    const i = Math.floor(run.rng() * run.deck.length);
    notes.push(`removed ${CARDS[run.deck[i].id].name}`);
    run.deck.splice(i, 1);
  }
  if (fx.upgrade) {
    const plain = run.deck.filter((c) => !c.up);
    if (plain.length) { const c = pick(run.rng, plain); c.up = true; notes.push(`upgraded ${CARDS[c.id].name}`); }
  }
  run.log = notes.length ? `The tale ends: ${notes.join(", ")}.` : "The tale ends quietly.";
  run.screen = "chart";
}
export function restHeal(run) {
  const healed = Math.floor(run.maxHp * 0.3);
  run.hp = Math.min(run.maxHp, run.hp + healed);
  run.log = `You trim the wick and rest. Healed ${healed} HP.`;
  run.screen = "chart";
}
export function restUpgrade(run, deckIndex) {
  const card = run.deck[deckIndex];
  if (card && !card.up) {
    card.up = true;
    run.log = `${CARDS[card.id].name} is honed by lamplight.`;
  }
  run.screen = "chart";
}
export function openTreasure(run) {
  const gold = randInt(run.rng, 45, 75);
  const relic = gainRelic(run);
  run.gold += gold;
  run.stats.goldEarned += gold;
  run.reward = { gold, relic, choices: rewardChoices(run), boss: false, treasure: true };
  run.screen = "reward";
}

// Walk into a room: marks it done and opens whatever waits inside.
export function enterNode(run, node) {
  run.at = node.id;
  node.done = true;
  run.floor += 1;
  if (node.type === "battle" || node.type === "elite" || node.type === "boss") startBattle(run, node);
  else if (node.type === "shop") openShop(run);
  else if (node.type === "event") openEvent(run);
  else if (node.type === "treasure") openTreasure(run);
  else run.screen = "rest";
}
