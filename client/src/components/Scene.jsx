// Places where a pet can live. Soft pastel backdrops without outlines so the pet stays the star.
// Drawn in a 400×300 box; the ground line is around y=225 where the pet stands.

export const SCENE_INFO = {
  home: { name: 'Cozy Room', emoji: '🏠' },
  meadow: { name: 'Sunny Meadow', emoji: '🌼' },
  beach: { name: 'Beach Day', emoji: '🏖️' },
  snow: { name: 'Snowy Hills', emoji: '❄️' },
  night: { name: 'Starry Night', emoji: '🌙' },
  candy: { name: 'Candy Land', emoji: '🍭' },
};

const Cloud = ({ x, y, s = 1, fill = '#fff', className = 'drift' }) => (
  <g className={className}>
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
      <ellipse cx="0" cy="0" rx="30" ry="14" /><ellipse cx="22" cy="-8" rx="20" ry="15" /><ellipse cx="-18" cy="-4" rx="16" ry="11" />
    </g>
  </g>
);

function Home() {
  return (
    <>
      <rect width="400" height="300" fill="#FCE9DA" />
      {Array.from({ length: 8 }, (_, r) => Array.from({ length: 11 }, (_, c) => (
        <circle key={`${r}-${c}`} cx={c * 40 + (r % 2) * 20} cy={r * 30 + 12} r="2.5" fill="#F6D7C0" />
      )))}
      <rect x="250" y="40" width="110" height="105" rx="14" fill="#FFFFFF" />
      <rect x="258" y="48" width="94" height="89" rx="9" fill="#CDEBFB" />
      <ellipse cx="290" cy="120" rx="40" ry="14" fill="#BFE6B0" />
      <rect x="302" y="48" width="6" height="89" fill="#FFFFFF" /><rect x="258" y="89" width="94" height="6" fill="#FFFFFF" />
      <rect x="40" y="60" width="62" height="52" rx="8" fill="#FFFFFF" />
      <rect x="47" y="67" width="48" height="38" rx="5" fill="#FFE3D3" />
      <g fill="#F2895A" opacity="0.7" transform="translate(71 88)">
        <ellipse cx="0" cy="4" rx="7" ry="6" /><ellipse cx="-8" cy="-5" rx="3" ry="3.6" /><ellipse cx="8" cy="-5" rx="3" ry="3.6" /><ellipse cx="-3" cy="-10" rx="3" ry="3.6" /><ellipse cx="3" cy="-10" rx="3" ry="3.6" />
      </g>
      <rect y="215" width="400" height="85" fill="#EBC9A6" />
      {[0, 1, 2].map((i) => <rect key={i} y={232 + i * 24} width="400" height="2" fill="#DDB48D" />)}
      <ellipse cx="200" cy="262" rx="140" ry="24" fill="#F7B7C5" opacity="0.75" />
      <ellipse cx="200" cy="262" rx="112" ry="17" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" opacity="0.8" />
    </>
  );
}

function Meadow() {
  return (
    <>
      <defs><linearGradient id="sky-meadow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#BDE6FA" /><stop offset="1" stopColor="#EAF8FD" /></linearGradient></defs>
      <rect width="400" height="300" fill="url(#sky-meadow)" />
      <circle cx="330" cy="58" r="30" fill="#FFE38A" /><circle cx="330" cy="58" r="42" fill="#FFE38A" opacity="0.3" />
      <Cloud x={80} y={60} /><Cloud x={220} y={40} s={0.8} />
      <path d="M0 200 Q90 150 190 190 T400 175 V300 H0 Z" fill="#C3EAB1" />
      <path d="M0 230 Q120 195 230 222 T400 215 V300 H0 Z" fill="#A6DD8F" />
      {[[40, 250, '#F7A6B8'], [90, 270, '#FFE38A'], [320, 255, '#F7A6B8'], [360, 275, '#FFFFFF'], [150, 285, '#FFFFFF'], [270, 282, '#FFE38A']].map(([x, y, c]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={4 * Math.cos((a * Math.PI) / 180)} cy={4 * Math.sin((a * Math.PI) / 180)} r="3.5" fill={c} />)}
          <circle r="2.2" fill="#F5C542" />
        </g>
      ))}
    </>
  );
}

function Beach() {
  return (
    <>
      <defs><linearGradient id="sky-beach" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#C6EBFC" /><stop offset="1" stopColor="#FFF2DE" /></linearGradient></defs>
      <rect width="400" height="300" fill="url(#sky-beach)" />
      <circle cx="300" cy="120" r="34" fill="#FFD27A" opacity="0.9" />
      <Cloud x={90} y={55} s={0.9} />
      <rect y="150" width="400" height="70" fill="#7FCDEE" />
      <rect y="150" width="400" height="10" fill="#A6DDF4" />
      <g className="waves">
        {[0, 1].map((r) => (
          <path key={r} d={`M-40 ${178 + r * 18} q20 -7 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0`}
            fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
        ))}
      </g>
      <path d="M0 212 Q100 200 200 210 T400 205 V300 H0 Z" fill="#F8E1B5" />
      <g transform="translate(60 160)">
        <rect x="-2" y="0" width="4" height="80" rx="2" fill="#D9A87A" />
        <path d="M-45 10 Q0 -40 45 10 Z" fill="#F7A6B8" />
        <path d="M-15 10 Q0 -38 15 10 Z" fill="#FFFFFF" />
      </g>
      <g transform="translate(340 260) rotate(15)" fill="#FFB38A">
        {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-8" rx="4" ry="9" transform={`rotate(${a})`} />)}
      </g>
      <ellipse cx="300" cy="282" rx="8" ry="5" fill="#FFFFFF" opacity="0.8" />
    </>
  );
}

function Snow() {
  return (
    <>
      <defs><linearGradient id="sky-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#D5E7F8" /><stop offset="1" stopColor="#F4F8FD" /></linearGradient></defs>
      <rect width="400" height="300" fill="url(#sky-snow)" />
      <path d="M0 190 Q100 140 200 180 T400 165 V300 H0 Z" fill="#E6EFF9" />
      {[[50, 200, 1], [330, 190, 1.2], [370, 210, 0.8]].map(([x, y, s]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <rect x="-3" y="0" width="6" height="14" fill="#C9A27C" />
          <path d="M0 -60 L-24 0 H24 Z" fill="#8CC7A8" /><path d="M0 -60 L-12 -30 H12 Z" fill="#FFFFFF" />
        </g>
      ))}
      <path d="M0 225 Q120 205 240 222 T400 218 V300 H0 Z" fill="#FFFFFF" />
      <g className="snowfall" fill="#FFFFFF">
        {Array.from({ length: 26 }, (_, i) => (
          <circle key={i} className="flake" cx={(i * 53) % 400} cy={(i * 37) % 220} r={1.5 + (i % 3)}
            style={{ animationDelay: `${-(i % 7) * 0.9}s`, animationDuration: `${5 + (i % 4)}s` }} />
        ))}
      </g>
    </>
  );
}

function Night() {
  return (
    <>
      <defs><linearGradient id="sky-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5A4E95" /><stop offset="1" stopColor="#9C8BD0" /></linearGradient></defs>
      <rect width="400" height="300" fill="url(#sky-night)" />
      {Array.from({ length: 22 }, (_, i) => (
        <circle key={i} className="twinkle" cx={(i * 71) % 390 + 5} cy={(i * 29) % 150 + 10} r={i % 4 === 0 ? 2.4 : 1.4} fill="#FFF7D6"
          style={{ animationDelay: `${(i % 5) * 0.4}s` }} />
      ))}
      <circle cx="320" cy="62" r="28" fill="#FFF3C4" />
      <circle cx="310" cy="54" r="5" fill="#F2E3A6" /><circle cx="328" cy="72" r="3.5" fill="#F2E3A6" />
      <path d="M0 205 Q110 165 210 200 T400 190 V300 H0 Z" fill="#7C6CB8" />
      <path d="M0 232 Q130 205 250 228 T400 222 V300 H0 Z" fill="#6A5BA6" />
      {[[90, 240], [300, 250], [200, 275]].map(([x, y], i) => (
        <circle key={x} className="twinkle" cx={x} cy={y} r="2.5" fill="#FFE38A" style={{ animationDelay: `${i * 0.7}s` }} />
      ))}
    </>
  );
}

function Candy() {
  return (
    <>
      <defs><linearGradient id="sky-candy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFD3E6" /><stop offset="1" stopColor="#FFF1F7" /></linearGradient></defs>
      <rect width="400" height="300" fill="url(#sky-candy)" />
      <Cloud x={90} y={55} fill="#FFFFFF" /><Cloud x={290} y={45} s={0.9} fill="#E8DCFB" />
      {[[50, 120, '#C9B8F0'], [350, 135, '#9FDFC6']].map(([x, y, c]) => (
        <g key={x}>
          <rect x={x - 3} y={y} width="6" height="100" rx="3" fill="#FFFFFF" />
          <circle cx={x} cy={y} r="28" fill={c} />
          <path d={`M${x} ${y} m-18 0 a18 18 0 1 1 18 18 a12 12 0 1 1 -12 -12 a6 6 0 1 1 6 6`} fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}
      <path d="M0 215 Q100 200 200 212 T400 208 V300 H0 Z" fill="#FFC4D9" />
      <g opacity="0.55">{Array.from({ length: 12 }, (_, i) => <rect key={i} x={i * 40 - 10} y="235" width="18" height="70" fill="#FFFFFF" transform={`skewX(-25)`} />)}</g>
      {[[110, 270, '#FFE38A'], [300, 262, '#9FDFC6'], [200, 288, '#C9B8F0']].map(([x, y, c]) => (
        <g key={x} transform={`translate(${x} ${y})`}><path d="M-14 0 l-7 -6 v12 z M14 0 l7 -6 v12 z" fill={c} /><ellipse rx="11" ry="8" fill={c} /></g>
      ))}
    </>
  );
}

const SCENES = { home: Home, meadow: Meadow, beach: Beach, snow: Snow, night: Night, candy: Candy };

/** Evening light over any place: a soft lilac dusk, a moon and a few stars. */
function NightSky() {
  return (
    <g className="night-sky">
      <rect width="400" height="300" fill="#2E2660" opacity="0.42" />
      <circle cx="64" cy="78" r="17" fill="#FFF3C4" />
      <circle cx="72" cy="72" r="15" fill="#56498C" />
      {[[140, 30], [210, 60], [260, 24], [330, 50], [370, 90], [110, 80], [300, 110]].map(([x, y], i) => (
        <circle key={i} className="twinkle" cx={x} cy={y} r={i % 3 === 0 ? 2.2 : 1.4} fill="#FFF7D6" style={{ animationDelay: `${(i % 4) * 0.5}s` }} />
      ))}
    </g>
  );
}

/** Full-bleed backdrop. Put it in a position:relative box; it covers the box. */
export default function Scene({ id = 'home', animate = true, night = false }) {
  const Draw = SCENES[id] || Home;
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className={`scene-svg ${animate ? 'is-animated' : ''}`} aria-hidden="true">
      <Draw />
      {night && id !== 'night' && <NightSky />}
    </svg>
  );
}
