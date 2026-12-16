import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from './api.js';

const GameCtx = createContext(null);
export const useGame = () => useContext(GameCtx);

export const POLL_MS = 3000;

const SAD_TEXT = {
  hungry: 'is hungry 🍖',
  thirsty: 'is thirsty 💧',
  tired: 'is getting sleepy 😴',
  exhausted: 'is completely worn out 🥺',
  dirty: 'is muddy and needs a bath 🛁',
  sick: 'feels sick 🤒 Vet Medicine helps',
};

export function GameProvider({ onLogout, children }) {
  const [state, setState] = useState({ user: null, pets: [], inventory: [], loaded: false });
  const [catalog, setCatalog] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [coinBursts, setCoinBursts] = useState([]);
  const [offline, setOffline] = useState(false);
  const prev = useRef({ statuses: null, coins: null });

  const toast = useCallback((text, tone = 'info') => {
    const id = Math.random();
    setToasts((t) => [...t.slice(-3), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  const apply = useCallback((data) => {
    // In-app alerts when a pet's mood turns sad (works even without push permission).
    const statuses = Object.fromEntries(data.pets.map((p) => [p.id, { status: p.status, asleep: p.asleep, stage: p.stage.id }]));
    if (prev.current.statuses) {
      for (const p of data.pets) {
        const before = prev.current.statuses[p.id];
        if (!before) continue;
        // Being sleepy doesn't need an alert while the pet is already in bed.
        const sleepyInBed = p.asleep && (p.status === 'tired' || p.status === 'exhausted');
        if (before.status !== p.status && SAD_TEXT[p.status] && !sleepyInBed) toast(`${p.name} ${SAD_TEXT[p.status]}`, 'warn');
        if (before.asleep && !p.asleep && p.energy === 10) toast(`${p.name} woke up full of energy ☀️`, 'good');
        if (before.stage !== p.stage.id) toast(`${p.name} grew into ${p.stage.id === 'adult' ? 'an adult' : 'a young'} pet! 🎉 +25 🪙`, 'good');
      }
    }
    prev.current.statuses = statuses;

    // Little "+N" bubble next to the coin counter when coins go up.
    const coins = data.user.coins;
    if (prev.current.coins != null && coins > prev.current.coins) {
      const id = Math.random();
      setCoinBursts((b) => [...b, { id, amount: coins - prev.current.coins }]);
      setTimeout(() => setCoinBursts((b) => b.filter((x) => x.id !== id)), 1400);
    }
    prev.current.coins = coins;

    if (data.dailyBonus) toast(`Daily treat! +${data.dailyBonus} Paw Coins 🪙`, 'good');
    for (const t of data.newTrophies || []) toast(`🏆 Trophy unlocked: ${t.emoji} ${t.name} · +${t.reward} 🪙`, 'good');
    setState((s) => ({
      user: data.user,
      pets: data.pets ?? s.pets,
      inventory: data.inventory ?? s.inventory,
      loaded: true,
    }));
  }, [toast]);

  const refresh = useCallback(async () => {
    try {
      apply(await api('/state'));
      setOffline(false);
    } catch (err) {
      if (err.status === 401) onLogout();
      else if (!err.status || err.status >= 500) setOffline(true); // keep polling; the banner disappears once we're back
    }
  }, [apply, onLogout]);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, POLL_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    api('/shop').then((d) => setCatalog(d.items)).catch(() => {});
  }, []);

  /** Call the API, show errors as toasts, then refresh everything. Returns null on error. */
  const run = useCallback(async (path, body, method = 'POST') => {
    try {
      const result = await api(path, { method, body });
      await refresh();
      return result;
    } catch (err) {
      toast(err.message, 'bad');
      return null;
    }
  }, [refresh, toast]);

  const dismissToast = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const value = { ...state, catalog, toasts, coinBursts, offline, toast, dismissToast, refresh, run, logout: onLogout };
  return <GameCtx.Provider value={value}>{children}</GameCtx.Provider>;
}
