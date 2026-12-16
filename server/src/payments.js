// Buying Paw Coins with real money through Stripe Checkout.
// Prices live here on the server, never trust amounts sent by the browser.
import Stripe from 'stripe';
import { db, tx } from './db.js';
import { HttpError } from './errors.js';
import { addCoins } from './coins.js';

export const COIN_PACKS = [
  { id: 'small', coins: 100, price: 99, label: 'Handful of coins', emoji: '🪙' },
  { id: 'medium', coins: 550, price: 499, label: 'Bag of coins', emoji: '💰', badge: '+10% bonus' },
  { id: 'large', coins: 1200, price: 999, label: 'Treasure chest', emoji: '🎁', badge: 'Best value' },
];
export const CURRENCY = (process.env.STRIPE_CURRENCY || 'eur').toLowerCase();

const secretKey = process.env.STRIPE_SECRET_KEY;
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
const stripe = secretKey ? new Stripe(secretKey) : null;
export const paymentsEnabled = !!stripe;

db.exec(`
  CREATE TABLE IF NOT EXISTS payments (
    session_id TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    pack_id    TEXT NOT NULL,
    coins      INTEGER NOT NULL,
    amount     INTEGER NOT NULL,
    currency   TEXT NOT NULL,
    status     TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
`);

function requireStripe() {
  if (!stripe) throw new HttpError(503, 'Coin packs aren’t available on this server yet');
}

export async function createCheckout(user, packId, origin) {
  requireStripe();
  const pack = COIN_PACKS.find((p) => p.id === packId);
  if (!pack) throw new HttpError(400, 'Unknown coin pack');

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [{
      quantity: 1,
      price_data: {
        currency: CURRENCY,
        unit_amount: pack.price,
        product_data: { name: `${pack.coins} Paw Coins`, description: `${pack.label} for Pawsome Pals` },
      },
    }],
    client_reference_id: user.id,
    metadata: { userId: user.id, packId: pack.id, coins: String(pack.coins) },
    success_url: `${origin}/shop?purchase=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/shop?purchase=cancelled`,
  }).catch((err) => {
    console.error('Stripe checkout failed:', err.message);
    throw new HttpError(502, 'Couldn’t reach the payment page. Please try again.');
  });

  db.prepare(`
    INSERT INTO payments (session_id, user_id, pack_id, coins, amount, currency, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)
  `).run(session.id, user.id, pack.id, pack.coins, pack.price, CURRENCY, Date.now());

  return { url: session.url };
}

/** Credit coins for a paid session exactly once. Returns coins added (0 if already done or unpaid). */
function fulfill(session) {
  if (session.payment_status !== 'paid') return 0;
  return tx(() => {
    const row = db.prepare('SELECT * FROM payments WHERE session_id = ?').get(session.id);
    if (!row || row.status === 'paid') return 0;
    db.prepare("UPDATE payments SET status = 'paid' WHERE session_id = ?").run(session.id);
    addCoins(row.user_id, row.coins, `Bought ${row.coins} Paw Coins`);
    return row.coins;
  });
}

/** Called when the user lands back on the shop after paying. */
export async function confirmCheckout(user, sessionId) {
  requireStripe();
  const row = typeof sessionId === 'string' && db.prepare('SELECT * FROM payments WHERE session_id = ?').get(sessionId);
  if (!row || row.user_id !== user.id) throw new HttpError(404, 'Payment not found');
  if (row.status === 'paid') return { coins: row.coins, alreadyCredited: true };
  const session = await stripe.checkout.sessions.retrieve(sessionId).catch((err) => {
    throw new HttpError(502, 'Couldn’t reach the payment page. Please try again.');
  });
  const added = fulfill(session);
  if (!added) throw new HttpError(402, 'Your payment isn’t finished yet');
  return { coins: added, alreadyCredited: false };
}

/** Stripe webhook (optional locally, recommended in production). Needs the raw request body. */
export function handleWebhook(rawBody, signature) {
  if (!stripe || !webhookSecret) throw new HttpError(503, 'Webhook not configured');
  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch {
    throw new HttpError(400, 'Invalid webhook signature');
  }
  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    fulfill(event.data.object);
  }
}
