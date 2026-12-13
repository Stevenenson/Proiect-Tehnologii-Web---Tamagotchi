// Pure game rules. No database access here, so it is easy to test.

/** One game hour lasts 30 real seconds at 1x speed. */
export const TICK_MS = 30_000;
/** Age goes up by 1 every this many game hours (a "pet day"). */
export const TICKS_PER_DAY = 6;
/** Stats at or below this value trigger a notification. */
export const THRESHOLD = 3;
export const SPEEDS = [1, 2, 5, 10];
export const MAX_STAT = 10;
/** Safety cap so a pet left alone for months doesn't loop forever. */
const MAX_TICKS_PER_UPDATE = 1000;

export const clamp = (v) => Math.max(0, Math.min(MAX_STAT, v));

/** The game clock starts at 8 in the morning; night is 21:00–05:59. */
export const START_HOUR = 8;
export const hourOf = (tickCount) => (START_HOUR + tickCount) % 24;
export const isNight = (hour) => hour >= 21 || hour < 6;
/** How many game hours of history the chart keeps. */
export const HISTORY_TICKS = 48;
/** Hours in a row of neglect before a pet gets sick. */
export const SICK_AFTER = 4;

/** Life stages: a pet grows from baby to young to adult as it ages. */
export const STAGES = [
  { id: 'baby', label: 'Baby', from: 0 },
  { id: 'young', label: 'Young', from: 3 },
  { id: 'adult', label: 'Adult', from: 8 },
];
export function stageOf(age) {
  let stage = STAGES[0];
  for (const s of STAGES) if (age >= s.from) stage = s;
  return stage;
}

export function newPetStats() {
  return { age: 0, food: 7, water: 7, energy: 10, hygiene: 10, sick: 0, neglect: 0 };
}

/**
 * Apply one game hour to the pet (mutates it).
 * Returns true if the pet aged.
 */
export function tick(pet, { autoBowl = false, cozyBed = false } = {}) {
  pet.tick_count += 1;
  const n = pet.tick_count;
  const result = { aged: false, wokeUp: false, gotSick: false };
  const night = isNight(hourOf(n));
  pet.hygiene ??= 10;
  pet.neglect ??= 0;

  // Water drops every hour; with the Auto Water Bowl switched on the pet drinks by itself (+1 every hour).
  pet.water = clamp(pet.water + (autoBowl ? 1 : -1));
  // Food drops every 2nd hour.
  if (n % 2 === 0) pet.food = clamp(pet.food - 1);

  const starving = pet.food <= 2 || pet.water <= 2;
  if (pet.asleep) {
    // Sleeping in bed restores energy (faster in a Cozy Bed, and +1 more at night)... unless the pet is starving.
    pet.energy = clamp(pet.energy + (starving ? -1 : (cozyBed ? 2 : 1) + (night ? 1 : 0)));
    if (pet.energy === MAX_STAT) {
      pet.asleep = 0; // wakes up by itself when fully rested
      result.wokeUp = true;
    }
  } else {
    // Being awake is tiring.
    if (n % 2 === 1) pet.energy = clamp(pet.energy - 1);
    // Relationship: low food or water drains energy every hour.
    if (starving) pet.energy = clamp(pet.energy - 1);
    // Playing around gets you dirty: hygiene drops every 3rd hour while awake.
    if (n % 3 === 0) pet.hygiene = clamp(pet.hygiene - 1);
  }

  // Relationship: a sick pet loses extra energy every 2nd hour.
  if (pet.sick && n % 2 === 0) pet.energy = clamp(pet.energy - 1);
  // Relationship: neglect (very dirty, no food or no water) for SICK_AFTER hours in a row makes the pet sick.
  if (!pet.sick) {
    const neglected = pet.hygiene <= 2 || pet.food === 0 || pet.water === 0;
    pet.neglect = neglected ? pet.neglect + 1 : 0;
    if (pet.neglect >= SICK_AFTER) {
      pet.sick = 1;
      pet.neglect = 0;
      result.gotSick = true;
    }
  }

  // Relationship: the pet only grows older when it's well fed and hydrated.
  if (n % TICKS_PER_DAY === 0 && pet.food > THRESHOLD && pet.water > THRESHOLD && !pet.sick) {
    pet.age += 1;
    result.aged = true;
  }
  return result;
}

/**
 * Advance the pet from its last update to `now`, honoring its speed (mutates it).
 * Leftover time that isn't a full game hour is kept in tick_remainder_ms.
 */
export function applyTime(pet, now, opts = {}) {
  const realElapsed = Math.max(0, now - pet.last_update_ms);
  const gameElapsed = realElapsed * pet.speed + pet.tick_remainder_ms;
  let ticks = Math.floor(gameElapsed / TICK_MS);
  pet.tick_remainder_ms = gameElapsed % TICK_MS;
  pet.last_update_ms = now;

  if (ticks > MAX_TICKS_PER_UPDATE) ticks = MAX_TICKS_PER_UPDATE;
  let daysAged = 0;
  let wokeUp = false;
  let gotSick = false;
  const history = [];
  for (let i = 0; i < ticks; i++) {
    const r = tick(pet, opts);
    if (r.aged) daysAged += 1;
    if (r.wokeUp) wokeUp = true;
    if (r.gotSick) gotSick = true;
    if (ticks - i <= HISTORY_TICKS) {
      history.push({ tick: pet.tick_count, food: pet.food, water: pet.water, energy: pet.energy, hygiene: pet.hygiene });
    }
  }
  return { ticks, daysAged, wokeUp, gotSick, history };
}

export function computeStatus(pet) {
  if (pet.sick) return 'sick';
  if (pet.energy === 0) return 'exhausted';
  if (pet.water <= THRESHOLD) return 'thirsty';
  if (pet.food <= THRESHOLD) return 'hungry';
  if (pet.energy <= THRESHOLD) return 'tired';
  if (pet.hygiene <= THRESHOLD) return 'dirty';
  return 'happy';
}

/**
 * Compare stats against THRESHOLD. Returns stats that just became low,
 * and re-arms the alert once a stat is back above the threshold.
 */
export function checkAlerts(pet) {
  const flags = pet.notified || {};
  const alerts = [];
  for (const stat of ['food', 'water', 'energy', 'hygiene']) {
    if (pet[stat] <= THRESHOLD && !flags[stat]) {
      flags[stat] = true;
      alerts.push(stat);
    } else if (pet[stat] > THRESHOLD && flags[stat]) {
      flags[stat] = false;
    }
  }
  pet.notified = flags;
  return alerts;
}

/**
 * Care actions from the buttons (mutates pet).
 * Returns true if the action actually helped (used for coin rewards).
 */
export function applyAction(pet, action) {
  switch (action) {
    case 'feed': {
      const useful = pet.food < MAX_STAT;
      pet.food = clamp(pet.food + 3);
      return useful;
    }
    case 'water': {
      const useful = pet.water < MAX_STAT;
      pet.water = clamp(pet.water + 3);
      return useful;
    }
    case 'bath': {
      const useful = pet.hygiene < MAX_STAT;
      pet.hygiene = MAX_STAT;
      return useful;
    }
    case 'sleep': // tuck the pet into bed; energy comes back over time
      pet.asleep = 1;
      return false;
    case 'wake':
      pet.asleep = 0;
      return false;
    default:
      throw new Error(`Unknown action: ${action}`);
  }
}

/** Apply a consumable's effect (mutates pet). */
export function applyEffect(pet, effect) {
  for (const [stat, amount] of Object.entries(effect)) {
    if (stat === 'cure') {
      pet.sick = 0;
      pet.neglect = 0;
    } else {
      pet[stat] = clamp(pet[stat] + amount);
    }
  }
}
