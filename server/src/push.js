import fs from 'node:fs';
import path from 'node:path';
import webpush from 'web-push';
import { db, dataDir } from './db.js';

// VAPID keys identify this server to browser push services.
// Taken from server/.env (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY); otherwise generated once and kept on disk.
const keyFile = path.join(dataDir, 'vapid.json');
let keys;
if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  keys = { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
} else if (fs.existsSync(keyFile)) {
  keys = JSON.parse(fs.readFileSync(keyFile, 'utf8'));
} else {
  keys = webpush.generateVAPIDKeys();
  fs.writeFileSync(keyFile, JSON.stringify(keys, null, 2));
}
webpush.setVapidDetails('mailto:pawsome-pals@example.com', keys.publicKey, keys.privateKey);

export const publicKey = keys.publicKey;

export function saveSubscription(userId, sub) {
  if (!sub || typeof sub.endpoint !== 'string' || !sub.keys) throw new Error('Invalid subscription');
  db.prepare(`
    INSERT INTO push_subscriptions (endpoint, user_id, keys_json, created_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, keys_json = excluded.keys_json
  `).run(sub.endpoint, userId, JSON.stringify(sub.keys), Date.now());
}

export async function notifyUser(userId, payload) {
  const subs = db.prepare('SELECT * FROM push_subscriptions WHERE user_id = ?').all(userId);
  await Promise.all(subs.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: JSON.parse(s.keys_json) }, JSON.stringify(payload));
    } catch (err) {
      // Subscription expired or was revoked: forget it.
      if (err.statusCode === 404 || err.statusCode === 410) {
        db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').run(s.endpoint);
      } else {
        console.warn('Push failed:', err.statusCode || err.message);
      }
    }
  }));
}
