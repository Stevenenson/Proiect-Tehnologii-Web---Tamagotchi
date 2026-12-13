const SPEEDS = [1, 2, 5, 10];

export default function SpeedControl({ speed, onChange }) {
  return (
    <div className="speed" role="radiogroup" aria-label="Time speed">
      {SPEEDS.map((s) => (
        <button key={s} role="radio" aria-checked={speed === s}
          className={`speed-btn ${speed === s ? 'is-active' : ''}`} onClick={() => onChange(s)}>
          {s}x
        </button>
      ))}
    </div>
  );
}
