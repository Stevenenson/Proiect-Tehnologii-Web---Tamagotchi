import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { HttpError } from './errors.js';
import { db } from './db.js';
import { register, login, logout, requireAuth, grantDailyBonus, publicUser } from './auth.js';
import { CATALOG, SPECIES } from './catalog.js';
import { TICK_MS, TICKS_PER_DAY, THRESHOLD, SPEEDS, STAGES } from './simulation.js';
import * as pets from './pets.js';
import { publicKey, saveSubscription } from './push.js';
import * as payments from './payments.js';
import * as email from './email.js';
import * as trophies from './achievements.js';

const PORT = Number(process.env.PORT) || 3001;
const app = express();
// Express 4 doesn't catch errors from async handlers on its own.
const asyncRoute = (fn) => (req, res, next) => fn(req, res).catch(next);

// Stripe webhook must read the raw body to verify the signature, so it comes before express.json().
app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  payments.handleWebhook(req.body, req.get('stripe-signature'));
  res.json({ received: true });
});

app.use(express.json());

// ---------- Auth ----------
app.post('/api/auth/register', asyncRoute(async (req, res) => {
  const { token, userId } = register(req.body.username, req.body.password);
  let emailError = null;
  if (req.body.email) {
    try {
      await email.setEmail(userId, req.body.email);
    } catch (err) {
      emailError = err.message; // the account still works without email
    }
  }
  res.status(201).json({ token, emailError });
}));
app.post('/api/auth/login', (req, res) => {
  res.json(login(req.body.username, req.body.password));
});
app.post('/api/auth/logout', requireAuth, (req, res) => {
  logout(req.token);
  res.json({ ok: true });
});
app.get('/api/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user.id) }));

// ---------- Game state (one call the UI polls every few seconds) ----------
app.get('/api/state', requireAuth, (req, res) => {
  const dailyBonus = grantDailyBonus(req.user.id);
  const list = pets.listPets(req.user.id).map(pets.toPublic);
  const newTrophies = trophies.evaluate(req.user.id).map(({ id, emoji, name, reward }) => ({ id, emoji, name, reward }));
  res.json({ user: publicUser(req.user.id), pets: list, inventory: pets.getInventory(req.user.id), dailyBonus, newTrophies });
});

app.get('/api/config', (_req, res) => {
  res.json({ species: SPECIES, speeds: SPEEDS, tickMs: TICK_MS, ticksPerDay: TICKS_PER_DAY, threshold: THRESHOLD, stages: STAGES });
});

// ---------- Pets ----------
app.get('/api/pets', requireAuth, (req, res) => {
  res.json({ pets: pets.listPets(req.user.id).map(pets.toPublic) });
});
app.post('/api/pets', requireAuth, (req, res) => {
  res.status(201).json({ pet: pets.toPublic(pets.createPet(req.user.id, req.body)) });
});
app.get('/api/pets/:id', requireAuth, (req, res) => {
  res.json({ pet: pets.toPublic(pets.getOwnedPet(req.params.id, req.user.id)) });
});
app.delete('/api/pets/:id', requireAuth, (req, res) => {
  pets.deletePet(req.params.id, req.user.id);
  res.json({ ok: true });
});
for (const action of ['feed', 'water', 'bath', 'sleep', 'wake']) {
  app.post(`/api/pets/:id/${action}`, requireAuth, (req, res) => {
    const { pet, earned } = pets.care(req.params.id, req.user.id, action);
    res.json({ pet: pets.toPublic(pet), earned, user: publicUser(req.user.id) });
  });
}
app.patch('/api/pets/:id/speed', requireAuth, (req, res) => {
  res.json({ pet: pets.toPublic(pets.setSpeed(req.params.id, req.user.id, Number(req.body.speed))) });
});
app.post('/api/pets/:id/use', requireAuth, (req, res) => {
  const { pet, earned } = pets.useItem(req.params.id, req.user.id, req.body.itemId);
  res.json({ pet: pets.toPublic(pet), earned, user: publicUser(req.user.id) });
});
app.post('/api/pets/:id/cuddle', requireAuth, (req, res) => {
  const { pet, earned, waitMs } = pets.cuddle(req.params.id, req.user.id);
  res.json({ pet: pets.toPublic(pet), earned, waitMs, user: publicUser(req.user.id) });
});
app.post('/api/pets/:id/scene', requireAuth, (req, res) => {
  res.json({ pet: pets.toPublic(pets.setScene(req.params.id, req.user.id, req.body.sceneId)) });
});
app.post('/api/pets/:id/bowl', requireAuth, (req, res) => {
  res.json({ pet: pets.toPublic(pets.setBowl(req.params.id, req.user.id, req.body.on !== false)) });
});
app.post('/api/pets/:id/toys/play', requireAuth, (req, res) => {
  const { pet, earned, waitMs } = pets.playToy(req.params.id, req.user.id, req.body.toyId);
  res.json({ pet: pets.toPublic(pet), earned, waitMs });
});
app.post('/api/pets/:id/game/start', requireAuth, (req, res) => {
  res.json(pets.startGame(req.params.id, req.user.id));
});
app.post('/api/pets/:id/game/finish', requireAuth, (req, res) => {
  const { pet, earned, score, food } = pets.finishGame(req.params.id, req.user.id, req.body.gameId, req.body.score);
  res.json({ pet: pets.toPublic(pet), earned, score, food });
});
app.get('/api/pets/:id/history', requireAuth, (req, res) => {
  res.json({ history: pets.history(req.params.id, req.user.id) });
});
app.post('/api/pets/:id/share', requireAuth, (req, res) => {
  res.json({ pet: pets.toPublic(pets.share(req.params.id, req.user.id, req.body.on !== false)) });
});
app.post('/api/pets/:id/equip', requireAuth, (req, res) => {
  const pet = pets.equip(req.params.id, req.user.id, req.body.itemId, req.body.equipped !== false);
  res.json({ pet: pets.toPublic(pet) });
});

// ---------- Shop ----------
app.get('/api/shop', (_req, res) => res.json({ items: CATALOG }));
app.post('/api/shop/buy', requireAuth, (req, res) => {
  pets.buy(req.user.id, req.body.itemId, req.body.petId);
  res.json({ user: publicUser(req.user.id), inventory: pets.getInventory(req.user.id) });
});
app.get('/api/coins/history', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT amount, reason, created_at AS at FROM coin_log WHERE user_id = ? ORDER BY id DESC LIMIT 8').all(req.user.id);
  res.json({ history: rows.map((r) => ({ amount: r.amount, reason: r.reason, at: r.at })) });
});
app.get('/api/inventory', requireAuth, (req, res) => res.json({ inventory: pets.getInventory(req.user.id) }));

// ---------- Trophies & leaderboard ----------
app.get('/api/trophies', requireAuth, (req, res) => res.json({ trophies: trophies.listAchievements(req.user.id) }));
app.get('/api/leaderboard', requireAuth, (req, res) => res.json(trophies.leaderboard(req.user.id)));

// ---------- Visits (public, no login: the link token is the key) ----------
app.get('/api/visit/:token', (req, res) => res.json({ pet: pets.visit(req.params.token) }));
app.post('/api/visit/:token/heart', (req, res) => res.json({ pet: pets.sendHeart(req.params.token, req.ip) }));

// ---------- Buying Paw Coins (Stripe) ----------
app.get('/api/coins/packs', (_req, res) => {
  res.json({ enabled: payments.paymentsEnabled, currency: payments.CURRENCY, packs: payments.COIN_PACKS });
});
app.post('/api/coins/checkout', requireAuth, asyncRoute(async (req, res) => {
  // Send the buyer back to the address they bought from: the login token lives in that origin's
  // localStorage, so returning to a different one (e.g. APP_URL vs localhost) would log them out.
  const origin = req.get('origin') || process.env.APP_URL || 'http://localhost:5173';
  res.json(await payments.createCheckout(req.user, req.body.packId, origin));
}));
app.post('/api/coins/confirm', requireAuth, asyncRoute(async (req, res) => {
  const result = await payments.confirmCheckout(req.user, req.body.sessionId);
  res.json({ ...result, user: publicUser(req.user.id) });
}));

// ---------- Email reminders ----------
app.get('/api/settings/email', requireAuth, (req, res) => res.json(email.emailSettings(req.user.id)));
app.put('/api/settings/email', requireAuth, asyncRoute(async (req, res) => {
  res.json(await email.setEmail(req.user.id, req.body.email));
}));
app.patch('/api/settings/email', requireAuth, (req, res) => res.json(email.setAlerts(req.user.id, !!req.body.alerts)));
app.post('/api/settings/email/resend', requireAuth, asyncRoute(async (req, res) => {
  await email.sendVerification(req.user.id);
  res.json({ ok: true });
}));
app.patch('/api/settings/email/weekly', requireAuth, (req, res) => res.json(email.setWeekly(req.user.id, !!req.body.weekly)));
app.post('/api/settings/email/weekly-now', requireAuth, asyncRoute(async (req, res) => {
  await email.sendWeeklyNow(req.user.id);
  res.json({ ok: true });
}));
app.post('/api/settings/email/test', requireAuth, asyncRoute(async (req, res) => {
  await email.sendTestEmail(req.user.id);
  res.json({ ok: true });
}));
// Links inside emails (no login needed, the token proves who you are)
app.post('/api/email/verify', (req, res) => res.json(email.confirmEmail(req.body.token)));
app.get('/api/email/subscription', (req, res) => res.json(email.subscriptionInfo(req.query.token)));
app.post('/api/email/unsubscribe', (req, res) => res.json(email.unsubscribe(req.body.token)));
app.post('/api/email/resubscribe', (req, res) => res.json(email.resubscribe(req.body.token)));
// RFC 8058 one-click: mail apps (e.g. Gmail's "Unsubscribe" button) POST here directly.
app.post('/api/email/one-click-unsubscribe', express.urlencoded({ extended: false }), (req, res) => {
  email.unsubscribe(req.query.token);
  res.send('You have been unsubscribed from Pawsome Pals care reminders.');
});

// ---------- Push notifications ----------
app.get('/api/push/public-key', (_req, res) => res.json({ publicKey }));
app.post('/api/push/subscribe', requireAuth, (req, res) => {
  try {
    saveSubscription(req.user.id, req.body);
  } catch {
    throw new HttpError(400, 'Invalid push subscription');
  }
  res.status(201).json({ ok: true });
});

app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Not found')));

// ---------- Serve the built frontend (npm run build && npm start) ----------
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'client', 'dist');
if (fs.existsSync(dist)) {
  // Hashed build files never change, so browsers keep them for a year; index.html and sw.js are always rechecked.
  app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y' }));
  app.use(express.static(dist, { setHeaders: (res) => res.setHeader('Cache-Control', 'no-cache') }));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

// ---------- Errors ----------
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Something went wrong on our side' : err.message });
});

// Time keeps passing even if nobody has the app open, so notifications still go out.
setInterval(() => {
  try {
    pets.advanceAll();
  } catch (err) {
    console.error('Ticker error:', err);
  }
}, 5000);
// Weekly summaries: check every 10 minutes whose week is up.
setInterval(() => email.runWeeklyDigests().catch((err) => console.error('Weekly digest error:', err)), 10 * 60_000);

app.listen(PORT, () => console.log(`🐾 Pawsome Pals API on http://localhost:${PORT} · email: ${email.emailMode} · payments: ${payments.paymentsEnabled ? 'stripe' : 'off'}`));
