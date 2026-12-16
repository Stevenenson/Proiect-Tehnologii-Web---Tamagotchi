import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useGame } from '../game.jsx';
import PetAvatar, { SPECIES_LABEL } from '../components/PetAvatar.jsx';
import Scene from '../components/Scene.jsx';
import { MiniVitals } from '../components/Vitals.jsx';
import { VitalIcon, BedIcon, SunIcon } from '../components/VitalIcons.jsx';
import AdoptModal from '../components/AdoptModal.jsx';

export const STATUS_CHIP = {
  happy: { text: 'Happy', cls: 'chip-good' },
  hungry: { text: 'Hungry', cls: 'chip-warn' },
  thirsty: { text: 'Thirsty', cls: 'chip-warn' },
  tired: { text: 'Sleepy', cls: 'chip-warn' },
  exhausted: { text: 'Exhausted', cls: 'chip-bad' },
  dirty: { text: 'Muddy', cls: 'chip-warn' },
  sick: { text: 'Sick 🤒', cls: 'chip-bad' },
  sleeping: { text: 'Sleeping 💤', cls: 'chip-sleep' },
};

/** Small one-tap care buttons on each pet card. */
function QuickActions({ pet }) {
  const { run } = useGame();
  const [busy, setBusy] = useState(false);
  const go = (action) => async () => {
    setBusy(true);
    await run(`/pets/${pet.id}/${action}`);
    setBusy(false);
  };
  const bedAction = pet.asleep ? 'wake' : 'sleep';
  return (
    <div className="quick">
      <button className="quick-btn q-feed" onClick={go('feed')} disabled={busy} aria-label={`Feed ${pet.name}`} title="Feed"><VitalIcon stat="food" level={10} color="#FFA36C" size={20} /></button>
      <button className="quick-btn q-water" onClick={go('water')} disabled={busy} aria-label={`Give ${pet.name} water`} title="Water"><VitalIcon stat="water" level={10} color="#6EC3EE" size={20} /></button>
      <button className="quick-btn q-bed" onClick={go(bedAction)} disabled={busy || (!pet.asleep && pet.energy >= 10)}
        aria-label={pet.asleep ? `Wake ${pet.name} up` : `Put ${pet.name} to bed`} title={pet.asleep ? 'Wake up' : 'Put to bed'}>
        {pet.asleep ? <SunIcon size={20} /> : <BedIcon size={20} />}
      </button>
    </div>
  );
}

export default function PetList() {
  const { user, pets, run } = useGame();
  const [adopting, setAdopting] = useState(false);
  const navigate = useNavigate();

  const adopt = async (body) => {
    const res = await run('/pets', body);
    if (res) navigate(`/pet/${res.pet.id}`);
    return !!res;
  };

  // A sleepy pet that's already in bed is being taken care of.
  const needCare = pets.filter((p) => p.status !== 'happy' && !(p.asleep && (p.status === 'tired' || p.status === 'exhausted'))).length;

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Hi, {user.username}!</h1>
          <p className="muted">
            {pets.length === 0
              ? 'Your home is quiet. Time to adopt your first friend?'
              : needCare === 0
                ? 'Everyone is happy and cozy right now.'
                : `${needCare} ${needCare === 1 ? 'pet needs' : 'pets need'} a little love.`}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setAdopting(true)}>+ Adopt a pet</button>
      </div>

      {pets.length === 0 ? (
        <button className="empty card" onClick={() => setAdopting(true)}>
          <PetAvatar species="hamster" mood="joy" size={150} />
          <strong>Adopt your first pet</strong>
          <span className="muted">Cats, puppies, bunnies, hamsters and pandas are waiting.</span>
        </button>
      ) : (
        <div className="pet-grid">
          {pets.map((p) => {
            const chip = p.asleep ? STATUS_CHIP.sleeping : STATUS_CHIP[p.status];
            return (
              // The whole card is clickable through the name link's stretched overlay; the quick buttons sit above it.
              <article key={p.id} className={`card pet-card status-${p.status}`}>
                <div className="pet-card-top">
                  <span className={`chip ${chip.cls}`}>{chip.text}</span>
                  <span className="pet-card-chips">
                    {p.speed > 1 && <span className="chip chip-speed">{p.speed}x</span>}
                    <span className={`chip ${p.night ? 'chip-night' : 'chip-day'}`}>{p.night ? '🌙' : '☀️'} {String(p.hour).padStart(2, '0')}:00</span>
                  </span>
                </div>
                <div className="pet-card-avatar scene-frame">
                  <Scene id={p.scene} night={p.night} />
                  <PetAvatar species={p.species} mood={p.status} asleep={p.asleep}
                    bed={p.upgrades.includes('cozy_bed') ? 'cozy' : 'basic'} accessories={p.accessories}
                    bowl={p.upgrades.includes('auto_bowl') ? (p.bowlOn ? 'on' : 'off') : null} size={150}
                    stage={p.stage.id} muddy={p.hygiene <= 3} toy={p.asleep ? null : p.activeToy} />
                </div>
                <h3><Link to={`/pet/${p.id}`} className="pet-card-link">{p.name}</Link></h3>
                <p className="muted small">{SPECIES_LABEL[p.species]} · {p.stage.label} · {p.age} {p.age === 1 ? 'day' : 'days'} old</p>
                <MiniVitals pet={p} />
                <QuickActions pet={p} />
              </article>
            );
          })}
        </div>
      )}
      {adopting && <AdoptModal onClose={() => setAdopting(false)} onAdopt={adopt} />}
    </section>
  );
}
