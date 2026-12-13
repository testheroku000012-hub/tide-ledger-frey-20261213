// cards.js — every card, relic, foe and harbour tale in Tide Ledger.
// A card's `fx` is read by engine.js: dmg, hits, block, draw, energy, weak,
// vulnerable, strength, heal, debt (energy owed next turn), exhaust, allFoes.
export const CARDS = {
  lantern_jab: {
    name: "Lantern Jab", cost: 1, type: "attack", rarity: "starter", glyph: "✦",
    text: "Deal <b>6</b> damage.", fx: { dmg: 6 },
  },
  reef_guard: {
    name: "Reef Guard", cost: 1, type: "skill", rarity: "starter", glyph: "⛨",
    text: "Gain <b>6</b> Block.", fx: { block: 6 },
  },
  salt_knife: {
    name: "Salt Knife", cost: 0, type: "attack", rarity: "common", glyph: "†",
    text: "Deal <b>4</b> damage. Draw <b>1</b> card.", fx: { dmg: 4, draw: 1 },
  },
  breakwater: {
    name: "Breakwater", cost: 1, type: "skill", rarity: "common", tide: "ebb", glyph: "≋",
    text: "Gain <b>8</b> Block. <i>Ebb: +4 more.</i>", fx: { block: 8 },
  },
  surge_strike: {
    name: "Surge Strike", cost: 1, type: "attack", rarity: "common", tide: "flood", glyph: "↯",
    text: "Deal <b>8</b> damage. <i>Flood: +4 more.</i>", fx: { dmg: 8 },
  },
  gull_dive: {
    name: "Gull Dive", cost: 1, type: "attack", rarity: "common", glyph: "⌒",
    text: "Deal <b>5</b> damage twice.", fx: { dmg: 5, hits: 2 },
  },
  tarpaulin: {
    name: "Tarpaulin", cost: 0, type: "skill", rarity: "common", glyph: "▭",
    text: "Gain <b>4</b> Block.", fx: { block: 4 },
  },
  chart_course: {
    name: "Chart a Course", cost: 1, type: "skill", rarity: "common", tide: "ebb", glyph: "✧",
    text: "Draw <b>2</b> cards. <i>Ebb: draw 1 more.</i>", fx: { draw: 2 },
  },
  harpoon: {
    name: "Harpoon", cost: 2, type: "attack", rarity: "common", glyph: "⚓",
    text: "Deal <b>14</b> damage. Apply <b>1</b> Vulnerable.", fx: { dmg: 14, vulnerable: 1 },
  },
  foghorn: {
    name: "Foghorn Blast", cost: 1, type: "skill", rarity: "common", glyph: "◎",
    text: "Apply <b>2</b> Weak to ALL foes.", fx: { weak: 2, allFoes: true },
  },
  borrowed_light: {
    name: "Borrowed Light", cost: 0, type: "skill", rarity: "uncommon", glyph: "☾",
    text: "Gain <b>2</b> Energy. Owe <b>1</b> Energy next turn.", fx: { energy: 2, debt: 1 },
  },
  undertow: {
    name: "Undertow", cost: 1, type: "attack", rarity: "uncommon", tide: "ebb", glyph: "∿",
    text: "Deal <b>7</b> damage and gain <b>7</b> Block. <i>Ebb: +3 Block.</i>",
    fx: { dmg: 7, block: 7 },
  },
  oil_slick: {
    name: "Oil Slick", cost: 1, type: "skill", rarity: "uncommon", glyph: "●",
    text: "Apply <b>2</b> Vulnerable. Draw <b>1</b> card.", fx: { vulnerable: 2, draw: 1 },
  },
  brass_knuckles: {
    name: "Brass Knuckles", cost: 1, type: "attack", rarity: "uncommon", glyph: "✊",
    text: "Deal <b>9</b> damage. Gain <b>1</b> Strength.", fx: { dmg: 9, strength: 1 },
  },
  storm_lantern: {
    name: "Storm Lantern", cost: 2, type: "power", rarity: "uncommon", glyph: "♨",
    text: "At the start of each turn, gain <b>4</b> Block.", fx: { power: "storm_lantern" },
  },
  second_wind: {
    name: "Second Wind", cost: 1, type: "skill", rarity: "uncommon", glyph: "❋",
    text: "Heal <b>6</b> HP. Exhaust.", fx: { heal: 6, exhaust: true },
  },
  ledger_debt: {
    name: "Ledger Debt", cost: 0, type: "attack", rarity: "uncommon", glyph: "§",
    text: "Deal <b>12</b> damage. Owe <b>1</b> Energy next turn.", fx: { dmg: 12, debt: 1 },
  },
  whirlpool: {
    name: "Whirlpool", cost: 2, type: "attack", rarity: "uncommon", tide: "flood", glyph: "◉",
    text: "Deal <b>9</b> damage to ALL foes. <i>Flood: +4 more.</i>",
    fx: { dmg: 9, allFoes: true },
  },
  keeper_oath: {
    name: "Keeper's Oath", cost: 2, type: "power", rarity: "rare", glyph: "♜",
    text: "Gain <b>2</b> Strength. Your Block no longer fades.", fx: { strength: 2, power: "keeper_oath" },
  },
  tidal_wave: {
    name: "Tidal Wave", cost: 3, type: "attack", rarity: "rare", tide: "flood", glyph: "≈",
    text: "Deal <b>18</b> damage to ALL foes. <i>Flood: +8 more.</i>",
    fx: { dmg: 18, allFoes: true },
  },
  moonlit_watch: {
    name: "Moonlit Watch", cost: 2, type: "skill", rarity: "rare", tide: "ebb", glyph: "☽",
    text: "Gain <b>14</b> Block and draw <b>2</b>. <i>Ebb: +6 Block.</i>",
    fx: { block: 14, draw: 2 },
  },
  debt_collector: {
    name: "Debt Collector", cost: 2, type: "attack", rarity: "rare", glyph: "⚖",
    text: "Deal <b>10</b> damage, plus <b>6</b> for each Energy you owe.",
    fx: { dmg: 10, debtBonus: 6 },
  },
  glass_eel: {
    name: "Glass Eel", cost: 1, type: "attack", rarity: "rare", glyph: "⌇",
    text: "Deal <b>4</b> damage 3 times. Draw <b>1</b> card.", fx: { dmg: 4, hits: 3, draw: 1 },
  },
  anchor_drop: {
    name: "Anchor Drop", cost: 2, type: "attack", rarity: "rare", glyph: "⚓",
    text: "Deal <b>16</b> damage. Gain <b>10</b> Block.", fx: { dmg: 16, block: 10 },
  },
};

export const STARTER_DECK = [
  "lantern_jab", "lantern_jab", "lantern_jab", "lantern_jab",
  "reef_guard", "reef_guard", "reef_guard", "reef_guard",
  "surge_strike", "breakwater",
];

export const RELICS = {
  brass_compass: { name: "Brass Compass", glyph: "✜", text: "Start each battle with 8 Block." },
  gull_feather: { name: "Gull Feather", glyph: "❧", text: "Draw 1 extra card on turn 1." },
  oil_can: { name: "Oil Can", glyph: "♨", text: "Heal 4 HP after every battle." },
  tide_table: { name: "Tide Table", glyph: "☰", text: "Flood and Ebb bonuses are +2 stronger." },
  barnacle_heart: { name: "Barnacle Heart", glyph: "♥", text: "Gain 12 Max HP." },
  smuggler_purse: { name: "Smuggler's Purse", glyph: "¤", text: "Gain 25% more gold." },
  keeper_key: { name: "Keeper's Key", glyph: "⚷", text: "Owed Energy is forgiven once per battle." },
  storm_glass: { name: "Storm Glass", glyph: "◐", text: "Start each battle with 1 Strength." },
};

// Enemy moves: attack (with optional hits), guard (block), buff (strength),
// hex (adds Weak to the keeper). `intent` is what the player reads first.
export const FOES = {
  drowned_sailor: {
    name: "Drowned Sailor", kind: "it still rows toward the light", glyph: "☠",
    hp: [26, 32], moves: [
      { kind: "attack", dmg: 7, word: "Rows at you" },
      { kind: "attack", dmg: 5, hits: 2, word: "Oar flurry" },
      { kind: "guard", block: 8, word: "Hulls up" },
    ],
  },
  reef_crab: {
    name: "Reef Crab", kind: "armoured, patient, rude", glyph: "♋",
    hp: [30, 38], moves: [
      { kind: "attack", dmg: 9, word: "Claw snap" },
      { kind: "guard", block: 12, word: "Shell shut" },
      { kind: "attack", dmg: 6, word: "Sideways jab" },
    ],
  },
  fog_wraith: {
    name: "Fog Wraith", kind: "it whispers wrong bearings", glyph: "≋",
    hp: [24, 30], moves: [
      { kind: "hex", weak: 2, word: "Wrong bearings" },
      { kind: "attack", dmg: 8, word: "Cold grasp" },
      { kind: "buff", strength: 2, word: "Thickens" },
    ],
  },
  lantern_moth: {
    name: "Lantern Moth", kind: "drawn to your flame, armed", glyph: "✿",
    hp: [20, 26], moves: [
      { kind: "attack", dmg: 4, hits: 3, word: "Wing beats" },
      { kind: "attack", dmg: 10, word: "Dives at light" },
      { kind: "guard", block: 6, word: "Powder veil" },
    ],
  },
  bilge_brute: {
    name: "Bilge Brute", kind: "half barrel, half grudge", glyph: "♟",
    hp: [44, 54], moves: [
      { kind: "attack", dmg: 13, word: "Barrel swing" },
      { kind: "buff", strength: 3, word: "Swells" },
      { kind: "attack", dmg: 8, hits: 2, word: "Double thump" },
    ],
  },
  siren_of_shoals: {
    name: "Siren of the Shoals", kind: "her song is a debt coming due", glyph: "♬",
    hp: [58, 66], moves: [
      { kind: "attack", dmg: 11, word: "Siren note" },
      { kind: "hex", weak: 2, word: "Lullaby" },
      { kind: "attack", dmg: 7, hits: 2, word: "Harmony" },
      { kind: "guard", block: 14, word: "Foam shroud" },
    ],
  },
  the_ledger_keeper: {
    name: "The Ledger Keeper", kind: "every borrowed light, itemised", glyph: "♜",
    hp: [118, 118], boss: true, moves: [
      { kind: "attack", dmg: 14, word: "Audit strike" },
      { kind: "attack", dmg: 8, hits: 2, word: "Double entry" },
      { kind: "buff", strength: 2, word: "Interest accrues" },
      { kind: "guard", block: 18, word: "Closes the book" },
      { kind: "attack", dmg: 20, word: "Final reckoning" },
    ],
  },
};

export const ENCOUNTERS = {
  early: [["drowned_sailor"], ["reef_crab"], ["lantern_moth", "lantern_moth"], ["fog_wraith"]],
  mid: [["drowned_sailor", "fog_wraith"], ["reef_crab", "lantern_moth"], ["bilge_brute"], ["fog_wraith", "lantern_moth"]],
  late: [["bilge_brute", "fog_wraith"], ["reef_crab", "reef_crab"], ["drowned_sailor", "drowned_sailor", "lantern_moth"]],
  elite: [["siren_of_shoals"], ["bilge_brute", "reef_crab"]],
  boss: [["the_ledger_keeper"]],
};

export const EVENTS = [
  {
    id: "wreck", glyph: "⚓", title: "The Wreck of the Amaranth",
    body: "A brigantine lies split on the reef, her strongbox glinting at low water. The gulls watch you the way creditors watch a door.",
    choices: [
      { label: "<b>Prise the strongbox.</b> Gain 70 gold, lose 6 HP to splintered oak.", fx: { gold: 70, hp: -6 } },
      { label: "<b>Salvage her lantern oil.</b> Heal 14 HP.", fx: { heal: 14 } },
      { label: "<b>Leave her to the tide.</b> Nothing happens, politely.", fx: {} },
    ],
  },
  {
    id: "shrine", glyph: "☽", title: "Shrine of the Ninth Wave",
    body: "Nine shells in a ring, each holding a coin that was never minted. The ninth shell is empty, and somehow that is the offering box.",
    choices: [
      { label: "<b>Offer 40 gold.</b> Gain a random relic.", fx: { gold: -40, relic: true }, needGold: 40 },
      { label: "<b>Offer a memory.</b> Remove a card from your deck, heal 8 HP.", fx: { removeCard: true, heal: 8 } },
      { label: "<b>Bow and move on.</b>", fx: {} },
    ],
  },
  {
    id: "smuggler", glyph: "¤", title: "A Smuggler's Ledger",
    body: "\"Everyone owes the sea something, keeper.\" The smuggler turns a page with your name already on it. \"Care to settle early — or borrow deeper?\"",
    choices: [
      { label: "<b>Borrow deeper.</b> Gain 90 gold and the card Ledger Debt.", fx: { gold: 90, card: "ledger_debt" } },
      { label: "<b>Settle up.</b> Pay 50 gold, gain 10 Max HP.", fx: { gold: -50, maxHp: 10 }, needGold: 50 },
      { label: "<b>Close the book.</b>", fx: {} },
    ],
  },
  {
    id: "pool", glyph: "◉", title: "The Mirror Pool",
    body: "At slack tide the rock pool shows not your face but your deck, every card face-up, one of them glowing like a coal.",
    choices: [
      { label: "<b>Reach for the glowing card.</b> Upgrade a random card.", fx: { upgrade: true } },
      { label: "<b>Drink.</b> Heal 18 HP.", fx: { heal: 18 } },
      { label: "<b>Stir the water and go.</b>", fx: {} },
    ],
  },
];
