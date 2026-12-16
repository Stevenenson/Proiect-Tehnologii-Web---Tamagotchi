import crypto from 'node:crypto';
import { db, tx, bump, setMax } from './db.js';
import { HttpError } from './errors.js';
import { getItem, SPECIES, FREE_SCENE } from './catalog.js';
import { addCoins, spendCoins } from './coins.js';
import { notifyUser } from './push.js';
import { queueCareEmail } from './email.js';
import {
  TICK_MS, SPEEDS, HISTORY_TICKS, newPetStats, applyTime, computeStatus, checkAlerts, applyAction, applyEffect,
  hourOf, isNight, stageOf, STAGES,
} from './simulation.js';

const ACTION_REWARD = 2;
const RECOVERY_REWARD = 5;
const DAY_REWARD = 10;
export const CUDDLE_REWARD = 3;
export const CUDDLE_COOLDOWN_MS = 60_000;
const REWARD_COOLDOWN_MS = 3000;
const STAGE_REWARD = 25;
export const PLAY_REWARD = 2;
export const PLAY_COOLDOWN_MS = 45_000;
export const GAME_COOLDOWN_MS = 120_000;
export const GAME_SECONDS = 20;
const MAX_GAME_SCORE = 45; // about 2 treats per second is the most anyone can catch
const HEART_COINS_PER_DAY = 10;

const ALERT_TEXT = {
  food: (p) => `${p.name} is hungry 🍖 Food is ${p.food}/10`,
  water: (p) => `${p.name} is thirsty 💧 Water is ${p.water}/10`,
  energy: (p) => `${p.name} is worn out 😴 Energy is ${p.energy}/10`,
  hygiene: (p) => `${p.name} is getting muddy 🛁 Hygiene is ${p.hygiene}/10`,
};

function hydrate(row) {
  const items = db.prepare('SELECT item_id, equipped FROM pet_items WHERE pet_id = ?').all(row.id);
  return {
    ...row,
    notified: JSON.parse(row.notified_flags || '{}'),
    upgrades: items.filter((i) => getItem(i.item_id)?.type === 'upgrade').map((i) => i.item_id),
    accessories: items.filter((i) => getItem(i.item_id)?.type === 'accessory' && i.equipped).map((i) => i.item_id),
    scenes: [FREE_SCENE, ...items.filter((i) => getItem(i.item_id)?.type === 'scene').map((i) => i.item_id)],
    toys: items.filter((i) => getItem(i.item_id)?.type === 'toy').map((i) => i.item_id),
    activeToy: items.find((i) => getItem(i.item_id)?.type === 'toy' && i.equipped)?.item_id ?? null,
    // The Auto Water Bowl can be switched on/off (stored in pet_items.equipped).
    bowlOn: items.some((i) => i.item_id === 'auto_bowl' && i.equipped),
  };
}

function save(pet) {
  db.prepare(`
    UPDATE pets SET age = ?, food = ?, water = ?, energy = ?, speed = ?, tick_remainder_ms = ?,
      tick_count = ?, last_update_ms = ?, status = ?, notified_flags = ?, last_reward_ms = ?, asleep = ?,
      hygiene = ?, sick = ?, neglect = ?
    WHERE id = ?
  `).run(
    pet.age, pet.food, pet.water, pet.energy, pet.speed, pet.tick_remainder_ms,
    pet.tick_count, pet.last_update_ms, pet.status, JSON.stringify(pet.notified), pet.last_reward_ms, pet.asleep ? 1 : 0,
    pet.hygiene, pet.sick ? 1 : 0, pet.neglect,
    pet.id,
  );
}

/** Bring the pet up to date with the clock, reward aging, send alerts, persist. */
export function advance(pet, now = Date.now()) {
  const stageBefore = stageOf(pet.age);
  const { daysAged, wokeUp, gotSick, history } = applyTime(pet, now, {
    autoBowl: pet.bowlOn,
    cozyBed: pet.upgrades.includes('cozy_bed'),
  });
  if (daysAged > 0) addCoins(pet.owner_id, DAY_REWARD * daysAged, `${pet.name} grew older`);
  const stageNow = stageOf(pet.age);
  if (stageNow.id !== stageBefore.id) {
    addCoins(pet.owner_id, STAGE_REWARD, `${pet.name} grew into a ${stageNow.label.toLowerCase()} pet`);
    notifyUser(pet.owner_id, {
      title: `${pet.name} grew up! 🎉`,
      body: `${pet.name} is now ${stageNow.id === 'adult' ? 'an adult' : 'a young'} ${pet.species}. +${STAGE_REWARD} Paw Coins`,
      tag: `${pet.id}-stage`,
      url: `/pet/${pet.id}`,
    }).catch(() => {});
  }
  if (gotSick) {
    notifyUser(pet.owner_id, {
      title: `${pet.name} feels sick 🤒`,
      body: `${pet.name} was left hungry, thirsty or dirty for too long. Vet Medicine from the shop will help.`,
      tag: `${pet.id}-sick`,
      url: `/pet/${pet.id}`,
    }).catch(() => {});
  }
  if (history.length) {
    const ins = db.prepare('INSERT OR REPLACE INTO pet_history (pet_id, tick, food, water, energy, hygiene) VALUES (?, ?, ?, ?, ?, ?)');
    for (const h of history) ins.run(pet.id, h.tick, h.food, h.water, h.energy, h.hygiene);
    db.prepare('DELETE FROM pet_history WHERE pet_id = ? AND tick <= ?').run(pet.id, pet.tick_count - HISTORY_TICKS);
  }
  if (wokeUp) {
    notifyUser(pet.owner_id, {
      title: `${pet.name} is awake! ☀️`,
      body: `${pet.name} slept well and is full of energy (10/10).`,
      tag: `${pet.id}-wake`,
      url: `/pet/${pet.id}`,
    }).catch(() => {});
  }
  // No "worn out" push while the pet is already sleeping it off.
  const alerts = checkAlerts(pet).filter((stat) => !(stat === 'energy' && pet.asleep));
  pet.status = computeStatus(pet);
  save(pet);
  if (alerts.length || gotSick) queueCareEmail(pet.owner_id);
  for (const stat of alerts) {
    notifyUser(pet.owner_id, {
      title: `${pet.name} needs you! 🐾`,
      body: ALERT_TEXT[stat](pet),
      tag: `${pet.id}-${stat}`,
      url: `/pet/${pet.id}`,
    }).catch(() => {});
  }
  return pet;
}

function stageInfo(age) {
  const stage = stageOf(age);
  const next = STAGES[STAGES.indexOf(stage) + 1];
  return { id: stage.id, label: stage.label, next: next ? { label: next.label, inDays: next.from - age } : null };
}

export function toPublic(pet) {
  return {
    id: pet.id,
    name: pet.name,
    species: pet.species,
    age: pet.age,
    food: pet.food,
    water: pet.water,
    energy: pet.energy,
    speed: pet.speed,
    status: pet.status,
    asleep: !!pet.asleep,
    hygiene: pet.hygiene,
    sick: !!pet.sick,
    hour: hourOf(pet.tick_count),
    night: isNight(hourOf(pet.tick_count)),
    stage: stageInfo(pet.age),
    toys: pet.toys,
    activeToy: pet.activeToy,
    playReadyInMs: Math.max(0, pet.last_play_ms + PLAY_COOLDOWN_MS - Date.now()),
    gameReadyInMs: Math.max(0, pet.last_game_ms + GAME_COOLDOWN_MS - Date.now()),
    hearts: pet.hearts,
    shareToken: pet.share_token,
    upgrades: pet.upgrades,
    bowlOn: pet.bowlOn,
    scene: pet.scenes.includes(pet.scene) ? pet.scene : FREE_SCENE,
    scenes: pet.scenes,
    cuddleReadyInMs: Math.max(0, pet.last_cuddle_ms + CUDDLE_COOLDOWN_MS - Date.now()),
    accessories: pet.accessories,
    nextTickInMs: Math.ceil((TICK_MS - pet.tick_remainder_ms) / pet.speed),
    createdAt: pet.created_at,
  };
}

export function getOwnedPet(petId, userId) {
  const row = db.prepare('SELECT * FROM pets WHERE id = ?').get(petId);
  if (!row || row.owner_id !== userId) throw new HttpError(404, 'Pet not found');
  return advance(hydrate(row));
}

export function listPets(userId) {
  return db.prepare('SELECT * FROM pets WHERE owner_id = ? ORDER BY created_at').all(userId)
    .map((row) => advance(hydrate(row)));
}

export function advanceAll() {
  for (const row of db.prepare('SELECT * FROM pets').all()) advance(hydrate(row));
}

export function createPet(userId, { name, species }) {
  const cleanName = typeof name === 'string' ? name.trim() : '';
  if (cleanName.length < 1 || cleanName.length > 20) throw new HttpError(400, 'Give your pet a name of 1 to 20 characters');
  if (!SPECIES.includes(species)) throw new HttpError(400, 'Pick one of the animals to adopt');
  const count = db.prepare('SELECT COUNT(*) AS n FROM pets WHERE owner_id = ?').get(userId).n;
  if (count >= 12) throw new HttpError(400, 'Your home is full: 12 pets is the most it can hold. Rehome a pet to adopt another.');

  const id = crypto.randomUUID();
  const now = Date.now();
  const s = newPetStats();
  db.prepare(`
    INSERT INTO pets (id, owner_id, name, species, age, food, water, energy, last_update_ms, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, userId, cleanName, species, s.age, s.food, s.water, s.energy, now, now);
  return getOwnedPet(id, userId);
}

export function deletePet(petId, userId) {
  getOwnedPet(petId, userId);
  db.prepare('DELETE FROM pets WHERE id = ?').run(petId);
}

export function setSpeed(petId, userId, speed) {
  if (!SPEEDS.includes(speed)) throw new HttpError(400, `Speed must be one of ${SPEEDS.join(', ')}`);
  const pet = getOwnedPet(petId, userId); // applies elapsed time at the old speed first
  pet.speed = speed;
  save(pet);
  return pet;
}

/** Shared bookkeeping after anything that improves a pet's stats. */
function afterCare(pet, prevStatus, useful) {
  let earned = 0;
  const now = Date.now();
  if (useful && now - pet.last_reward_ms >= REWARD_COOLDOWN_MS) {
    earned += ACTION_REWARD;
    pet.last_reward_ms = now;
  }
  checkAlerts(pet);
  pet.status = computeStatus(pet);
  if (prevStatus !== 'happy' && pet.status === 'happy') earned += RECOVERY_REWARD;
  addCoins(pet.owner_id, earned, `Took care of ${pet.name}`);
  save(pet);
  return earned;
}

export function care(petId, userId, action) {
  return tx(() => {
    const pet = getOwnedPet(petId, userId);
    const prevStatus = pet.status;
    if (action === 'sleep' && pet.energy >= 10) throw new HttpError(400, `${pet.name} isn’t sleepy yet (energy 10/10)`);
    if (action === 'bath' && pet.asleep) throw new HttpError(409, `${pet.name} is sleeping. Bath time can wait!`);
    const useful = applyAction(pet, action);
    if (action === 'bath') bump(userId, 'baths');
    const earned = afterCare(pet, prevStatus, useful);
    return { pet, earned };
  });
}

export function useItem(petId, userId, itemId) {
  return tx(() => {
    const item = getItem(itemId);
    if (!item || item.type !== 'consumable') throw new HttpError(400, 'That item can’t be used');
    const inv = db.prepare('SELECT qty FROM inventory WHERE user_id = ? AND item_id = ?').get(userId, itemId);
    if (!inv || inv.qty < 1) throw new HttpError(400, `You’re out of ${item.name}. Get more in the shop.`);
    const pet = getOwnedPet(petId, userId);
    const prevStatus = pet.status;
    if (item.effect.cure && !pet.sick) throw new HttpError(400, `${pet.name} is healthy, no medicine needed`);
    applyEffect(pet, item.effect);
    if (item.effect.cure) bump(userId, 'cures');
    db.prepare('UPDATE inventory SET qty = qty - 1 WHERE user_id = ? AND item_id = ?').run(userId, itemId);
    // Items are bought with coins, so only the recovery bonus applies here.
    const earned = afterCare(pet, prevStatus, false);
    return { pet, earned };
  });
}

/** A full cuddle (5 pats in the app) earns coins once per minute per pet. */
export function cuddle(petId, userId) {
  return tx(() => {
    const pet = getOwnedPet(petId, userId);
    if (pet.asleep) throw new HttpError(409, `${pet.name} is sleeping. Let them rest!`);
    const now = Date.now();
    const waitMs = pet.last_cuddle_ms + CUDDLE_COOLDOWN_MS - now;
    if (waitMs > 0) return { pet, earned: 0, waitMs };
    db.prepare('UPDATE pets SET last_cuddle_ms = ? WHERE id = ?').run(now, pet.id);
    pet.last_cuddle_ms = now;
    addCoins(userId, CUDDLE_REWARD, `Cuddled ${pet.name}`);
    bump(userId, 'cuddles');
    return { pet, earned: CUDDLE_REWARD, waitMs: CUDDLE_COOLDOWN_MS };
  });
}

export function setScene(petId, userId, sceneId) {
  const pet = getOwnedPet(petId, userId);
  if (!pet.scenes.includes(sceneId)) throw new HttpError(400, `${pet.name} doesn’t have that place yet`);
  db.prepare('UPDATE pets SET scene = ? WHERE id = ?').run(sceneId, pet.id);
  return getOwnedPet(petId, userId);
}

export function setBowl(petId, userId, on) {
  return tx(() => {
    const pet = getOwnedPet(petId, userId); // counts the time so far with the old setting
    if (!pet.upgrades.includes('auto_bowl')) throw new HttpError(400, `${pet.name} doesn’t have an Auto Water Bowl yet`);
    db.prepare("UPDATE pet_items SET equipped = ? WHERE pet_id = ? AND item_id = 'auto_bowl'").run(on ? 1 : 0, pet.id);
    return getOwnedPet(petId, userId);
  });
}

export function equip(petId, userId, itemId, equipped) {
  return tx(() => {
    const item = getItem(itemId);
    if (!item || item.type !== 'accessory') throw new HttpError(400, 'That item can’t be worn');
    const owned = db.prepare('SELECT qty FROM inventory WHERE user_id = ? AND item_id = ?').get(userId, itemId);
    if (!owned || owned.qty < 1) throw new HttpError(400, `Buy the ${item.name} in the shop first`);
    const pet = getOwnedPet(petId, userId);
    // Only one accessory per slot.
    for (const worn of pet.accessories) {
      if (getItem(worn).slot === item.slot) {
        db.prepare('DELETE FROM pet_items WHERE pet_id = ? AND item_id = ?').run(pet.id, worn);
      }
    }
    if (equipped) db.prepare('INSERT INTO pet_items (pet_id, item_id, equipped) VALUES (?, ?, 1)').run(pet.id, itemId);
    return getOwnedPet(petId, userId);
  });
}

export function buy(userId, itemId, petId) {
  return tx(() => {
    const item = getItem(itemId);
    if (!item) throw new HttpError(404, 'Item not found');

    if (item.type === 'scene') {
      if (!petId) throw new HttpError(400, 'Choose which pet this place is for');
      const pet = getOwnedPet(petId, userId);
      if (pet.scenes.includes(itemId)) throw new HttpError(400, `${pet.name} already has ${item.name}`);
      spendCoins(userId, item.price, `Bought ${item.name} for ${pet.name}`);
      db.prepare('INSERT INTO pet_items (pet_id, item_id, equipped) VALUES (?, ?, 1)').run(pet.id, itemId);
      db.prepare('UPDATE pets SET scene = ? WHERE id = ?').run(itemId, pet.id); // move in right away
      return;
    }

    if (item.type === 'toy') {
      if (!petId) throw new HttpError(400, 'Choose which pet this toy is for');
      const pet = getOwnedPet(petId, userId);
      if (pet.toys.includes(itemId)) throw new HttpError(400, `${pet.name} already has a ${item.name}`);
      spendCoins(userId, item.price, `Bought ${item.name} for ${pet.name}`);
      db.prepare('INSERT INTO pet_items (pet_id, item_id, equipped) VALUES (?, ?, 0)').run(pet.id, itemId);
      showToy(pet.id, itemId); // the new toy goes right next to the pet
      return;
    }

    if (item.type === 'upgrade') {
      if (!petId) throw new HttpError(400, 'Choose which pet this upgrade is for');
      const pet = getOwnedPet(petId, userId);
      if (pet.upgrades.includes(itemId)) throw new HttpError(400, `${pet.name} already has a ${item.name}`);
      spendCoins(userId, item.price, `Bought ${item.name} for ${pet.name}`);
      db.prepare('INSERT INTO pet_items (pet_id, item_id, equipped) VALUES (?, ?, 1)').run(pet.id, itemId);
      return;
    }

    if (item.type === 'accessory') {
      const owned = db.prepare('SELECT qty FROM inventory WHERE user_id = ? AND item_id = ?').get(userId, itemId);
      if (owned && owned.qty > 0) throw new HttpError(400, `You already own the ${item.name}`);
    }
    spendCoins(userId, item.price, `Bought ${item.name}`);
    db.prepare(`
      INSERT INTO inventory (user_id, item_id, qty) VALUES (?, ?, 1)
      ON CONFLICT(user_id, item_id) DO UPDATE SET qty = qty + 1
    `).run(userId, itemId);
  });
}

export function getInventory(userId) {
  return db.prepare('SELECT item_id AS itemId, qty FROM inventory WHERE user_id = ? AND qty > 0').all(userId)
    .map((r) => ({ itemId: r.itemId, qty: r.qty }));
}

// ---------- Toys ----------
function showToy(petId, toyId) {
  const toyIds = db.prepare('SELECT item_id FROM pet_items WHERE pet_id = ?').all(petId)
    .map((r) => r.item_id).filter((id) => getItem(id)?.type === 'toy');
  for (const id of toyIds) {
    db.prepare('UPDATE pet_items SET equipped = ? WHERE pet_id = ? AND item_id = ?').run(id === toyId ? 1 : 0, petId, id);
  }
}

/** Play with one of the pet's toys: a little energy for a few coins (once every 45 s per pet). */
export function playToy(petId, userId, toyId) {
  return tx(() => {
    const pet = getOwnedPet(petId, userId);
    const item = getItem(toyId);
    if (!pet.toys.includes(toyId)) throw new HttpError(400, `${pet.name} doesn’t have that toy`);
    if (pet.asleep) throw new HttpError(409, `${pet.name} is sleeping. Play later!`);
    if (pet.sick) throw new HttpError(409, `${pet.name} feels too sick to play`);
    if (pet.energy < 1) throw new HttpError(409, `${pet.name} is too tired to play`);
    showToy(pet.id, toyId);
    const now = Date.now();
    const waitMs = pet.last_play_ms + PLAY_COOLDOWN_MS - now;
    if (waitMs > 0) return { pet: getOwnedPet(petId, userId), earned: 0, waitMs };
    pet.energy -= 1;
    pet.status = computeStatus(pet);
    save(pet);
    db.prepare('UPDATE pets SET last_play_ms = ? WHERE id = ?').run(now, pet.id);
    addCoins(userId, PLAY_REWARD, `Played ${item.name} with ${pet.name}`);
    bump(userId, 'plays');
    return { pet: getOwnedPet(petId, userId), earned: PLAY_REWARD, waitMs: PLAY_COOLDOWN_MS };
  });
}

// ---------- Treat Catch mini-game ----------
const games = new Map(); // gameId -> { userId, petId, startedAt }

export function startGame(petId, userId) {
  const pet = getOwnedPet(petId, userId);
  if (pet.asleep) throw new HttpError(409, `${pet.name} is sleeping. Play later!`);
  if (pet.sick) throw new HttpError(409, `${pet.name} feels too sick to play`);
  if (pet.energy < 2) throw new HttpError(409, `${pet.name} needs at least 2 energy to play`);
  const waitMs = pet.last_game_ms + GAME_COOLDOWN_MS - Date.now();
  if (waitMs > 0) throw new HttpError(429, `${pet.name} needs a break. Play again in ${Math.ceil(waitMs / 1000)}s`);
  const gameId = crypto.randomUUID();
  games.set(gameId, { userId, petId, startedAt: Date.now() });
  setTimeout(() => games.delete(gameId), 5 * 60_000).unref();
  return { gameId, seconds: GAME_SECONDS };
}

/** Coins: 1 per 2 treats (max 12). Every 5 treats also gives +1 food (max +3). Costs 2 energy and 1 hygiene. */
export function finishGame(petId, userId, gameId, rawScore) {
  return tx(() => {
    const game = games.get(gameId);
    if (!game || game.userId !== userId || game.petId !== petId) throw new HttpError(400, 'That round already ended. Start a new game to play again.');
    const elapsed = Date.now() - game.startedAt;
    if (elapsed < (GAME_SECONDS - 2) * 1000) throw new HttpError(400, 'That round isn’t over yet. Keep catching!');
    games.delete(gameId);
    const score = Math.max(0, Math.min(MAX_GAME_SCORE, Math.floor(Number(rawScore) || 0)));
    const pet = getOwnedPet(petId, userId);
    const prevStatus = pet.status;
    pet.energy = Math.max(0, pet.energy - 2);
    pet.hygiene = Math.max(0, pet.hygiene - 1);
    pet.food = Math.min(10, pet.food + Math.min(3, Math.floor(score / 5)));
    checkAlerts(pet);
    pet.status = computeStatus(pet);
    save(pet);
    db.prepare('UPDATE pets SET last_game_ms = ? WHERE id = ?').run(Date.now(), pet.id);
    const earned = Math.min(12, Math.floor(score / 2)) + (prevStatus !== 'happy' && pet.status === 'happy' ? RECOVERY_REWARD : 0);
    addCoins(userId, earned, `Treat Catch with ${pet.name} (${score} treats)`);
    bump(userId, 'games');
    setMax(userId, 'best_game', score);
    return { pet, earned, score, food: Math.min(3, Math.floor(score / 5)) };
  });
}

// ---------- History chart ----------
export function history(petId, userId) {
  const pet = getOwnedPet(petId, userId);
  const rows = db.prepare('SELECT tick, food, water, energy, hygiene FROM pet_history WHERE pet_id = ? ORDER BY tick').all(pet.id);
  return rows.map((r) => ({ ...r, hour: hourOf(r.tick) }));
}

// ---------- Visits (share a read-only page of your pet) ----------
export function share(petId, userId, on) {
  const pet = getOwnedPet(petId, userId);
  const token = on ? (pet.share_token || crypto.randomBytes(12).toString('base64url')) : null;
  db.prepare('UPDATE pets SET share_token = ? WHERE id = ?').run(token, pet.id);
  return getOwnedPet(petId, userId);
}

function byShareToken(token) {
  const row = typeof token === 'string' && token && db.prepare('SELECT * FROM pets WHERE share_token = ?').get(token);
  if (!row) throw new HttpError(404, 'This visit link doesn’t work anymore');
  return advance(hydrate(row));
}

export function visit(token) {
  const pet = byShareToken(token);
  const owner = db.prepare('SELECT username FROM users WHERE id = ?').get(pet.owner_id);
  const p = toPublic(pet);
  return {
    name: p.name, species: p.species, age: p.age, stage: p.stage, status: p.status, asleep: p.asleep, sick: p.sick,
    scene: p.scene, accessories: p.accessories, activeToy: p.activeToy, night: p.night, hour: p.hour,
    bed: p.upgrades.includes('cozy_bed') ? 'cozy' : 'basic', hearts: p.hearts, owner: owner.username,
  };
}

const heartLimiter = new Map(); // `${ip}:${token}` -> last ms
/** A visitor sends a heart: the owner gets +1 coin (up to 10 a day). */
export function sendHeart(token, ip) {
  const pet = byShareToken(token);
  const key = `${ip}:${token}`;
  const now = Date.now();
  if (now - (heartLimiter.get(key) || 0) < 30_000) throw new HttpError(429, 'You just sent a heart! Try again in a little while 💕');
  heartLimiter.set(key, now);
  db.prepare('UPDATE pets SET hearts = hearts + 1 WHERE id = ?').run(pet.id);
  bump(pet.owner_id, 'hearts');
  const since = new Date(); since.setHours(0, 0, 0, 0);
  const today = db.prepare("SELECT COALESCE(SUM(amount), 0) AS n FROM coin_log WHERE user_id = ? AND reason LIKE 'A visitor sent%' AND created_at >= ?")
    .get(pet.owner_id, since.getTime()).n;
  if (today < HEART_COINS_PER_DAY) addCoins(pet.owner_id, 1, `A visitor sent ${pet.name} a heart`);
  notifyUser(pet.owner_id, { title: `💕 Someone loves ${pet.name}!`, body: `A visitor sent ${pet.name} a heart.`, tag: `${pet.id}-heart`, url: `/pet/${pet.id}` }).catch(() => {});
  return visit(token);
}
