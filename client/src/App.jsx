import { useCallback, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { api, clearToken, getToken, setToken } from './api.js';
import { GameProvider, useGame } from './game.jsx';
import Header from './components/Header.jsx';
import Toasts from './components/Toasts.jsx';
import Login from './pages/Login.jsx';
import PetList from './pages/PetList.jsx';
import PetDetail from './pages/PetDetail.jsx';
import Shop from './pages/Shop.jsx';
import Settings from './pages/Settings.jsx';
import { Unsubscribe, VerifyEmail } from './pages/EmailLinks.jsx';
import Trophies from './pages/Trophies.jsx';
import Visit from './pages/Visit.jsx';

export default function App() {
  const [token, setTokenState] = useState(getToken());
  const { pathname } = useLocation();

  const handleLogin = useCallback((t) => {
    setToken(t);
    setTokenState(t);
  }, []);

  const handleLogout = useCallback(() => {
    api('/auth/logout', { method: 'POST' }).catch(() => {});
    clearToken();
    setTokenState(null);
  }, []);

  // Links from emails work without logging in.
  if (pathname === '/unsubscribe') return <Unsubscribe />;
  if (pathname === '/verify-email') return <VerifyEmail />;
  if (pathname.startsWith('/visit/')) return <Routes><Route path="/visit/:token" element={<Visit />} /></Routes>;
  if (!token) return <Login onLogin={handleLogin} />;
  return (
    <GameProvider key={token} onLogout={handleLogout}>
      <Shell />
    </GameProvider>
  );
}

function Shell() {
  const { loaded, offline } = useGame();
  return (
    <div className="app">
      {offline && (
        <div className="offline-banner" role="status">
          <span aria-hidden="true">📡</span> Can’t reach Pawsome Pals. Your pets are safe; we’ll reconnect automatically.
        </div>
      )}
      <Header />
      <main className="main">
        {!loaded ? (
          <div className="loading"><span className="paw-spin">🐾</span> Waking up your pets…</div>
        ) : (
          <Routes>
            <Route path="/" element={<PetList />} />
            <Route path="/pet/:id" element={<PetDetail />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/trophies" element={<Trophies />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>
      <Toasts />
    </div>
  );
}
