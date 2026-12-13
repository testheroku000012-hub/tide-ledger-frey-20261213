// main.js — boots Tide Ledger, routes clicks and keys into the engine,
// and sings small synthesized sounds (no audio files, no network).
import {
  newRun, enterNode, nodeById, playCard, endTurn, cardDef,
  applyEventChoice, restHeal, restUpgrade, gainRelic, startBattle,
} from "./engine.js";
import { render, deckOverlay, chartOverlay } from "./render.js";
import { CARDS, RELICS } from "./cards.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || Math.floor(Math.random() * 900000) + 100000;
let run = newRun(seed);
const ui = { selectedCard: null, keeperShake: false, sound: true };

let audio = null;
function tone(freq, dur = 0.12, type = "sine", gain = 0.05, slide = 0) {
  if (!ui.sound) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audio.currentTime);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), audio.currentTime + dur);
    amp.gain.setValueAtTime(gain, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    osc.connect(amp).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + dur);
  } catch { /* sound is a garnish, never a gate */ }
}
const sfx = {
  card: () => tone(520, 0.09, "triangle", 0.04, 160),
  hit: () => tone(150, 0.16, "sawtooth", 0.05, -70),
  block: () => tone(300, 0.12, "square", 0.03, 60),
  coin: () => { tone(880, 0.09, "sine", 0.04); setTimeout(() => tone(1320, 0.14, "sine", 0.04), 70); },
  tide: () => tone(220, 0.35, "sine", 0.035, 110),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, "triangle", 0.05), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, "triangle", 0.05), i * 170)),
};

let toastTimer = null;
function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

function draw() {
  render(run, ui);
  if (run.battle) run.battle.floats = [];
  ui.keeperShake = false;
}

function showOverlay(html) {
  const overlay = document.getElementById("overlay");
  overlay.innerHTML = html;
  overlay.hidden = false;
}
function hideOverlay() {
  document.getElementById("overlay").hidden = true;
}

function tryPlay(index, targetIndex = 0) {
  const battle = run.battle;
  const instance = battle.hand[index];
  if (!instance) return;
  const card = cardDef(instance);
  if (card.cost > battle.energy) {
    toast(`Not enough Energy for ${card.name} (costs ${card.cost}).`);
    return;
  }
  const needsTarget = Boolean(card.fx.dmg || card.fx.weak || card.fx.vulnerable) && !card.fx.allFoes;
  if (needsTarget && ui.selectedCard !== index) {
    ui.selectedCard = index;
    sfx.card();
    draw();
    return;
  }
  const hpBefore = run.hp;
  const log = playCard(run, index, targetIndex);
  ui.selectedCard = null;
  if (log) {
    if (card.fx.dmg) sfx.hit(); else if (card.fx.block) sfx.block(); else sfx.card();
  }
  if (run.screen === "reward") sfx.coin();
  if (run.screen === "victory") sfx.win();
  if (run.hp < hpBefore) ui.keeperShake = true;
  draw();
}

function doEndTurn() {
  if (run.screen !== "battle") return;
  ui.selectedCard = null;
  const hpBefore = run.hp;
  endTurn(run);
  if (run.hp < hpBefore) { ui.keeperShake = true; sfx.hit(); }
  if (run.screen === "defeat") sfx.lose();
  else sfx.tide();
  draw();
}

const actions = {
  "start-run": () => { run.screen = "chart"; sfx.tide(); draw(); },
  "new-run": () => { run = newRun(Math.floor(Math.random() * 900000) + 100000); ui.selectedCard = null; draw(); },
  "enter-node": (el) => {
    hideOverlay();
    enterNode(run, nodeById(run, el.dataset.node));
    sfx.tide();
    draw();
  },
  "play-card": (el) => tryPlay(Number(el.dataset.index)),
  "target-foe": (el) => {
    if (ui.selectedCard !== null) tryPlay(ui.selectedCard, Number(el.dataset.foe));
  },
  "end-turn": () => doEndTurn(),
  "take-reward": (el) => {
    const card = run.reward.choices[Number(el.dataset.index)];
    run.deck.push(card);
    toast(`${CARDS[card.id].name} joins your deck (${run.deck.length} cards).`);
    sfx.coin();
    run.screen = "chart";
    draw();
  },
  "skip-reward": () => { run.screen = "chart"; draw(); },
  "buy-card": (el) => {
    const item = run.shop.cards[Number(el.dataset.index)];
    if (!item || run.gold < item.price) { toast("The chandler shakes her head: not enough gold."); return; }
    run.gold -= item.price;
    run.deck.push({ id: item.id, up: false });
    run.shop.cards.splice(Number(el.dataset.index), 1);
    toast(`Bought ${CARDS[item.id].name}.`);
    sfx.coin();
    draw();
  },
  "buy-relic": () => {
    const item = run.shop.relic;
    if (!item || run.gold < item.price) { toast("Not enough gold for that relic."); return; }
    run.gold -= item.price;
    run.relics.push(item.id);
    if (item.id === "barnacle_heart") { run.maxHp += 12; run.hp += 12; }
    toast(`Relic claimed: ${RELICS[item.id].name}.`);
    run.shop.relic = null;
    sfx.coin();
    draw();
  },
  "buy-remove": () => {
    if (run.shop.removed || run.gold < run.shop.removePrice || run.deck.length <= 5) return;
    run.gold -= run.shop.removePrice;
    run.shop.removed = true;
    const starters = run.deck.findIndex((c) => CARDS[c.id].rarity === "starter");
    const removed = run.deck.splice(starters >= 0 ? starters : 0, 1)[0];
    toast(`Burned ${CARDS[removed.id].name} in the chandler's stove.`);
    draw();
  },
  "leave-room": () => { run.screen = "chart"; draw(); },
  "rest-heal": () => { restHeal(run); sfx.tide(); draw(); },
  "rest-upgrade": (el) => { restUpgrade(run, Number(el.dataset.index)); sfx.coin(); draw(); },
  "event-choice": (el) => {
    applyEventChoice(run, run.event.choices[Number(el.dataset.index)]);
    sfx.coin();
    draw();
  },
  "close-overlay": () => hideOverlay(),
};

document.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (el && actions[el.dataset.action]) actions[el.dataset.action](el, event);
});
document.getElementById("overlay").addEventListener("click", (event) => {
  if (event.target.id === "overlay") hideOverlay();
});
document.getElementById("btn-deck").addEventListener("click", () => showOverlay(deckOverlay(run)));
document.getElementById("btn-map").addEventListener("click", () => showOverlay(chartOverlay(run)));
document.getElementById("btn-new").addEventListener("click", () => actions["new-run"]());
document.getElementById("btn-sound").addEventListener("click", (event) => {
  ui.sound = !ui.sound;
  event.target.textContent = ui.sound ? "Sound on" : "Sound off";
  if (ui.sound) sfx.card();
});

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "escape") { hideOverlay(); ui.selectedCard = null; draw(); return; }
  if (key === "d") { showOverlay(deckOverlay(run)); return; }
  if (key === "m") { showOverlay(chartOverlay(run)); return; }
  if (run.screen === "title" && (key === "enter" || key === " ")) { actions["start-run"](); return; }
  if (run.screen !== "battle") return;
  if (key === "e" || key === "enter") { doEndTurn(); return; }
  const index = Number(key) - 1;
  if (index >= 0 && index < run.battle.hand.length) tryPlay(index);
});

// Screenshot states: honest mid-run moments, reached by playing the engine
// forward with a fixed seed (?shot=battle|chart|reward|boss&seed=7).
function stageShot(kind) {
  run.relics.push("tide_table", "gull_feather");
  run.deck.push(
    { id: "whirlpool", up: false }, { id: "borrowed_light", up: false },
    { id: "harpoon", up: true }, { id: "moonlit_watch", up: false },
    { id: "debt_collector", up: false }, { id: "glass_eel", up: false },
  );
  run.hp = 54; run.gold = 137; run.floor = 4;
  const firstRow = run.chart.filter((n) => n.row === 0);
  firstRow.forEach((n, i) => { n.done = i === 1; });
  run.at = firstRow[1].id;
  run.chart.filter((n) => n.row === 1).forEach((n, i) => { n.done = i === 1; });
  run.chart.filter((n) => n.row === 2).forEach((n, i) => { n.done = i === 2; });
  run.chart.filter((n) => n.row === 3).forEach((n, i) => { n.done = i === 0; });
  run.at = run.chart.find((n) => n.row === 3 && n.done).id;

  if (kind === "chart") { run.screen = "chart"; run.log = "Four rooms behind you, the Keeper ahead."; return; }
  if (kind === "reward") {
    run.reward = {
      gold: 34, relic: "storm_glass", boss: false,
      choices: [{ id: "tidal_wave", up: false }, { id: "keeper_oath", up: false }, { id: "anchor_drop", up: false }],
    };
    run.screen = "reward";
    return;
  }
  const node = kind === "boss"
    ? run.chart.find((n) => n.type === "boss")
    : { id: run.at, row: 4, type: "elite" };
  if (kind === "boss") { run.floor = 7; run.hp = 47; }
  startBattle(run, node);
  const b = run.battle;
  b.turn = 3; b.tide = "flood"; b.energy = 2; b.block = 9; b.debt = 1;
  b.hand = [
    { id: "surge_strike", up: true }, { id: "breakwater", up: false },
    { id: "ledger_debt", up: false }, { id: "chart_course", up: false },
    { id: "whirlpool", up: false },
  ];
  b.discardPile = [{ id: "lantern_jab", up: false }, { id: "reef_guard", up: false }, { id: "salt_knife", up: false }];
  b.foes.forEach((foe, i) => {
    foe.hp = Math.max(6, foe.maxHp - 13 - i * 5);
    if (i === 0) foe.vulnerable = 2;
  });
  if (kind === "battle" && b.foes[0]) {
    b.foes[0].intent = { kind: "attack", dmg: 11, word: "Siren note" };
  }
  b.log = kind === "boss"
    ? "The Ledger Keeper opens the book to your page."
    : "Flood turn — Surge Strike and Whirlpool swell. You owe 1 Energy.";
}

const shot = params.get("shot");
if (shot) stageShot(shot);
draw();
