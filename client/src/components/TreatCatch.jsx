// "Treat Catch" mini-game: move your pet left and right to catch falling treats in 20 seconds.
// Coordinates are percentages of the play field, so it works at any size (mouse, touch or arrow keys).
import { memo, useEffect, useRef, useState } from 'react';
import { useGame } from '../game.jsx';
import PetAvatar from './PetAvatar.jsx';
import Modal from './Modal.jsx';

const GOOD = ['🍖', '🍪', '🦴', '🥕', '🧀'];
const BAD = '🌶️';
const CATCH_Y = [78, 92];
const REACH = 10;
// The pet drawing never changes during a game, so it is not redrawn on every frame.
const GamePet = memo(PetAvatar);

export default function TreatCatch({ pet, onClose }) {
  const { run } = useGame();
  const [phase, setPhase] = useState('intro'); // intro | playing | sending | done
  const [result, setResult] = useState(null);
  const [, frame] = useState(0);
  const g = useRef(null);
  const fieldRef = useRef(null);
  const gameId = useRef(null);
  const SECONDS = 20;

  const start = async () => {
    const res = await run(`/pets/${pet.id}/game/start`);
    if (!res) return;
    gameId.current = res.gameId;
    g.current = { x: 50, items: [], score: 0, oops: 0, left: res.seconds * 1000, spawn: 0, pops: [], keys: {} };
    setPhase('playing');
  };

  // Game loop
  useEffect(() => {
    if (phase !== 'playing') return undefined;
    let raf;
    let last = performance.now();
    let nextId = 0;
    const step = (now) => {
      const s = g.current;
      const dt = Math.min(50, now - last);
      last = now;
      s.left -= dt;
      if (s.keys.ArrowLeft) s.x = Math.max(6, s.x - dt * 0.07);
      if (s.keys.ArrowRight) s.x = Math.min(94, s.x + dt * 0.07);
      s.spawn -= dt;
      if (s.spawn <= 0) {
        const bad = Math.random() < 0.15;
        s.items.push({ id: nextId++, x: 6 + Math.random() * 88, y: -6, v: 0.03 + Math.random() * 0.025 + (SECONDS * 1000 - s.left) / 900000, emoji: bad ? BAD : GOOD[Math.floor(Math.random() * GOOD.length)], bad });
        s.spawn = 380 + Math.random() * 260;
      }
      for (const it of s.items) it.y += it.v * dt;
      s.items = s.items.filter((it) => {
        if (it.y >= CATCH_Y[0] && it.y <= CATCH_Y[1] && Math.abs(it.x - s.x) < REACH) {
          if (it.bad) { s.score = Math.max(0, s.score - 2); s.oops += 1; } else s.score += 1;
          s.pops.push({ id: it.id, x: it.x, text: it.bad ? '−2 🥵' : '+1', at: now });
          return false;
        }
        return it.y < 104;
      });
      s.pops = s.pops.filter((p) => now - p.at < 700);
      if (s.left <= 0) {
        setPhase('sending');
        return;
      }
      frame((n) => n + 1);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const down = (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { g.current.keys[e.key] = true; e.preventDefault(); } };
    const up = (e) => { g.current.keys[e.key] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [phase]);

  // Send the score when time is up
  useEffect(() => {
    if (phase !== 'sending') return;
    run(`/pets/${pet.id}/game/finish`, { gameId: gameId.current, score: g.current.score }).then((res) => {
      setResult(res || { score: g.current.score, earned: 0, food: 0, failed: true });
      setPhase('done');
    });
  }, [phase, pet.id, run]);

  const move = (e) => {
    if (phase !== 'playing' || !fieldRef.current) return;
    const r = fieldRef.current.getBoundingClientRect();
    g.current.x = Math.max(6, Math.min(94, ((e.clientX - r.left) / r.width) * 100));
  };

  const s = g.current;
  return (
    // Closing mid-game simply abandons it: nothing is charged, the server only counts finished games.
    <Modal title={`Treat Catch with ${pet.name}`} onClose={onClose} canClose={phase !== 'sending'} className="game-modal">
        {phase === 'playing' && (
          <div className="game-hud">
            <span className="chip chip-soft" aria-live="off">⏱ {Math.ceil(s.left / 1000)}s · 🍪 {s.score}</span>
            <button className="btn btn-ghost btn-small" onClick={onClose}>✕ Stop game</button>
          </div>
        )}

        {phase === 'intro' && (
          <div className="game-intro">
            <PetAvatar species={pet.species} mood="joy" stage={pet.stage.id} accessories={pet.accessories} size={120} />
            <p>Move {pet.name} left and right to catch falling treats. You have <strong>{SECONDS} seconds</strong>.</p>
            <ul className="muted small">
              <li>🍖 🍪 🦴 = +1 treat · 🌶️ = −2, dodge it!</li>
              <li>Every 2 treats = 1 🪙 (up to 12), every 5 treats = +1 food</li>
              <li>Playing costs 2 energy and makes {pet.name} a bit messy (−1 hygiene)</li>
              <li>Mouse, finger or ← → keys</li>
            </ul>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={onClose}>Not now</button>
              <button className="btn btn-primary" onClick={start}>Start game</button>
            </div>
          </div>
        )}

        {(phase === 'playing' || phase === 'sending') && s && (
          <div className="game-field scene-frame" ref={fieldRef} onPointerMove={move} onPointerDown={move}
            role="img" aria-label={`Treat Catch: use the left and right arrow keys or drag to move ${pet.name}. ${s.score} treats caught.`}>
            {s.items.map((it) => (
              <span key={it.id} className="game-item" style={{ left: `${it.x}%`, top: `${it.y}%` }}>{it.emoji}</span>
            ))}
            {s.pops.map((p) => <span key={p.id} className="game-pop" style={{ left: `${p.x}%` }}>{p.text}</span>)}
            <span className="game-pet" style={{ left: `${s.x}%` }}>
              <GamePet species={pet.species} mood="joy" stage={pet.stage.id} accessories={pet.accessories} size={84} animate={false} />
            </span>
            <span className="game-time" style={{ width: `${(Math.max(0, s.left) / (SECONDS * 1000)) * 100}%` }} />
          </div>
        )}

        {phase === 'done' && result && (
          <div className="game-intro">
            <div className="game-score">{result.score}<span>treats</span></div>
            <p>
              {result.failed ? 'Couldn’t save the score this time.' : (
                <>You earned <strong>{result.earned} 🪙</strong>{result.food ? <> and {pet.name} snacked <strong>+{result.food} food</strong></> : null}!</>
              )}
            </p>
            <p className="muted small">{pet.name} needs a 2 minute break before the next game.</p>
            <div className="modal-actions"><button className="btn btn-primary" onClick={onClose}>Done</button></div>
          </div>
        )}
    </Modal>
  );
}
