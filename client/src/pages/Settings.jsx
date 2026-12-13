import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useGame } from '../game.jsx';

export default function Settings() {
  const { toast } = useGame();
  const [s, setS] = useState(null);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/settings/email').then((r) => { setS(r); setEmail(r.email || ''); }).catch((e) => toast(e.message, 'bad'));
  }, [toast]);

  const call = async (fn, success) => {
    setBusy(true);
    try {
      const r = await fn();
      if (r && 'verified' in r) setS(r);
      if (success) toast(success, 'good');
    } catch (e) {
      toast(e.message, 'bad');
    }
    setBusy(false);
  };

  if (!s) return <div className="loading">Loading settings…</div>;

  const changed = email.trim().toLowerCase() !== (s.email || '');
  const status = !s.email ? null : !s.verified ? 'pending' : s.alerts ? 'on' : 'off';

  return (
    <section className="settings">
      <div className="page-head"><div><h1>Settings</h1><p className="muted">Choose how we tell you that a pet needs care.</p></div></div>

      <div className="card settings-card">
        <div className="row-between">
          <h2>Email reminders</h2>
          {status === 'on' && <span className="chip chip-good">Subscribed</span>}
          {status === 'pending' && <span className="chip chip-warn">Waiting for confirmation</span>}
          {status === 'off' && <span className="chip chip-soft">Unsubscribed</span>}
        </div>
        <p className="muted small">
          When a pet gets hungry, thirsty, muddy, sick or worn out we send one email with everyone who needs you.
          To keep it calm: <strong>at most {s.maxPerDay} emails a day</strong>, at least {s.minGapHours} hours apart.
          Every email has an unsubscribe link.
        </p>

        <form className="field" onSubmit={(e) => { e.preventDefault(); call(() => api('/settings/email', { method: 'PUT', body: { email } }), email.trim() ? 'Check your inbox to confirm your email 📬' : 'Email removed'); }}>
          <span>Email address</span>
          <div className="field-row">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@gmail.com" autoComplete="email" />
            <button className="btn btn-primary" disabled={busy || !changed}>{s.email ? 'Update' : 'Save'}</button>
          </div>
        </form>

        {status === 'pending' && (
          <div className="notice">
            We sent a confirmation link to <strong>{s.email}</strong>. Click it to start getting reminders.
            <button className="link-btn" disabled={busy} onClick={() => call(() => api('/settings/email/resend', { method: 'POST' }), 'Sent again 📬')}>Resend email</button>
          </div>
        )}

        {s.verified && (
          <>
            <label className="toggle">
              <input type="checkbox" checked={s.alerts} disabled={busy}
                onChange={(e) => call(() => api('/settings/email', { method: 'PATCH', body: { alerts: e.target.checked } }), e.target.checked ? 'Email reminders on' : 'Unsubscribed from email reminders')} />
              <span className="toggle-track"><span className="toggle-thumb" /></span>
              <span>Email me when a pet needs care <span className="muted small">({s.sentToday}/{s.maxPerDay} sent today)</span></span>
            </label>
            <label className="toggle">
              <input type="checkbox" checked={s.weekly} disabled={busy || !s.alerts}
                onChange={(e) => call(() => api('/settings/email/weekly', { method: 'PATCH', body: { weekly: e.target.checked } }), e.target.checked ? 'Weekly summary on' : 'Weekly summary off')} />
              <span className="toggle-track"><span className="toggle-thumb" /></span>
              <span>Weekly summary: coins earned, trophies and how your pets are growing</span>
            </label>
            <button className="btn btn-ghost" disabled={busy} onClick={() => call(() => api('/settings/email/test', { method: 'POST' }), 'Test email sent 📬')}>
              Send me a test email
            </button>
            <button className="btn btn-ghost" disabled={busy} onClick={() => call(() => api('/settings/email/weekly-now', { method: 'POST' }), 'Weekly summary sent 📬')}>
              Send the weekly summary now
            </button>
          </>
        )}

        {s.mode === 'preview' && (
          <p className="muted small dev-note">
            Developer note: email sending isn’t connected yet, so emails are saved to <code>server/data/outbox</code> instead.
            Add a Gmail App Password in <code>server/.env</code> to really send them.
          </p>
        )}
      </div>
    </section>
  );
}
