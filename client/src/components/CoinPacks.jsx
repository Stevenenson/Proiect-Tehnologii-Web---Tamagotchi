import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useGame } from '../game.jsx';

const formatPrice = (cents, currency) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: currency.toUpperCase() }).format(cents / 100);

export default function CoinPacks() {
  const { toast, refresh } = useGame();
  const [info, setInfo] = useState(null);
  const [busy, setBusy] = useState(null);
  const [params, setParams] = useSearchParams();
  const confirmed = useRef(false);

  useEffect(() => {
    api('/coins/packs').then(setInfo).catch(() => setInfo({ enabled: false, packs: [] }));
  }, []);

  // Back from Stripe Checkout: confirm the payment and credit the coins.
  useEffect(() => {
    const purchase = params.get('purchase');
    if (!purchase || confirmed.current) return;
    confirmed.current = true;
    const sessionId = params.get('session_id');
    setParams({}, { replace: true });
    if (purchase === 'cancelled') {
      toast('Payment cancelled. You weren’t charged.', 'info');
      return;
    }
    (async () => {
      // A card payment is usually "paid" right away; retry briefly just in case.
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          const r = await api('/coins/confirm', { method: 'POST', body: { sessionId } });
          await refresh();
          toast(r.alreadyCredited ? 'Those coins are already in your wallet 🪙' : `Thank you! +${r.coins} Paw Coins 🪙`, 'good');
          return;
        } catch (err) {
          if (err.status !== 402) { toast(err.message, 'bad'); return; }
          await new Promise((res) => setTimeout(res, 1500));
        }
      }
      toast('Your payment is still processing. Coins will appear soon.', 'warn');
    })();
  }, [params, setParams, toast, refresh]);

  const buy = async (packId) => {
    setBusy(packId);
    try {
      const { url } = await api('/coins/checkout', { method: 'POST', body: { packId } });
      window.location.href = url; // Stripe's hosted payment page
    } catch (err) {
      toast(err.message, 'bad');
      setBusy(null);
    }
  };

  // Arriving from the wallet's "Get more coins" button.
  useEffect(() => {
    if (info && window.location.hash === '#coins') document.getElementById('coins')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [info]);

  if (!info) return null;
  return (
    <div className="shop-section" id="coins">
      <h2>Get more Paw Coins</h2>
      <p className="muted small">
        Secure payment with Stripe.
        {!info.enabled && ' Payments are not set up on this server yet.'}
      </p>
      <div className="shop-grid coin-grid">
        {info.packs.map((p) => (
          <div key={p.id} className="card shop-card coin-pack">
            {p.badge && <span className="chip chip-good pack-badge">{p.badge}</span>}
            <div className="shop-preview"><span className="shop-emoji">{p.emoji}</span></div>
            <h3>{p.coins} coins</h3>
            <p className="muted small">{p.label}</p>
            <button className="btn btn-primary btn-block" disabled={!info.enabled || busy !== null} onClick={() => buy(p.id)}>
              {busy === p.id ? 'Opening checkout…' : formatPrice(p.price, info.currency)}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
