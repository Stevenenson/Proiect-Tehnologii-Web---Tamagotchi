// Public pages opened from links inside emails. They work without being logged in:
// the token in the link proves which account it is.
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import PetAvatar from '../components/PetAvatar.jsx';

function Frame({ species, mood, children }) {
  return (
    <div className="login-page">
      <div className="login-pets" aria-hidden="true"><PetAvatar species={species} mood={mood} size={150} /></div>
      <div className="card login-card public-card">{children}</div>
    </div>
  );
}

export function VerifyEmail() {
  const [params] = useSearchParams();
  const [state, setState] = useState({ status: 'loading' });
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    api('/email/verify', { method: 'POST', body: { token: params.get('token') } })
      .then((r) => setState({ status: 'ok', ...r }))
      .catch((err) => setState({ status: 'error', message: err.message }));
  }, [params]);

  if (state.status === 'loading') return <Frame species="dog" mood="happy"><h1>Confirming…</h1></Frame>;
  if (state.status === 'error') {
    return (
      <Frame species="dog" mood="hungry">
        <h1>Hmm, that didn’t work</h1>
        <p className="muted">{state.message}</p>
        <Link to="/settings" className="btn btn-primary btn-block">Go to email settings</Link>
      </Frame>
    );
  }
  return (
    <Frame species="dog" mood="joy">
      <h1>Email confirmed!</h1>
      <p className="muted">We’ll write to <strong>{state.email}</strong> when one of {state.username}’s pets needs care.</p>
      <Link to="/" className="btn btn-primary btn-block">Back to my pets</Link>
    </Frame>
  );
}

export function Unsubscribe() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [justChanged, setJustChanged] = useState(false);

  useEffect(() => {
    api(`/email/subscription?token=${encodeURIComponent(token || '')}`).then(setInfo).catch((e) => setError(e.message));
  }, [token]);

  const change = async (path) => {
    setBusy(true);
    try {
      setInfo(await api(path, { method: 'POST', body: { token } }));
      setJustChanged(true);
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };

  if (error) return <Frame species="cat" mood="hungry"><h1>Link not valid</h1><p className="muted">{error}</p></Frame>;
  if (!info) return <Frame species="cat" mood="happy"><h1>One moment…</h1></Frame>;

  if (!info.subscribed) {
    return (
      <Frame species="cat" mood="tired">
        <h1>{justChanged ? 'You’re unsubscribed' : 'You’re not subscribed'}</h1>
        <p className="muted">
          <strong>{info.email}</strong> won’t get care reminders for {info.username}’s pets anymore.
          You can still get notifications inside the app.
        </p>
        <button className="btn btn-ghost btn-block" disabled={busy} onClick={() => change('/email/resubscribe')}>
          Oops, resubscribe me
        </button>
      </Frame>
    );
  }
  return (
    <Frame species="cat" mood={justChanged ? 'joy' : 'hungry'}>
      <h1>{justChanged ? 'Welcome back!' : 'Unsubscribe from care reminders?'}</h1>
      <p className="muted">
        {justChanged
          ? <>We’ll email <strong>{info.email}</strong> again when a pet needs you.</>
          : <>We’ll stop emailing <strong>{info.email}</strong> about {info.username}’s pets. It takes one click and you can come back any time.</>}
      </p>
      {!justChanged && (
        <button className="btn btn-primary btn-block" disabled={busy} onClick={() => change('/email/unsubscribe')}>
          Unsubscribe
        </button>
      )}
    </Frame>
  );
}
