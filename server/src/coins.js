import { db } from './db.js';
import { HttpError } from './errors.js';

export function addCoins(userId, amount, reason) {
  if (amount <= 0) return;
  db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(amount, userId);
  db.prepare('INSERT INTO coin_log (user_id, amount, reason, created_at) VALUES (?, ?, ?, ?)')
    .run(userId, amount, reason, Date.now());
}

export function spendCoins(userId, amount, reason) {
  const { coins } = db.prepare('SELECT coins FROM users WHERE id = ?').get(userId);
  if (coins < amount) throw new HttpError(400, `You need ${amount - coins} more Paw Coins (you have ${coins}, this costs ${amount})`);
  db.prepare('UPDATE users SET coins = coins - ? WHERE id = ?').run(amount, userId);
  db.prepare('INSERT INTO coin_log (user_id, amount, reason, created_at) VALUES (?, ?, ?, ?)')
    .run(userId, -amount, reason, Date.now());
}
