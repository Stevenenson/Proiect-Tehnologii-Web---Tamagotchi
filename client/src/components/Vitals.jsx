// Vitals: soft segmented rings (10 segments = 0–10) in the app's pastel palette,
// with hand-drawn icons in the middle that fill up with the stat level.
import { useEffect, useRef, useState } from 'react';
import { VitalIcon } from './VitalIcons.jsx';

export const VITALS = [
  { stat: 'food', label: 'Food', color: '#FFA36C', soft: '#FFE3D3' },
  { stat: 'water', label: 'Water', color: '#6EC3EE', soft: '#DDF1FC' },
  { stat: 'energy', label: 'Energy', color: '#F5C542', soft: '#FFF3C9' },
  { stat: 'hygiene', label: 'Hygiene', color: '#B79CEB', soft: '#EFE8FC' },
];
const LOW = '#E4625E';
const EMPTY = '#F3E6D8';

const HELP = {
  food: 'Drops by 1 every 2 game hours. Feed gives +3.',
  water: 'Drops by 1 every game hour. Water gives +3.',
  energy: 'Drops while awake, comes back in bed (faster at night). Low food or water drains it faster.',
  hygiene: 'Drops every 3 game hours while awake. A bath fills it up. Very dirty for too long and your pet can get sick.',
};

const level = (v) => (v <= 3 ? { text: 'Low', cls: 'chip-bad' } : v <= 6 ? { text: 'Okay', cls: 'chip-warn' } : { text: 'Great', cls: 'chip-good' });

function point(r, deg) {
  const a = (deg * Math.PI) / 180;
  return [60 + r * Math.sin(a), 60 - r * Math.cos(a)];
}
function arc(r, from, to) {
  const [x0, y0] = point(r, from);
  const [x1, y1] = point(r, to);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

/** Briefly reports how much a value just changed (+3 / −1). */
function useDelta(value) {
  const prev = useRef(value);
  const [delta, setDelta] = useState(null);
  useEffect(() => {
    if (value !== prev.current) {
      setDelta({ amount: value - prev.current, key: Date.now() });
      prev.current = value;
      const t = setTimeout(() => setDelta(null), 2200);
      return () => clearTimeout(t);
    }
  }, [value]);
  return delta;
}

function Ring({ v, value, size, thick }) {
  const color = value <= 3 ? LOW : v.color;
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className="ring-svg" aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => {
        const on = i < value;
        return (
          <path key={i} d={arc(48, i * 36 + 4, (i + 1) * 36 - 4)} strokeWidth={thick} strokeLinecap="round" fill="none"
            stroke={on ? color : EMPTY} className={on && value <= 3 ? 'ring-seg low' : 'ring-seg'} />
        );
      })}
    </svg>
  );
}

function VitalRing({ v, value }) {
  const delta = useDelta(value);
  const lv = level(value);
  return (
    <div className="vital" role="meter" aria-label={v.label} aria-valuemin={0} aria-valuemax={10} aria-valuenow={value} title={HELP[v.stat]}>
      <div className="vital-ring">
        <Ring v={v} value={value} size={100} thick={10} />
        <div className="vital-core" style={{ background: v.soft }}>
          <VitalIcon stat={v.stat} level={value} color={value <= 3 ? LOW : v.color} size={34} />
        </div>
        {delta && (
          <span key={delta.key} className={`vital-delta ${delta.amount > 0 ? 'up' : 'down'}`}>
            {delta.amount > 0 ? '+' : '−'}{Math.abs(delta.amount)}
          </span>
        )}
      </div>
      <span className="vital-label">{v.label}</span>
      <span className={`vital-text ${value <= 3 ? 'is-low' : ''}`}>{value}/10 {v.stat}</span>
      <span className={`chip ${lv.cls}`}>{lv.text}</span>
    </div>
  );
}

/** Stats block on the pet page. */
export function VitalsPanel({ pet }) {
  return (
    <div className="monitor">
      <div className="row-between">
        <h2>How {pet.name} is doing</h2>
        <span className="muted small">{pet.asleep ? 'Sleeping' : 'Updates live'}</span>
      </div>
      <div className="monitor-grid">
        {VITALS.map((v) => <VitalRing key={v.stat} v={v} value={pet[v.stat]} />)}
      </div>
    </div>
  );
}

/** Compact version for pet cards. */
export function MiniVitals({ pet }) {
  return (
    <div className="mini-vitals">
      {VITALS.map((v) => {
        const value = pet[v.stat];
        return (
          <div key={v.stat} className="mini-vital" role="meter" aria-label={v.label}
            aria-valuemin={0} aria-valuemax={10} aria-valuenow={value} title={`${value}/10 ${v.stat}. ${HELP[v.stat]}`}>
            <div className="mini-ring">
              <Ring v={v} value={value} size={46} thick={12} />
              <span className="mini-glyph">
                <VitalIcon stat={v.stat} level={value} color={value <= 3 ? LOW : v.color} size={18} />
              </span>
            </div>
            <span className={`mini-num ${value <= 3 ? 'is-low' : ''}`}>{value}/10</span>
          </div>
        );
      })}
    </div>
  );
}
