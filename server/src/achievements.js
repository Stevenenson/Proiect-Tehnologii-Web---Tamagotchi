// Achievements ("trophies"): unlocked automatically, each one pays a few Paw Coins once.
import { db, counters } from './db.js';
import { addCoins } from './coins.js';
import { stageOf } from './simulation.js';
import { CATALOG } from './catalog.js';

const ACCESSORY_IDS = new Set(CATALOG.filter((i) => i.type === 'accessory').map((i) => i.id));
const SCENE_IDS = new Set(CATALOG.filter((i) => i.type === 'scene').map((i) => i.id));

const sceneCount = (s) => s.maxScenes;

export const ACHIEVEMENTS = [
  { id: 'first_pet', emoji: '🏡', name: 'Welcome home', description: 'Adopt your first pet', reward: 10, test: (s) => s.pets >= 1 },
  { id: 'full_house', emoji: '👨‍👩‍👧', name: 'Full house', description: 'Have 3 pets at the same time', reward: 25, test: (s) => s.pets >= 3 },
  { id: 'birthday', emoji: '🎂', name: 'Happy birthday', description: 'A pet turns 1 day old', reward: 10, test: (s) => s.maxAge >= 1 },
  { id: 'growing_up', emoji: '🌱', name: 'Growing up', description: 'A baby grows into a young pet', reward: 20, test: (s) => s.maxAge >= 3 },
  { id: 'all_grown_up', emoji: '🌳', name: 'All grown up', description: 'A pet becomes an adult', reward: 40, test: (s) => s.maxAge >= 8 },
  { id: 'cuddle_buddy', emoji: '🤗', name: 'Cuddle buddy', description: 'Give your first cuddle', reward: 10, test: (s) => (s.c.cuddles || 0) >= 1 },
  { id: 'cuddle_champ', emoji: '💞', name: 'Cuddle champion', description: 'Give 20 cuddles', reward: 30, test: (s) => (s.c.cuddles || 0) >= 20 },
  { id: 'splash', emoji: '🛁', name: 'Splash!', description: 'Give a pet a bath', reward: 10, test: (s) => (s.c.baths || 0) >= 1 },
  { id: 'playful', emoji: '🎾', name: 'Playtime pro', description: 'Play with toys 10 times', reward: 20, test: (s) => (s.c.plays || 0) >= 10 },
  { id: 'treat_catcher', emoji: '🍪', name: 'Treat catcher', description: 'Catch 20 treats in one game', reward: 25, test: (s) => (s.c.best_game || 0) >= 20 },
  { id: 'get_well', emoji: '🩺', name: 'Get well soon', description: 'Nurse a sick pet back to health', reward: 15, test: (s) => (s.c.cures || 0) >= 1 },
  { id: 'fashionista', emoji: '💃', name: 'Fashionista', description: 'Dress a pet in 3 accessories at once', reward: 20, test: (s) => s.maxWorn >= 3 },
  { id: 'globetrotter', emoji: '🗺️', name: 'Globetrotter', description: 'Give one pet 3 different places', reward: 30, test: (s) => sceneCount(s) >= 3 },
  { id: 'loved', emoji: '💌', name: 'Fan club', description: 'Get 5 hearts from visitors', reward: 20, test: (s) => (s.c.hearts || 0) >= 5 },
];

function snapshot(userId) {
  const pets = db.prepare('SELECT id, age FROM pets WHERE owner_id = ?').all(userId);
  const items = db.prepare(`
    SELECT pi.pet_id, pi.item_id, pi.equipped FROM pet_items pi JOIN pets p ON p.id = pi.pet_id WHERE p.owner_id = ?
  `).all(userId);
  const per = (pred) => Math.max(0, ...pets.map((p) => items.filter((i) => i.pet_id === p.id && pred(i)).length));
  return {
    pets: pets.length,
    maxAge: Math.max(0, ...pets.map((p) => p.age)),
    maxWorn: per((i) => ACCESSORY_IDS.has(i.item_id) && i.equipped),
    maxScenes: 1 + per((i) => SCENE_IDS.has(i.item_id)), // + the free Cozy Room
    c: counters(userId),
  };
}

/** Unlock everything the user has earned. Returns the newly unlocked achievements. */
export function evaluate(userId) {
  const have = new Set(db.prepare('SELECT achievement_id FROM achievements WHERE user_id = ?').all(userId).map((r) => r.achievement_id));
  if (have.size === ACHIEVEMENTS.length) return [];
  const s = snapshot(userId);
  const fresh = [];
  for (const a of ACHIEVEMENTS) {
    if (have.has(a.id) || !a.test(s)) continue;
    const res = db.prepare('INSERT OR IGNORE INTO achievements (user_id, achievement_id, unlocked_at) VALUES (?, ?, ?)').run(userId, a.id, Date.now());
    if (res.changes) {
      addCoins(userId, a.reward, `Trophy: ${a.name}`);
      fresh.push(a);
    }
  }
  return fresh;
}

export function listAchievements(userId) {
  const got = new Map(db.prepare('SELECT achievement_id, unlocked_at FROM achievements WHERE user_id = ?').all(userId)
    .map((r) => [r.achievement_id, r.unlocked_at]));
  return ACHIEVEMENTS.map(({ test, ...a }) => ({ ...a, unlockedAt: got.get(a.id) ?? null }));
}

/** Top pets across everyone, by age (oldest first). Only shows pet name, species, look and owner username. */
export function leaderboard(userId) {
  const rows = db.prepare(`
    SELECT p.id, p.name, p.species, p.age, p.owner_id, p.created_at, u.username
    FROM pets p JOIN users u ON u.id = p.owner_id
    ORDER BY p.age DESC, p.created_at ASC
  `).all();
  const accessoriesOf = db.prepare('SELECT item_id FROM pet_items WHERE pet_id = ? AND equipped = 1');
  const toRow = (r, i) => ({
    rank: i + 1,
    name: r.name,
    species: r.species,
    age: r.age,
    stage: stageOf(r.age).id,
    owner: r.username,
    mine: r.owner_id === userId,
    accessories: accessoriesOf.all(r.id).map((a) => a.item_id).filter((id) => ACCESSORY_IDS.has(id)),
  });
  const top = rows.slice(0, 10).map(toRow);
  const myBestIndex = rows.findIndex((r) => r.owner_id === userId);
  const myBest = myBestIndex >= 10 ? toRow(rows[myBestIndex], myBestIndex) : null;
  return { top, myBest, totalPets: rows.length };
}
