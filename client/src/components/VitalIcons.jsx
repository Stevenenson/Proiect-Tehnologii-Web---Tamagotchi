// Custom line icons for the pet's vitals. Each one "fills up" like a liquid
// according to the stat level (0–10), so the icon itself is a tiny gauge.
import { useId } from 'react';

const SHAPES = {
  // Pet bowl with a bone
  food: {
    outline: (
      <>
        <path d="M3 13h18l-1.7 5.3A2.6 2.6 0 0 1 16.8 20H7.2a2.6 2.6 0 0 1-2.5-1.7L3 13z" />
        <g fill="#FFFDF8">
          <circle cx="7.6" cy="7.9" r="1.3" /><circle cx="7.6" cy="9.7" r="1.3" />
          <circle cx="16.4" cy="7.9" r="1.3" /><circle cx="16.4" cy="9.7" r="1.3" />
          <rect x="7.6" y="7.6" width="8.8" height="2.4" rx="1.2" />
        </g>
      </>
    ),
    clip: <path d="M3 13h18l-1.7 5.3A2.6 2.6 0 0 1 16.8 20H7.2a2.6 2.6 0 0 1-2.5-1.7L3 13z" />,
    range: [13, 20],
  },
  // Droplet
  water: {
    outline: <path d="M12 2.8s-6.6 7.3-6.6 11.7a6.6 6.6 0 0 0 13.2 0C18.6 10.1 12 2.8 12 2.8z" />,
    clip: <path d="M12 2.8s-6.6 7.3-6.6 11.7a6.6 6.6 0 0 0 13.2 0C18.6 10.1 12 2.8 12 2.8z" />,
    range: [3, 21.1],
  },
  // Lightning bolt
  energy: {
    outline: <path d="M13.2 2.2 4.6 13.4h6.3l-1 8.4 9.5-11.9h-6.4l.2-7.7z" />,
    clip: <path d="M13.2 2.2 4.6 13.4h6.3l-1 8.4 9.5-11.9h-6.4l.2-7.7z" />,
    range: [2.2, 21.8],
  },
  // Soap bubble with a little shine
  hygiene: {
    outline: (
      <>
        <circle cx="11" cy="13" r="7.6" />
        <circle cx="18.6" cy="5.4" r="2.6" />
        <path d="M7.4 10.6a4.4 4.4 0 0 1 3-2.6" stroke="#FFFDF8" />
      </>
    ),
    clip: <circle cx="11" cy="13" r="7.6" />,
    range: [5.4, 20.6],
  },
};

/**
 * @param stat   food | water | energy | hygiene
 * @param level  0–10 fill level (omit for a plain outline icon)
 * @param color  fill colour (any CSS colour, can be a var())
 */
export function VitalIcon({ stat, level = null, color = 'currentColor', size = 24, strokeWidth = 2, className = '' }) {
  const id = useId().replace(/:/g, '');
  const s = SHAPES[stat];
  const [top, bottom] = s.range;
  // The sliding wave only reads on the big rings; on small or full icons it is invisible but still costs a repaint every frame.
  const wavy = size >= 30 && level != null && level < 10;
  const fillY = level == null ? bottom : bottom - ((bottom - top) * Math.max(0, Math.min(10, level))) / 10;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={`vital-icon ${className}`} aria-hidden="true"
      fill="none" stroke="#5B4636" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {level != null && (
        <>
          <defs><clipPath id={`clip-${id}`}>{s.clip}</clipPath></defs>
          <g clipPath={`url(#clip-${id})`} stroke="none">
            {/* wavy liquid surface, gently sliding */}
            <path className={wavy ? 'vital-liquid' : undefined} fill={color}
              d={`M-12 ${fillY} q3 -1.4 6 0 t6 0 t6 0 t6 0 t6 0 t6 0 t6 0 V26 H-12 Z`} />
          </g>
        </>
      )}
      {s.outline}
    </svg>
  );
}

export function BedIcon({ size = 24, strokeWidth = 2 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="#5B4636" strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="vital-icon">
      <path d="M11 15V9h7a3 3 0 0 1 3 3v3z" fill="#C9B8F0" /><circle cx="7" cy="11.5" r="2.2" fill="#FFFDF8" />
      <path d="M3 19V6" /><path d="M3 15h18v4" />
    </svg>
  );
}

export function SunIcon({ size = 24, strokeWidth = 2 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="#5B4636" strokeWidth={strokeWidth}
      strokeLinecap="round" aria-hidden="true" className="vital-icon">
      <circle cx="12" cy="12" r="4" fill="#FFD86B" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <path key={a} d="M12 2.5v2.2" transform={`rotate(${a} 12 12)`} />
      ))}
    </svg>
  );
}
