// Public page a friend opens from a visit link: watch the pet and send a heart. No login needed.
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api.js';
import PetAvatar, { SPECIES_LABEL } from '../components/PetAvatar.jsx';
import Scene from '../components/Scene.jsx';

const FEELING = {
  happy: 'is feeling pawsome', hungry: 'is a little hungry', thirsty: 'is a little thirsty', tired: 'is getting sleepy',
  exhausted: 'is very tired', dirty: 'is a bit muddy', sick: 'is feeling under the weather',
};

export default function Visit() {
  const { token } = useParams();
  const [pet, setPet] = useState(null);
  const [error, setError] = useState(null);
  const [note, setNote] = useState(null);
  const [hearts, setHearts] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = () => api(`/visit/${token}`).then((r) => alive && setPet(r.pet)).catch((e) => alive && setError(e.message));
    load();
    const t = setInterval(load, 4000);
    return () => { alive = false; clearInterval(t); };
  }, [token]);

  const heart = async () => {
    const id = Math.random();
    setHearts((h) => [...h, id]);
    setTimeout(() => setHearts((h) => h.filter((x) => x !== id)), 1200);
    setBusy(true);
    try {
      const r = await api(`/visit/${token}/heart`, { method: 'POST' });
      setPet(r.pet);
      setNote(`${r.pet.name} got your heart! 💕`);
    } catch (e) {
      setNote(e.message);
    }
    setBusy(false);
  };

  return (
    <div className="login-page">
      <div className="card login-card public-card visit-card">
        <p className="logo visit-logo"><span className="logo-paw">🐾</span> Pawsome Pals</p>
        {error ? (
          <>
            <h1>This visit link doesn’t work</h1>
            <p className="muted">The owner may have turned it off.</p>
          </>
        ) : !pet ? <p className="muted">Knocking on the door…</p> : (
          <>
            <div className="scene-frame visit-scene">
              <Scene id={pet.scene} night={pet.night} />
              <button className="stage-pet" onClick={heart} disabled={busy} aria-label={`Send ${pet.name} a heart`}>
                <PetAvatar species={pet.species} mood={pet.status} asleep={pet.asleep} bed={pet.bed} accessories={pet.accessories}
                  stage={pet.stage.id} toy={pet.asleep ? null : pet.activeToy} size={230} />
                {hearts.map((h) => <span key={h} className="pop">💕</span>)}
              </button>
            </div>
            <h1>{pet.name}</h1>
            <p className="muted">
              {pet.owner}’s {SPECIES_LABEL[pet.species].toLowerCase()} · {pet.stage.label} · {pet.age} {pet.age === 1 ? 'day' : 'days'} old
            </p>
            <p className="mood-msg">{pet.name} {pet.asleep ? 'is fast asleep 💤' : FEELING[pet.status] || 'says hi'}.</p>
            <button className="btn btn-primary" onClick={heart} disabled={busy}>💕 Send a heart · {pet.hearts}</button>
            {note && <p className="small muted" aria-live="polite">{note}</p>}
          </>
        )}
        <a className="small-link" href="/">Adopt your own pet →</a>
      </div>
    </div>
  );
}
