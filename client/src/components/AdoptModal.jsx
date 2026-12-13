import { useState } from 'react';
import PetAvatar, { SPECIES_LABEL } from './PetAvatar.jsx';

const NAMES = ['Mochi', 'Biscuit', 'Peanut', 'Luna', 'Pumpkin', 'Waffles', 'Clover', 'Noodle', 'Maple', 'Pickles', 'Bean', 'Sushi', 'Toffee', 'Pepper', 'Olive'];
const randomName = () => NAMES[Math.floor(Math.random() * NAMES.length)];

export default function AdoptModal({ onClose, onAdopt }) {
  const [species, setSpecies] = useState('cat');
  const [name, setName] = useState(randomName);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const ok = await onAdopt({ name: name.trim(), species });
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal card" onSubmit={submit} aria-label="Adopt a pet">
        <h2>Adopt a new friend</h2>
        <p className="muted">Pick a buddy and give them a name.</p>
        <div className="species-grid">
          {Object.keys(SPECIES_LABEL).map((s) => (
            <button type="button" key={s} className={`species-option ${species === s ? 'is-active' : ''}`}
              onClick={() => setSpecies(s)} aria-pressed={species === s}>
              <PetAvatar species={s} mood={species === s ? 'joy' : 'happy'} size={76} animate={false} />
              <span>{SPECIES_LABEL[s]}</span>
            </button>
          ))}
        </div>
        <label className="field">
          <span>Name</span>
          <div className="field-row">
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} required autoFocus />
            <button type="button" className="btn btn-ghost" onClick={() => setName(randomName())} title="Random name">🎲</button>
          </div>
        </label>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy || !name.trim()}>Adopt {name.trim() || 'pet'} 🐾</button>
        </div>
      </form>
    </div>
  );
}
