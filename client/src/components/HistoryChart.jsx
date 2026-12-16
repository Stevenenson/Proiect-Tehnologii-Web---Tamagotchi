// Line chart of the pet's stats over the last game hours, with a hover crosshair and a table view.
import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api.js';

// Validated categorical order (CVD-safe); labels sit at the line ends because two of them are light on white.
const SERIES = [
  { key: 'food', label: 'Food', color: '#E8743B' },
  { key: 'water', label: 'Water', color: '#2F9FD8' },
  { key: 'energy', label: 'Energy', color: '#C99A06' },
  { key: 'hygiene', label: 'Hygiene', color: '#8E6BD8' },
];
// The SVG is drawn at its real pixel width (measured), so 11 px text stays 11 px on every screen.
const H = 220;
const PAD = { l: 28, r: 84, t: 14, b: 28 };
const hh = (h) => `${String(h).padStart(2, '0')}:00`;

export default function HistoryChart({ pet }) {
  const [rows, setRows] = useState(null);
  const [hidden, setHidden] = useState({});
  const [hover, setHover] = useState(null);
  const [table, setTable] = useState(false);
  const svgRef = useRef(null);
  const boxRef = useRef(null);
  const [W, setW] = useState(520);
  useEffect(() => {
    if (!boxRef.current || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([entry]) => setW(Math.max(280, Math.round(entry.contentRect.width))));
    ro.observe(boxRef.current);
    return () => ro.disconnect();
  }, [table, rows === null]);

  useEffect(() => {
    let alive = true;
    const load = () => api(`/pets/${pet.id}/history`).then((r) => alive && setRows(r.history)).catch(() => {});
    load();
    const t = setInterval(load, 6000);
    return () => { alive = false; clearInterval(t); };
  }, [pet.id]);

  const data = useMemo(() => {
    if (!rows) return [];
    // Always end with "now" so the chart is never empty.
    const now = { tick: (rows.at(-1)?.tick ?? 0) + 0.5, hour: pet.hour, food: pet.food, water: pet.water, energy: pet.energy, hygiene: pet.hygiene, now: true };
    return [...rows, now];
  }, [rows, pet.hour, pet.food, pet.water, pet.energy, pet.hygiene]);

  if (!rows) return <p className="muted small">Loading…</p>;

  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const x0 = data[0]?.tick ?? 0;
  const span = Math.max(1, (data.at(-1)?.tick ?? 1) - x0);
  const X = (t) => PAD.l + ((t - x0) / span) * iw;
  const Y = (v) => PAD.t + ih - (v / 10) * ih;
  const visible = SERIES.filter((s) => !hidden[s.key]);

  // Spread end labels so they don't overlap.
  const ends = visible.map((s) => ({ ...s, y: Y(data.at(-1)[s.key]) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 15) ends[i].y = ends[i - 1].y + 15;

  const onMove = (e) => {
    const r = svgRef.current.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    let best = 0;
    data.forEach((d, i) => { if (Math.abs(X(d.tick) - px) < Math.abs(X(data[best].tick) - px)) best = i; });
    setHover(best);
  };
  const hv = hover != null ? data[hover] : null;
  const maxTicks = Math.max(2, Math.floor(iw / 56));
  const ticks = data.filter((d, i) => !d.now && (i % Math.ceil(data.length / maxTicks) === 0));

  return (
    <div className="history">
      <div className="legend" role="group" aria-label="Show or hide lines">
        {SERIES.map((s) => (
          <button key={s.key} className={`legend-item ${hidden[s.key] ? 'is-off' : ''}`} aria-pressed={!hidden[s.key]}
            onClick={() => setHidden((h) => ({ ...h, [s.key]: !h[s.key] }))}>
            <span className="legend-swatch" style={{ background: s.color }} />{s.label}
          </button>
        ))}
        <button className="link-btn legend-table" onClick={() => setTable((t) => !t)}>{table ? 'Show chart' : 'Show table'}</button>
      </div>

      {table ? (
        <div className="history-table-wrap">
          <table className="history-table">
            <thead><tr><th>Time</th>{SERIES.map((s) => <th key={s.key}>{s.label}</th>)}</tr></thead>
            <tbody>
              {[...data].reverse().map((d) => (
                <tr key={d.tick}><td>{d.now ? 'Now' : hh(d.hour)}</td>{SERIES.map((s) => <td key={s.key}>{d[s.key]}/10</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="history-plot" ref={boxRef}>
          <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="history-svg" role="img"
            aria-label={`${pet.name}'s stats over the last ${data.length - 1} game hours`}
            onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
            {[0, 5, 10].map((v) => (
              <g key={v}>
                <line x1={PAD.l} x2={W - PAD.r} y1={Y(v)} y2={Y(v)} className="grid-line" />
                <text x={PAD.l - 6} y={Y(v) + 4} className="axis-text" textAnchor="end">{v}</text>
              </g>
            ))}
            <line x1={PAD.l} x2={W - PAD.r} y1={Y(3)} y2={Y(3)} className="threshold-line" />
            <text x={W - PAD.r} y={Y(3) - 4} className="axis-text" textAnchor="end">low</text>
            {ticks.map((d) => <text key={d.tick} x={X(d.tick)} y={H - 6} className="axis-text" textAnchor="middle">{hh(d.hour)}</text>)}
            {visible.map((s) => (
              <polyline key={s.key} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"
                points={data.map((d) => `${X(d.tick).toFixed(1)},${Y(d[s.key]).toFixed(1)}`).join(' ')} />
            ))}
            {ends.map((s) => (
              <g key={s.key}>
                <circle cx={X(data.at(-1).tick)} cy={Y(data.at(-1)[s.key])} r="4" fill={s.color} stroke="#fff" strokeWidth="2" />
                <text x={W - PAD.r + 8} y={s.y + 4} className="end-label">{s.label} {data.at(-1)[s.key]}</text>
              </g>
            ))}
            {hv && (
              <g pointerEvents="none">
                <line x1={X(hv.tick)} x2={X(hv.tick)} y1={PAD.t} y2={PAD.t + ih} className="crosshair" />
                {visible.map((s) => <circle key={s.key} cx={X(hv.tick)} cy={Y(hv[s.key])} r="4.5" fill={s.color} stroke="#fff" strokeWidth="2" />)}
              </g>
            )}
            <rect x={PAD.l} y={PAD.t} width={iw} height={ih} fill="transparent" />
          </svg>
          {hv && (
            <div className="chart-tip" style={{ left: `${(X(hv.tick) / W) * 100}%` }}>
              <strong>{hv.now ? 'Now' : hh(hv.hour)}</strong>
              {visible.map((s) => (
                <span key={s.key}><i style={{ background: s.color }} />{s.label}<b>{hv[s.key]}/10</b></span>
              ))}
            </div>
          )}
        </div>
      )}
      {rows.length === 0 && <p className="muted small">The chart fills in as game hours pass. Try a faster time speed!</p>}
    </div>
  );
}
