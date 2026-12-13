import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useGame } from '../game.jsx';
import { api, enablePush, pushSupported } from '../api.js';

function ReminderButton() {
  const { toast } = useGame();
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!pushSupported() || Notification.permission !== 'granted') return;
    // Already allowed: make sure the server has this browser's subscription.
    enablePush().then(() => setOn(true)).catch(() => {});
  }, []);

  if (!pushSupported()) return null;

  const click = async () => {
    setBusy(true);
    try {
      await enablePush();
      setOn(true);
      toast('Reminders on! We’ll ping you when a pet needs care 🔔', 'good');
    } catch (err) {
      toast(err.message, 'bad');
    } finally {
      setBusy(false);
    }
  };

  return (
    <button className={`btn btn-ghost reminder ${on ? 'is-on' : ''}`} onClick={click} disabled={busy || on}
      title={on ? 'Push reminders are on' : 'Get a notification when a pet needs you'}>
      {on ? '🔔 Reminders on' : '🔕 Turn on reminders'}
    </button>
  );
}

/** Small dropdown that closes on outside click, Escape and page change. */
function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);
  return { open, setOpen, ref };
}

const timeAgo = (ms) => {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
};

function Wallet() {
  const { user, coinBursts } = useGame();
  const { open, setOpen, ref } = usePopover();
  const [history, setHistory] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) api('/coins/history').then((r) => setHistory(r.history)).catch(() => setHistory([]));
  }, [open, user?.coins]);

  const go = (path) => { setOpen(false); navigate(path); };

  return (
    <div className="popover-wrap" ref={ref}>
      <button className={`coins ${open ? 'is-open' : ''}`} onClick={() => setOpen((o) => !o)}
        aria-expanded={open} aria-haspopup="dialog" title="Your Paw Coins wallet">
        <span className="coin-icon">🪙</span>
        <strong>{user?.coins ?? 0}</strong>
        {coinBursts.map((b) => <span key={b.id} className="coin-burst">+{b.amount}</span>)}
      </button>
      {open && (
        <div className="popover wallet" role="dialog" aria-label="Paw Coins wallet">
          <div className="wallet-balance">
            <span className="wallet-coin">🪙</span>
            <div><strong>{user.coins}</strong><span className="muted small">Paw Coins</span></div>
          </div>
          <div className="wallet-actions">
            <button className="btn btn-primary btn-small" onClick={() => go('/shop#coins')}>Get more coins</button>
            <button className="btn btn-ghost btn-small" onClick={() => go('/shop')}>Spend in shop</button>
          </div>
          <h3 className="popover-title">Recent activity</h3>
          {history === null ? <p className="muted small">Loading…</p> : history.length === 0 ? (
            <p className="muted small">Nothing yet. Feed or water a pet to earn your first coins!</p>
          ) : (
            <ul className="wallet-history">
              {history.map((h, i) => (
                <li key={i}>
                  <span className="wallet-reason">{h.reason}<span className="muted small">{timeAgo(h.at)}</span></span>
                  <strong className={h.amount > 0 ? 'plus' : 'minus'}>{h.amount > 0 ? '+' : '−'}{Math.abs(h.amount)}</strong>
                </li>
              ))}
            </ul>
          )}
          <details className="wallet-earn">
            <summary>How do I earn coins?</summary>
            <ul>
              <li>+2 for feeding or watering a pet that needs it</li>
              <li>+5 for cheering up a sad pet</li>
              <li>+3 for cuddling a pet (once a minute per pet)</li>
              <li>+2 for playing with a toy, up to +12 in Treat Catch</li>
              <li>+25 when a pet grows up, plus coins for every trophy</li>
              <li>+1 for each heart a visitor sends (up to 10 a day)</li>
              <li>+10 every time a pet grows a day older</li>
              <li>+20 for your first visit each day</li>
            </ul>
          </details>
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const { user, logout } = useGame();
  const { open, setOpen, ref } = usePopover();
  const navigate = useNavigate();
  return (
    <div className="popover-wrap" ref={ref}>
      <button className={`user-chip ${open ? 'is-open' : ''}`} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu">
        <span className="user-avatar">{user?.username?.[0]?.toUpperCase()}</span>
        <span className="user-name">{user?.username}</span>
        <span className="chev" aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="popover menu" role="menu">
          <button role="menuitem" onClick={() => { setOpen(false); navigate('/'); }}>🐾 My pets</button>
          <button role="menuitem" onClick={() => { setOpen(false); navigate('/settings'); }}>⚙️ Settings &amp; emails</button>
          <button role="menuitem" onClick={() => { setOpen(false); navigate('/shop'); }}>🛍️ Shop</button>
          <button role="menuitem" onClick={() => { setOpen(false); navigate('/trophies'); }}>🏆 Trophies</button>
          <hr />
          <button role="menuitem" className="danger" onClick={logout}>Log out</button>
        </div>
      )}
    </div>
  );
}

export default function Header() {
  const { pathname } = useLocation();
  return (
    <header className="header">
      <Link to="/" className="logo" title="Back to my pets"
        onClick={() => { if (pathname === '/') window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
        <span className="logo-paw">🐾</span>
        <span>Pawsome Pals</span>
      </Link>
      <nav className="nav">
        <NavLink to="/" end>My pets</NavLink>
        <NavLink to="/shop">Shop</NavLink>
        <NavLink to="/trophies">Trophies</NavLink>
        <NavLink to="/settings">Settings</NavLink>
      </nav>
      <div className="header-right">
        <ReminderButton />
        <Wallet />
        <UserMenu />
      </div>
    </header>
  );
}
