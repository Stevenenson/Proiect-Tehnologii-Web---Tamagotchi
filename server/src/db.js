import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const dataDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
fs.mkdirSync(dataDir, { recursive: true });

export const db = new DatabaseSync(process.env.DB_PATH || path.join(dataDir, 'pets.db'));

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id              TEXT PRIMARY KEY,
    username        TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash   TEXT NOT NULL,
    coins           INTEGER NOT NULL DEFAULT 50,
    last_bonus_date TEXT,
    created_at      INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token      TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS pets (
    id                TEXT PRIMARY KEY,
    owner_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name              TEXT NOT NULL,
    species           TEXT NOT NULL,
    age               INTEGER NOT NULL DEFAULT 0,
    food              INTEGER NOT NULL DEFAULT 7,
    water             INTEGER NOT NULL DEFAULT 7,
    energy            INTEGER NOT NULL DEFAULT 10,
    speed             INTEGER NOT NULL DEFAULT 1,
    tick_remainder_ms INTEGER NOT NULL DEFAULT 0,
    tick_count        INTEGER NOT NULL DEFAULT 0,
    last_update_ms    INTEGER NOT NULL,
    status            TEXT NOT NULL DEFAULT 'happy',
    notified_flags    TEXT NOT NULL DEFAULT '{}',
    last_reward_ms    INTEGER NOT NULL DEFAULT 0,
    created_at        INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS push_subscriptions (
    endpoint   TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    keys_json  TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  -- Items a user owns: consumables (qty) and accessories (qty = 1)
  CREATE TABLE IF NOT EXISTS inventory (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_id TEXT NOT NULL,
    qty     INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, item_id)
  );

  -- Per-pet items: permanent upgrades and accessories currently worn
  CREATE TABLE IF NOT EXISTS pet_items (
    pet_id   TEXT NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
    item_id  TEXT NOT NULL,
    equipped INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (pet_id, item_id)
  );

  CREATE TABLE IF NOT EXISTS coin_log (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    amount     INTEGER NOT NULL,
    reason     TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
`);

// Migrations for databases created by older versions.
const petColumns = db.prepare('PRAGMA table_info(pets)').all().map((c) => c.name);
if (!petColumns.includes('asleep')) db.exec('ALTER TABLE pets ADD COLUMN asleep INTEGER NOT NULL DEFAULT 0');
if (!petColumns.includes('scene')) db.exec("ALTER TABLE pets ADD COLUMN scene TEXT NOT NULL DEFAULT 'home'");
if (!petColumns.includes('last_cuddle_ms')) db.exec('ALTER TABLE pets ADD COLUMN last_cuddle_ms INTEGER NOT NULL DEFAULT 0');
const addPetColumn = (name, sql) => { if (!petColumns.includes(name)) db.exec(`ALTER TABLE pets ADD COLUMN ${name} ${sql}`); };
addPetColumn('hygiene', 'INTEGER NOT NULL DEFAULT 10');
addPetColumn('sick', 'INTEGER NOT NULL DEFAULT 0');
addPetColumn('neglect', 'INTEGER NOT NULL DEFAULT 0');
addPetColumn('last_play_ms', 'INTEGER NOT NULL DEFAULT 0');
addPetColumn('last_game_ms', 'INTEGER NOT NULL DEFAULT 0');
addPetColumn('share_token', 'TEXT');
addPetColumn('hearts', 'INTEGER NOT NULL DEFAULT 0');

db.exec(`
  -- Stats after each game hour, for the history chart (last 48 hours per pet)
  CREATE TABLE IF NOT EXISTS pet_history (
    pet_id  TEXT NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
    tick    INTEGER NOT NULL,
    food    INTEGER NOT NULL,
    water   INTEGER NOT NULL,
    energy  INTEGER NOT NULL,
    hygiene INTEGER NOT NULL,
    PRIMARY KEY (pet_id, tick)
  );

  CREATE TABLE IF NOT EXISTS achievements (
    user_id        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    achievement_id TEXT NOT NULL,
    unlocked_at    INTEGER NOT NULL,
    PRIMARY KEY (user_id, achievement_id)
  );

  -- Simple per-user counters (cuddles given, baths, games played, ...)
  CREATE TABLE IF NOT EXISTS counters (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    key     TEXT NOT NULL,
    value   INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, key)
  );
`);

export function bump(userId, key, by = 1) {
  db.prepare(`INSERT INTO counters (user_id, key, value) VALUES (?, ?, ?)
    ON CONFLICT(user_id, key) DO UPDATE SET value = value + excluded.value`).run(userId, key, by);
}
export function setMax(userId, key, value) {
  db.prepare(`INSERT INTO counters (user_id, key, value) VALUES (?, ?, ?)
    ON CONFLICT(user_id, key) DO UPDATE SET value = MAX(value, excluded.value)`).run(userId, key, value);
}
export function counters(userId) {
  return Object.fromEntries(db.prepare('SELECT key, value FROM counters WHERE user_id = ?').all(userId).map((r) => [r.key, r.value]));
}

/** Run fn inside a transaction. */
export function tx(fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
