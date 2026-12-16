import { useState } from 'react';
import { api } from '../api.js';
import PetAvatar from '../components/PetAvatar.jsx';

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { token } = await api(`/auth/${mode === 'login' ? 'login' : 'register'}`, {
        method: 'POST', body: mode === 'login' ? { username, password } : { username, password, email: email.trim() || undefined },
      });
      onLogin(token);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-pets" aria-hidden="true">
        <PetAvatar species="dog" mood="joy" size={130} accessories={['party_hat']} />
        <PetAvatar species="cat" mood="happy" size={160} accessories={['pink_bow']} />
        <PetAvatar species="bunny" mood="joy" size={130} accessories={['scarf']} />
      </div>
      <form className="card login-card" onSubmit={submit}>
        <h1>Pawsome Pals</h1>
        <p className="muted">Adopt virtual pets, keep them fed, watered and well rested, and earn Paw Coins for treats and outfits.</p>

        <div className="tabs" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'is-active' : ''} onClick={() => setMode('login')}>Log in</button>
          <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'is-active' : ''} onClick={() => setMode('register')}>New here? Sign up</button>
        </div>

        <label className="field">
          <span>Username</span>
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required minLength={3} maxLength={20} placeholder="e.g. catlover_99"
            aria-describedby={mode === 'register' ? 'username-hint' : undefined} />
          {mode === 'register' && <small id="username-hint" className="muted small">3–20 letters, numbers or _</small>}
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={4}
            aria-describedby={mode === 'register' ? 'password-hint' : undefined} />
          {mode === 'register' && <small id="password-hint" className="muted small">At least 4 characters</small>}
        </label>
        {mode === 'register' && (
          <label className="field">
            <span>Email <span className="muted small">(optional, for care reminders)</span></span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@gmail.com" />
          </label>
        )}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'One moment…' : mode === 'login' ? 'Log in' : 'Create my account (+50 🪙)'}
        </button>
      </form>
    </div>
  );
}
