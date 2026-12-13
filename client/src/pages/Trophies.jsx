import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useGame } from '../game.jsx';
import PetAvatar, { SPECIES_LABEL } from '../components/PetAvatar.jsx';

const STAGE_EMOJI = { baby: '🍼', young: '🌱', adult: '🌳' };

export default function Trophies() {
  const { user, toast } = useGame();
  const [list, setList] = useState(null);
  const [board, setBoard] = useState(null);

  useEffect(() => {
    api('/trophies').then((r) => setList(r.trophies)).catch((e) => toast(e.message, 'bad'));
    api('/leaderboard').then(setBoard).catch((e) => toast(e.message, 'bad'));
  }, [toast, user.coins]);

  const got = list?.filter((t) => t.unlockedAt).length ?? 0;
  const Row = ({ r }) => (
    <li className={`board-row ${r.mine ? 'is-mine' : ''}`}>
      <span className={`board-rank rank-${r.rank}`}>{r.rank <= 3 ? ['🥇', '🥈', '🥉'][r.rank - 1] : r.rank}</span>
      <span className="board-pet"><PetAvatar species={r.species} stage={r.stage} accessories={r.accessories} size={40} animate={false} /></span>
      <span className="board-name">
        <strong>{r.name}</strong>
        <span className="muted small">{SPECIES_LABEL[r.species]} · {r.mine ? 'yours' : `by ${r.owner}`}</span>
      </span>
      <span className="board-age">{STAGE_EMOJI[r.stage]} {r.age} {r.age === 1 ? 'day' : 'days'}</span>
    </li>
  );

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Trophies</h1>
          <p className="muted">Each trophy pays Paw Coins once. {list && <><strong>{got} of {list.length}</strong> unlocked.</>}</p>
        </div>
      </div>
      <div className="trophy-layout">
        <div className="trophy-grid">
          {!list ? <p className="muted">Loading…</p> : list.map((t) => (
            <div key={t.id} className={`card trophy ${t.unlockedAt ? 'is-unlocked' : ''}`}>
              <span className="trophy-emoji" aria-hidden="true">{t.unlockedAt ? t.emoji : '🔒'}</span>
              <strong>{t.name}</strong>
              <span className="muted small">{t.description}</span>
              <span className={`chip ${t.unlockedAt ? 'chip-good' : 'chip-soft'}`}>
                {t.unlockedAt ? `Unlocked · +${t.reward} 🪙` : `+${t.reward} 🪙`}
              </span>
            </div>
          ))}
        </div>
        <div className="card board">
          <div className="row-between"><h2>Oldest pets</h2><span className="muted small">{board?.totalPets ?? 0} pets in total</span></div>
          <p className="muted small">Pets only grow older while they’re fed, watered and healthy, so the oldest pets have the most caring owners.</p>
          {!board ? <p className="muted">Loading…</p> : (
            <ol className="board-list">
              {board.top.map((r) => <Row key={`${r.rank}`} r={r} />)}
              {board.myBest && <><li className="board-gap" aria-hidden="true">⋯</li><Row r={board.myBest} /></>}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
