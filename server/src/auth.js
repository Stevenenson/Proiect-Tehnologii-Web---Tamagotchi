import crypto from 'node:crypto';
import { db } from './db.js';
import { HttpError } from './errors.js';
import { addCoins } from './coins.js';

export const DAILY_BONUS = 20;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const candidate = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(candidate, Buffer.from(hash, 'hex'));
}

function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)').run(token, userId, Date.now());
  return token;
}

function validate(username, password) {
  if (typeof username !== 'string' || !/^[a-zA-Z0-9_]{3,20}$/.test(username.trim())) {
    throw new HttpError(400, 'Username must be 3–20 letters, numbers or _');
  }
  if (typeof password !== 'string' || password.length < 4) {
    throw new HttpError(400, 'Password must have at least 4 characters');
  }
  return username.trim();
}

export function register(rawUsername, password) {
  const username = validate(rawUsername, password);
  if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) {
    throw new HttpError(409, 'That username is taken. Try adding a number or another word.');
  }
  const id = crypto.randomUUID();
  db.prepare('INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, ?)')
    .run(id, username, hashPassword(password), Date.now());
  return { token: createSession(id), userId: id };
}

export function login(rawUsername, password) {
  const username = validate(rawUsername, password);
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user || !verifyPassword(password, user.password_hash)) {
    throw new HttpError(401, 'Wrong username or password');
  }
  return { token: createSession(user.id) };
}

export function logout(token) {
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

export function requireAuth(req, _res, next) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const user = token && db.prepare(
    'SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?'
  ).get(token);
  if (!user) return next(new HttpError(401, 'Your session ended. Please log in again.'));
  req.user = user;
  req.token = token;
  next();
}

/** Gives the daily login bonus once per calendar day. Returns the amount given (0 if none). */
export function grantDailyBonus(userId) {
  const today = new Date().toISOString().slice(0, 10);
  const res = db.prepare(
    'UPDATE users SET last_bonus_date = ? WHERE id = ? AND (last_bonus_date IS NULL OR last_bonus_date <> ?)'
  ).run(today, userId, today);
  if (res.changes === 0) return 0;
  addCoins(userId, DAILY_BONUS, 'Daily login bonus');
  return DAILY_BONUS;
}

export function publicUser(userId) {
  const u = db.prepare('SELECT id, username, coins FROM users WHERE id = ?').get(userId);
  return { id: u.id, username: u.username, coins: u.coins };
}
