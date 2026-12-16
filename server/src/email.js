// Email care reminders, newsletter-style: double opt-in, one-click unsubscribe, resubscribe.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';
import { db, dataDir } from './db.js';
import { HttpError } from './errors.js';
import { stageOf } from './simulation.js';

const APP_URL = (process.env.APP_URL || 'http://localhost:5173').replace(/\/$/, '');
/** Calm by design: at most this many care emails per day... */
const MAX_PER_DAY = Math.max(1, Number(process.env.EMAIL_MAX_PER_DAY ?? 2));
/** ...and at least this many hours apart. */
const MIN_GAP_MS = Number(process.env.EMAIL_MIN_GAP_HOURS ?? 6) * 3600_000;
const WEEK_MS = 7 * 24 * 3600_000;

// ---------- Schema ----------
const userColumns = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
const addColumn = (name, sql) => { if (!userColumns.includes(name)) db.exec(`ALTER TABLE users ADD COLUMN ${sql}`); };
addColumn('email', 'email TEXT');
addColumn('email_verified', 'email_verified INTEGER NOT NULL DEFAULT 0');
addColumn('email_alerts', 'email_alerts INTEGER NOT NULL DEFAULT 1');
addColumn('verify_token', 'verify_token TEXT');
addColumn('unsub_token', 'unsub_token TEXT');
addColumn('last_email_ms', 'last_email_ms INTEGER NOT NULL DEFAULT 0');
addColumn('email_weekly', 'email_weekly INTEGER NOT NULL DEFAULT 1');
addColumn('last_weekly_ms', 'last_weekly_ms INTEGER NOT NULL DEFAULT 0');
db.exec(`
  CREATE TABLE IF NOT EXISTS email_log (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind       TEXT NOT NULL,
    subject    TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
`);

// ---------- Transport ----------
// Gmail (App Password) > any SMTP server > "preview" mode that saves emails to server/data/outbox.
let transport;
let mode;
if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
  transport = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD.replace(/\s/g, '') },
  });
  mode = 'gmail';
} else if (process.env.SMTP_HOST) {
  const port = Number(process.env.SMTP_PORT) || 587;
  transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  mode = 'smtp';
} else {
  transport = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'unix' });
  mode = 'preview';
}
export const emailMode = mode;
const FROM = process.env.EMAIL_FROM || `Pawsome Pals <${process.env.GMAIL_USER || process.env.SMTP_USER || 'no-reply@pawsome-pals.local'}>`;
const outbox = path.join(dataDir, 'outbox');

async function send(userId, kind, { to, subject, html, text, headers }) {
  const info = await transport.sendMail({ from: FROM, to, subject, html, text, headers });
  if (mode === 'preview') {
    fs.mkdirSync(outbox, { recursive: true });
    const base = path.join(outbox, `${Date.now()}-${kind}`);
    fs.writeFileSync(`${base}.eml`, info.message);
    fs.writeFileSync(`${base}.html`, html);
    console.log(`📧 [preview] "${subject}" → ${to}\n   open: ${base}.html`);
  } else {
    console.log(`📧 sent "${subject}" → ${to}`);
  }
  db.prepare('INSERT INTO email_log (user_id, kind, subject, created_at) VALUES (?, ?, ?, ?)').run(userId, kind, subject, Date.now());
}

// ---------- Templates ----------
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SPECIES_EMOJI = { cat: '🐱', dog: '🐶', bunny: '🐰', hamster: '🐹', panda: '🐼' };
const STAT = {
  food: { label: 'Food', color: '#FF7A59', emoji: '🍖' },
  water: { label: 'Water', color: '#3BB8F0', emoji: '💧' },
  energy: { label: 'Energy', color: '#E8B400', emoji: '⚡' },
  hygiene: { label: 'Hygiene', color: '#A98BE0', emoji: '🛁' },
};
const NEED = {
  hungry: 'is hungry and needs food',
  thirsty: 'is thirsty and needs water',
  tired: 'is getting sleepy and should go to bed',
  exhausted: 'is completely worn out',
  dirty: 'is muddy and could use a bath',
  sick: 'feels sick and needs medicine',
};

function bar(value, color) {
  const cells = Array.from({ length: 10 }, (_, i) =>
    `<td style="width:14px;height:8px;padding:0 2px 0 0"><div style="height:8px;border-radius:3px;background:${i < value ? (value <= 3 ? '#E4625E' : color) : '#F1E5D8'}"></div></td>`).join('');
  return `<table role="presentation" cellspacing="0" cellpadding="0" style="border-collapse:collapse"><tr>${cells}</tr></table>`;
}

function layout({ preheader, body, footer }) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"></head>
<body style="margin:0;background:#FFF6EC;font-family:Helvetica,Arial,sans-serif;color:#4A3A30">
<span style="display:none;opacity:0;max-height:0;overflow:hidden">${esc(preheader)}</span>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#FFF6EC"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px">
<tr><td style="padding:0 4px 16px;font-size:20px;font-weight:bold;color:#B8521F">🐾 Pawsome Pals</td></tr>
<tr><td style="background:#ffffff;border:1px solid #F1E0CF;border-radius:20px;padding:24px">${body}</td></tr>
<tr><td style="padding:18px 8px;font-size:12px;line-height:1.6;color:#6B594D;text-align:center">${footer}</td></tr>
</table></td></tr></table></body></html>`;
}

const button = (href, label) =>
  `<a href="${href}" style="display:inline-block;background:#C2561F;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px">${esc(label)}</a>`;

function careEmail(user, pets) {
  const unsubUrl = `${APP_URL}/unsubscribe?token=${user.unsub_token}`;
  const prefsUrl = `${APP_URL}/settings`;
  const first = pets[0];
  const subject = pets.length === 1
    ? `${first.name} ${NEED[first.status] || 'misses you'} ${{ thirsty: '💧', hungry: '🍖', dirty: '🛁', sick: '🤒' }[first.status] || '⚡'}`
    : `${pets.length} of your pets need you 🐾`;

  const cards = pets.map((p) => `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 14px;background:#FFF9F3;border-radius:14px">
      <tr><td style="padding:14px 16px">
        <div style="font-size:17px;font-weight:bold">${SPECIES_EMOJI[p.species] || '🐾'} ${esc(p.name)}</div>
        <div style="font-size:14px;color:#6B594D;margin:2px 0 10px">${esc(p.name)} ${NEED[p.status] || 'misses you'}${p.asleep ? ' (sleeping)' : ''}.</div>
        <table role="presentation" cellspacing="0" cellpadding="0">
          ${['food', 'water', 'energy', 'hygiene'].map((s) => `<tr>
            <td style="font-size:13px;padding:3px 10px 3px 0;white-space:nowrap">${STAT[s].emoji} ${STAT[s].label}</td>
            <td style="padding:3px 10px 3px 0">${bar(p[s], STAT[s].color)}</td>
            <td style="font-size:13px;font-weight:bold;color:${p[s] <= 3 ? '#E4625E' : '#4A3A30'};white-space:nowrap">${p[s]}/10 ${s}</td>
          </tr>`).join('')}
        </table>
        <div style="margin-top:12px">${button(`${APP_URL}/pet/${p.id}`, `Take care of ${p.name}`)}</div>
      </td></tr>
    </table>`).join('');

  const html = layout({
    preheader: pets.map((p) => `${p.name} ${NEED[p.status] || ''}`).join(' · '),
    body: `<h1 style="margin:0 0 6px;font-size:22px">Hi ${esc(user.username)}, your pets miss you!</h1>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.5;color:#6B594D">A quick check-in from home:</p>${cards}`,
    footer: `You’re getting this because you turned on care reminders for <b>${esc(user.username)}</b> on Pawsome Pals.<br>
      We send at most ${MAX_PER_DAY} reminders a day, so your inbox stays calm.<br>
      <a href="${unsubUrl}" style="color:#6B594D">Unsubscribe</a> · <a href="${prefsUrl}" style="color:#6B594D">Email preferences</a>`,
  });

  const text = `Hi ${user.username}, your pets miss you!\n\n${pets.map((p) =>
    `${p.name} ${NEED[p.status] || ''}\n  food ${p.food}/10, water ${p.water}/10, energy ${p.energy}/10, hygiene ${p.hygiene}/10\n  ${APP_URL}/pet/${p.id}`).join('\n\n')}
\n--\nUnsubscribe: ${unsubUrl}\nPreferences: ${prefsUrl}`;

  return {
    subject,
    html,
    text,
    // RFC 2369 + RFC 8058: lets Gmail show its own "Unsubscribe" button that works in one click.
    headers: {
      'List-Unsubscribe': `<${APP_URL}/api/email/one-click-unsubscribe?token=${user.unsub_token}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  };
}

function verifyEmail(user) {
  const url = `${APP_URL}/verify-email?token=${user.verify_token}`;
  return {
    subject: 'Confirm your email for Pawsome Pals 🐾',
    html: layout({
      preheader: 'One click to turn on care reminders for your pets.',
      body: `<h1 style="margin:0 0 6px;font-size:22px">Confirm your email</h1>
        <p style="margin:0 0 18px;font-size:15px;line-height:1.5;color:#6B594D">Hi ${esc(user.username)}! Click below and we’ll email you when one of your pets is hungry, thirsty or worn out.</p>
        ${button(url, 'Yes, send me care reminders')}`,
      footer: 'Didn’t sign up for Pawsome Pals? Just ignore this email and you won’t hear from us.',
    }),
    text: `Hi ${user.username}! Confirm your email to get pet care reminders:\n${url}\n\nDidn't sign up? Ignore this email.`,
  };
}

// ---------- Account settings ----------
const getUser = (id) => db.prepare('SELECT * FROM users WHERE id = ?').get(id);
const token = () => crypto.randomBytes(24).toString('hex');

export function emailSettings(userId) {
  const u = getUser(userId);
  return {
    email: u.email, verified: !!u.email_verified, alerts: !!u.email_alerts, weekly: !!u.email_weekly, mode,
    maxPerDay: MAX_PER_DAY, minGapHours: Math.round(MIN_GAP_MS / 3600_000), sentToday: careEmailsToday(userId),
  };
}

export async function setEmail(userId, rawEmail) {
  const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
  if (!email) {
    db.prepare('UPDATE users SET email = NULL, email_verified = 0, verify_token = NULL WHERE id = ?').run(userId);
    return emailSettings(userId);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) throw new HttpError(400, 'That doesn’t look like an email address');
  const u = getUser(userId);
  if (u.email === email && u.email_verified) return emailSettings(userId);
  db.prepare('UPDATE users SET email = ?, email_verified = 0, email_alerts = 1, verify_token = ?, unsub_token = COALESCE(unsub_token, ?) WHERE id = ?')
    .run(email, token(), token(), userId);
  await sendVerification(userId);
  return emailSettings(userId);
}

export async function sendVerification(userId) {
  const u = getUser(userId);
  if (!u.email) throw new HttpError(400, 'Add your email address first');
  if (u.email_verified) throw new HttpError(400, 'This email is already confirmed');
  try {
    await send(userId, 'verify', { to: u.email, ...verifyEmail(u) });
  } catch (err) {
    console.error('Email failed:', err.message);
    throw new HttpError(502, 'Couldn’t send the email right now. Please try again in a few minutes.');
  }
}

export function setAlerts(userId, on) {
  db.prepare('UPDATE users SET email_alerts = ? WHERE id = ?').run(on ? 1 : 0, userId);
  return emailSettings(userId);
}

export function setWeekly(userId, on) {
  db.prepare('UPDATE users SET email_weekly = ? WHERE id = ?').run(on ? 1 : 0, userId);
  return emailSettings(userId);
}

// ---------- Public token links (no login needed) ----------
const maskEmail = (e) => (e ? e.replace(/^(.{2})[^@]*(@.*)$/, '$1•••$2') : null);

export function confirmEmail(verifyToken) {
  const u = typeof verifyToken === 'string' && db.prepare('SELECT * FROM users WHERE verify_token = ?').get(verifyToken);
  if (!u) throw new HttpError(404, 'This confirmation link is invalid or was already used');
  db.prepare('UPDATE users SET email_verified = 1, email_alerts = 1, verify_token = NULL WHERE id = ?').run(u.id);
  return { email: maskEmail(u.email), username: u.username };
}

function byUnsubToken(unsubToken) {
  const u = typeof unsubToken === 'string' && unsubToken && db.prepare('SELECT * FROM users WHERE unsub_token = ?').get(unsubToken);
  if (!u) throw new HttpError(404, 'This unsubscribe link is invalid');
  return u;
}

export function subscriptionInfo(unsubToken) {
  const u = byUnsubToken(unsubToken);
  return { email: maskEmail(u.email), username: u.username, subscribed: !!u.email_alerts };
}

export function unsubscribe(unsubToken) {
  const u = byUnsubToken(unsubToken);
  db.prepare('UPDATE users SET email_alerts = 0 WHERE id = ?').run(u.id);
  console.log(`📭 ${u.username} unsubscribed from care emails`);
  return { ...subscriptionInfo(unsubToken) };
}

export function resubscribe(unsubToken) {
  const u = byUnsubToken(unsubToken);
  db.prepare('UPDATE users SET email_alerts = 1 WHERE id = ?').run(u.id);
  return { ...subscriptionInfo(unsubToken) };
}

// ---------- Care reminders ----------
const needsCare = (p) => p.status !== 'happy' && !(p.asleep && (p.status === 'tired' || p.status === 'exhausted'));
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
function careEmailsToday(userId) {
  return db.prepare("SELECT COUNT(*) AS n FROM email_log WHERE user_id = ? AND kind = 'care' AND created_at >= ?").get(userId, startOfToday()).n;
}

/**
 * Called whenever a pet's stat drops below the threshold. Sends one digest email with every pet that needs care,
 * but never more than MAX_PER_DAY a day and never closer than MIN_GAP_MS together.
 */
export function queueCareEmail(userId, { force = false } = {}) {
  const u = getUser(userId);
  if (!u || !u.email || !u.email_verified || (!u.email_alerts && !force)) return Promise.resolve(false);
  const now = Date.now();
  if (!force && (now - u.last_email_ms < MIN_GAP_MS || careEmailsToday(userId) >= MAX_PER_DAY)) return Promise.resolve(false);

  const pets = db.prepare('SELECT id, name, species, food, water, energy, hygiene, status, asleep FROM pets WHERE owner_id = ? ORDER BY created_at').all(userId);
  const needy = force ? pets : pets.filter(needsCare);
  if (needy.length === 0) return Promise.resolve(false);

  // Mark first so two pets dropping at the same moment produce one email, not two.
  db.prepare('UPDATE users SET last_email_ms = ? WHERE id = ?').run(now, userId);
  return send(userId, force ? 'test' : 'care', { to: u.email, ...careEmail(u, needy) })
    .then(() => true)
    .catch((err) => {
      console.error('Care email failed:', err.message);
      db.prepare('UPDATE users SET last_email_ms = ? WHERE id = ?').run(u.last_email_ms, userId);
      return false;
    });
}

export async function sendTestEmail(userId) {
  const u = getUser(userId);
  if (!u.email || !u.email_verified) throw new HttpError(400, 'Confirm your email first. Check your inbox for our link.');
  const pets = db.prepare('SELECT 1 FROM pets WHERE owner_id = ? LIMIT 1').get(userId);
  if (!pets) throw new HttpError(400, 'Adopt a pet first, then we have something to tell you about');
  const ok = await queueCareEmail(userId, { force: true });
  if (!ok) throw new HttpError(502, 'Couldn’t send the email right now. Please try again in a few minutes.');
}

// ---------- Weekly summary ----------
function weeklyEmail(user, since) {
  const pets = db.prepare('SELECT id, name, species, age, hearts, status FROM pets WHERE owner_id = ? ORDER BY age DESC').all(user.id);
  const earned = db.prepare('SELECT COALESCE(SUM(amount), 0) AS n FROM coin_log WHERE user_id = ? AND amount > 0 AND created_at >= ?').get(user.id, since).n;
  const trophies = db.prepare('SELECT achievement_id FROM achievements WHERE user_id = ? AND unlocked_at >= ?').all(user.id, since).length;
  const unsubUrl = `${APP_URL}/unsubscribe?token=${user.unsub_token}`;
  const prefsUrl = `${APP_URL}/settings`;
  const rows = pets.map((p) => `
    <tr><td style="padding:8px 0;border-bottom:1px solid #F1E0CF;font-size:15px">${SPECIES_EMOJI[p.species] || '🐾'} <b>${esc(p.name)}</b></td>
    <td style="padding:8px 0;border-bottom:1px solid #F1E0CF;font-size:14px;color:#6B594D;text-align:right">${stageOf(p.age).label} · ${p.age} ${p.age === 1 ? 'day' : 'days'} old${p.hearts ? ` · ${p.hearts} 💕` : ''}</td></tr>`).join('');
  const stat = (n, label) => `<td align="center" style="padding:10px;background:#FFF9F3;border-radius:14px"><div style="font-size:24px;font-weight:bold;color:#B8521F">${n}</div><div style="font-size:12px;color:#6B594D">${label}</div></td>`;
  return {
    subject: `Your week with ${pets.length === 1 ? pets[0].name : 'your pets'} 🐾`,
    html: layout({
      preheader: `You earned ${earned} Paw Coins this week.`,
      body: `<h1 style="margin:0 0 6px;font-size:22px">Your week at Pawsome Pals</h1>
        <p style="margin:0 0 16px;font-size:15px;line-height:1.5;color:#6B594D">Hi ${esc(user.username)}! Here’s what happened this week.</p>
        <table role="presentation" width="100%" cellspacing="6" cellpadding="0" style="margin:0 0 14px"><tr>${stat(earned, 'Paw Coins earned')}${stat(trophies, 'new trophies')}${stat(pets.length, pets.length === 1 ? 'pet' : 'pets')}</tr></table>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${rows}</table>
        <div style="margin-top:18px">${button(`${APP_URL}/`, 'Visit your pets')}</div>`,
      footer: `A weekly summary for <b>${esc(user.username)}</b>. Turn it off in <a href="${prefsUrl}" style="color:#6B594D">email preferences</a> · <a href="${unsubUrl}" style="color:#6B594D">Unsubscribe from all</a>`,
    }),
    text: `Your week at Pawsome Pals\n\nPaw Coins earned: ${earned}\nNew trophies: ${trophies}\n\n${pets.map((p) => `${p.name}: ${stageOf(p.age).label}, ${p.age} days old`).join('\n')}\n\n${APP_URL}/\n--\nUnsubscribe: ${unsubUrl}`,
    headers: {
      'List-Unsubscribe': `<${APP_URL}/api/email/one-click-unsubscribe?token=${user.unsub_token}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  };
}

async function sendWeekly(u, now) {
  db.prepare('UPDATE users SET last_weekly_ms = ? WHERE id = ?').run(now, u.id);
  await send(u.id, 'weekly', { to: u.email, ...weeklyEmail(u, now - WEEK_MS) });
}

/** Run every few minutes: sends the weekly summary to everyone whose week is up. */
export async function runWeeklyDigests(now = Date.now()) {
  const users = db.prepare('SELECT * FROM users WHERE email_verified = 1 AND email_alerts = 1 AND email_weekly = 1').all();
  for (const u of users) {
    if (!db.prepare('SELECT 1 FROM pets WHERE owner_id = ? LIMIT 1').get(u.id)) continue;
    if (!u.last_weekly_ms) { // start counting the week from now
      db.prepare('UPDATE users SET last_weekly_ms = ? WHERE id = ?').run(now, u.id);
      continue;
    }
    if (now - u.last_weekly_ms < WEEK_MS) continue;
    await sendWeekly(u, now).catch((err) => console.error('Weekly email failed:', err.message));
  }
}

export async function sendWeeklyNow(userId) {
  const u = getUser(userId);
  if (!u.email || !u.email_verified) throw new HttpError(400, 'Confirm your email first. Check your inbox for our link.');
  if (!db.prepare('SELECT 1 FROM pets WHERE owner_id = ? LIMIT 1').get(userId)) throw new HttpError(400, 'Adopt a pet first, then there’s a week to sum up');
  try {
    await sendWeekly(u, Date.now());
  } catch (err) {
    throw new HttpError(502, 'Couldn’t send the email right now. Please try again in a few minutes.');
  }
}
