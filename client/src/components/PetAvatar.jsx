// Cute hand-drawn SVG pets. Mood changes the face, accessories are layered on top,
// and a sleeping pet is drawn tucked into its bed (wooden, or the quilted Cozy Bed).
const INK = '#5B4636';

const LOOKS = {
  cat: { fur: '#F7C68F', belly: '#FDE8CF', ear: '#F4A6A6', mark: '#E9A86B' },
  dog: { fur: '#E2B07E', belly: '#F6E3C8', ear: '#9C6B43', mark: '#B7834F' },
  bunny: { fur: '#F7F2EC', belly: '#FFFFFF', ear: '#F7B7C5', mark: '#E8DED3' },
  hamster: { fur: '#F4BC78', belly: '#FFF1DC', ear: '#EC9F7A', mark: '#E6A15C' },
  panda: { fur: '#FFFFFF', belly: '#FFFFFF', ear: '#3D3743', mark: '#3D3743' },
};

export const SPECIES_LABEL = {
  cat: 'Cat', dog: 'Puppy', bunny: 'Bunny', hamster: 'Hamster', panda: 'Panda',
};

const mirror = (x) => 200 - x;

function Ears({ species, c }) {
  switch (species) {
    case 'cat':
      return [1, -1].map((s) => {
        const x = (v) => (s === 1 ? v : mirror(v));
        return (
          <g key={s}>
            <path d={`M${x(54)} 66 L${x(50)} 14 L${x(94)} 40 Z`} fill={c.fur} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <path d={`M${x(60)} 56 L${x(58)} 28 L${x(82)} 42 Z`} fill={c.ear} />
          </g>
        );
      });
    case 'bunny':
      return [1, -1].map((s) => {
        const cx = s === 1 ? 76 : 124;
        const rot = s === 1 ? -12 : 12;
        return (
          <g key={s} transform={`rotate(${rot} ${cx} 40)`}>
            <ellipse cx={cx} cy="12" rx="16" ry="38" fill={c.fur} stroke={INK} strokeWidth="3" />
            <ellipse cx={cx} cy="16" rx="7" ry="26" fill={c.ear} />
          </g>
        );
      });
    case 'hamster':
      return [62, 138].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="46" r="15" fill={c.fur} stroke={INK} strokeWidth="3" />
          <circle cx={cx} cy="47" r="8" fill={c.ear} />
        </g>
      ));
    case 'panda':
      return [58, 142].map((cx) => <circle key={cx} cx={cx} cy="46" r="18" fill={c.ear} stroke={INK} strokeWidth="3" />);
    default:
      return null;
  }
}

function FloppyEars({ c }) {
  return [1, -1].map((s) => {
    const cx = s === 1 ? 50 : 150;
    return (
      <ellipse key={s} cx={cx} cy="92" rx="17" ry="34" fill={c.ear} stroke={INK} strokeWidth="3"
        transform={`rotate(${s * 18} ${cx} 92)`} />
    );
  });
}

function Tail({ species, c }) {
  switch (species) {
    case 'cat':
      return <path d="M146 168 Q186 160 176 120 Q172 108 164 114" fill="none" stroke={INK} strokeWidth="14" strokeLinecap="round" />;
    case 'dog':
      return <path d="M148 160 Q176 150 172 128" fill="none" stroke={c.mark} strokeWidth="12" strokeLinecap="round" />;
    case 'bunny':
      return <circle cx="150" cy="170" r="13" fill="#fff" stroke={INK} strokeWidth="3" />;
    case 'panda':
      return <circle cx="150" cy="172" r="10" fill={c.mark} />;
    default:
      return null;
  }
}

function Eyes({ face, species }) {
  const stroke = species === 'panda' ? '#FFFFFF' : INK;
  const xs = [80, 120];
  if (face === 'joy') {
    return xs.map((x) => (
      <path key={x} d={`M${x - 9} 94 Q${x} 82 ${x + 9} 94`} fill="none" stroke={stroke} strokeWidth="4" strokeLinecap="round" />
    ));
  }
  if (face === 'exhausted' || face === 'sleeping') {
    return xs.map((x) => (
      <path key={x} d={`M${x - 9} 90 Q${x} 98 ${x + 9} 90`} fill="none" stroke={stroke} strokeWidth="4" strokeLinecap="round" />
    ));
  }
  if (face === 'tired' || face === 'sick') {
    return xs.map((x) => (
      <g key={x}>
        <path d={`M${x - 9} 90 Q${x} 100 ${x + 9} 90 Z`} fill={species === 'panda' ? '#fff' : INK} />
        <line x1={x - 10} y1="90" x2={x + 10} y2="90" stroke={stroke} strokeWidth="4" strokeLinecap="round" />
      </g>
    ));
  }
  const sad = face === 'hungry' || face === 'thirsty';
  return xs.map((x, i) => (
    <g key={x}>
      <ellipse cx={x} cy="92" rx="7.5" ry="9.5" fill={species === 'panda' ? '#1E1A22' : INK} />
      <circle cx={x + 2.5} cy="88" r="3" fill="#fff" />
      <circle cx={x - 2.5} cy="96" r="1.5" fill="#fff" />
      {sad && (
        <line x1={i === 0 ? x - 10 : x + 10} y1="74" x2={i === 0 ? x + 6 : x - 6} y2="79"
          stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      )}
    </g>
  ));
}

function Mouth({ face, species }) {
  if (face === 'happy' || face === 'joy') {
    return species === 'cat' || species === 'bunny' || species === 'hamster'
      ? <path d="M88 112 Q94 120 100 112 Q106 120 112 112" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      : (
        <g>
          <path d="M88 112 Q100 128 112 112 Z" fill="#E8706B" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M95 119 Q100 124 105 119" fill="#F7A6A6" />
        </g>
      );
  }
  if (face === 'sleeping') return <path d="M94 115 Q100 120 106 115" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />;
  if (face === 'exhausted') return <ellipse cx="100" cy="118" rx="5" ry="6" fill={INK} />;
  if (face === 'tired') return <path d="M93 117 L107 117" stroke={INK} strokeWidth="3" strokeLinecap="round" />;
  if (face === 'sick') {
    return (
      <g>
        <path d="M92 119 Q100 114 108 119" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <g transform="rotate(-18 104 118)">
          <rect x="102" y="114" width="34" height="7" rx="3.5" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
          <circle cx="104" cy="117.5" r="4.5" fill="#E4625E" stroke={INK} strokeWidth="2.5" />
          <rect x="106" y="116" width="14" height="3" rx="1.5" fill="#E4625E" />
        </g>
      </g>
    );
  }
  return <path d="M89 121 Q100 111 111 121" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />;
}

/** Head circle plus everything on it (markings, face). */
function Head({ species, c, face }) {
  return (
    <>
      <circle cx="100" cy="92" r="56" fill={c.fur} stroke={INK} strokeWidth="3" />
      {species === 'dog' && <FloppyEars c={c} />}
      {species === 'dog' && <ellipse cx="124" cy="86" rx="17" ry="15" fill={c.mark} opacity="0.75" />}
      {species === 'cat' && (
        <g stroke={c.mark} strokeWidth="4" strokeLinecap="round">
          <path d="M100 40 L100 54" /><path d="M88 42 L91 54" /><path d="M112 42 L109 54" />
        </g>
      )}
      {species === 'panda' && (
        <>
          <ellipse cx="80" cy="93" rx="15" ry="18" fill={c.mark} transform="rotate(20 80 93)" />
          <ellipse cx="120" cy="93" rx="15" ry="18" fill={c.mark} transform="rotate(-20 120 93)" />
        </>
      )}
      {species === 'hamster' && (
        <>
          <ellipse cx="64" cy="110" rx="17" ry="14" fill={c.belly} />
          <ellipse cx="136" cy="110" rx="17" ry="14" fill={c.belly} />
        </>
      )}
      <ellipse cx="100" cy="110" rx="18" ry="12" fill={c.belly} opacity={species === 'panda' || species === 'bunny' ? 0 : 0.9} />
      <ellipse cx="66" cy="112" rx="9" ry="5.5" fill={face === 'sick' ? '#9CCB7A' : '#F79BB5'} opacity="0.55" />
      <ellipse cx="134" cy="112" rx="9" ry="5.5" fill={face === 'sick' ? '#9CCB7A' : '#F79BB5'} opacity="0.55" />
      <Eyes face={face} species={species} />
      <ellipse cx="100" cy="104" rx={species === 'dog' ? 7 : 5} ry={species === 'dog' ? 5 : 3.5}
        fill={species === 'bunny' || species === 'cat' ? '#E8798E' : INK} />
      <Mouth face={face} species={species} />
      {species === 'cat' && (
        <g stroke={INK} strokeWidth="2" strokeLinecap="round" opacity="0.7">
          <path d="M58 104 L36 100" /><path d="M58 110 L36 112" /><path d="M142 104 L164 100" /><path d="M142 110 L164 112" />
        </g>
      )}
    </>
  );
}

function Accessory({ id }) {
  switch (id) {
    case 'party_hat':
      return (
        <g transform="rotate(-12 100 40)">
          <path d="M100 -6 L80 42 L120 42 Z" fill="#C9B8F0" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <circle cx="95" cy="26" r="3" fill="#FFE39A" /><circle cx="106" cy="34" r="3" fill="#F7A6B8" /><circle cx="101" cy="12" r="2.5" fill="#9FDFC6" />
          <circle cx="100" cy="-8" r="6" fill="#FFE39A" stroke={INK} strokeWidth="2.5" />
        </g>
      );
    case 'pink_bow':
      return (
        <g transform="translate(132 44) rotate(15)">
          <path d="M0 0 L-20 -12 L-20 12 Z" fill="#F79BB5" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M0 0 L20 -12 L20 12 Z" fill="#F79BB5" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <circle r="6" fill="#F26D96" stroke={INK} strokeWidth="3" />
        </g>
      );
    case 'flower_crown': {
      const colors = ['#F7A6B8', '#FFE39A', '#C9B8F0', '#9FDFC6', '#F7A6B8'];
      return (
        <g>
          {[-150, -120, -90, -60, -30].map((deg, i) => {
            const r = (deg * Math.PI) / 180;
            const x = 100 + 56 * Math.cos(r);
            const y = 92 + 56 * Math.sin(r);
            return (
              <g key={deg} transform={`translate(${x} ${y})`}>
                {[0, 72, 144, 216, 288].map((a) => (
                  <circle key={a} cx={6 * Math.cos((a * Math.PI) / 180)} cy={6 * Math.sin((a * Math.PI) / 180)} r="5.5" fill={colors[i]} stroke={INK} strokeWidth="1.5" />
                ))}
                <circle r="3.5" fill="#FFF6D8" />
              </g>
            );
          })}
        </g>
      );
    }
    case 'crown':
      return (
        <g>
          <path d="M72 44 L72 14 L86 30 L100 8 L114 30 L128 14 L128 44 Z" fill="#FFD25E" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <circle cx="100" cy="34" r="4.5" fill="#F26D96" /><circle cx="84" cy="37" r="3.5" fill="#7FC8F8" /><circle cx="116" cy="37" r="3.5" fill="#7FC8F8" />
        </g>
      );
    case 'sunglasses':
      return (
        <g>
          <rect x="64" y="80" width="32" height="22" rx="9" fill="#2E2A33" stroke={INK} strokeWidth="3" />
          <rect x="104" y="80" width="32" height="22" rx="9" fill="#2E2A33" stroke={INK} strokeWidth="3" />
          <path d="M96 88 Q100 84 104 88" fill="none" stroke={INK} strokeWidth="3" />
          <path d="M70 86 L78 86" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
          <path d="M110 86 L118 86" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
        </g>
      );
    case 'beanie':
      return (
        <g>
          <path d="M46 74 Q46 24 100 22 Q154 24 154 74 Z" fill="#9FDFC6" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          {[70, 85, 100, 115, 130].map((x) => <path key={x} d={`M${x} 32 Q${x - 2} 50 ${x} 66`} fill="none" stroke="#7FCDB0" strokeWidth="3" strokeLinecap="round" />)}
          <rect x="42" y="62" width="116" height="18" rx="9" fill="#7FCDB0" stroke={INK} strokeWidth="3" />
          <circle cx="100" cy="18" r="11" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
        </g>
      );
    case 'headphones':
      return (
        <g>
          <path d="M44 96 Q44 28 100 28 Q156 28 156 96" fill="none" stroke={INK} strokeWidth="13" strokeLinecap="round" />
          <path d="M44 96 Q44 28 100 28 Q156 28 156 96" fill="none" stroke="#C9B8F0" strokeWidth="7" strokeLinecap="round" />
          <rect x="30" y="78" width="24" height="38" rx="11" fill="#F7A6B8" stroke={INK} strokeWidth="3" />
          <rect x="146" y="78" width="24" height="38" rx="11" fill="#F7A6B8" stroke={INK} strokeWidth="3" />
          <circle cx="42" cy="97" r="5" fill="#FFFFFF" opacity="0.7" /><circle cx="158" cy="97" r="5" fill="#FFFFFF" opacity="0.7" />
        </g>
      );
    case 'heart_glasses': {
      const heart = (x, y) => `M${x} ${y + 11} C${x - 22} ${y - 2} ${x - 14} ${y - 20} ${x} ${y - 8} C${x + 14} ${y - 20} ${x + 22} ${y - 2} ${x} ${y + 11} Z`;
      return (
        <g>
          <path d={heart(80, 92)} fill="#F26D96" fillOpacity="0.85" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d={heart(120, 92)} fill="#F26D96" fillOpacity="0.85" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M94 88 Q100 84 106 88" fill="none" stroke={INK} strokeWidth="3" />
          <path d="M72 86 L77 83" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M112 86 L117 83" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    }
    case 'monocle':
      return (
        <g>
          <path d="M131 101 Q146 122 140 150" fill="none" stroke="#E0B84A" strokeWidth="2.5" strokeDasharray="3 3" />
          <circle cx="120" cy="92" r="14" fill="#FFFFFF" fillOpacity="0.35" stroke="#E0B84A" strokeWidth="4" />
          <circle cx="120" cy="92" r="14" fill="none" stroke={INK} strokeWidth="1.5" />
        </g>
      );
    case 'bow_tie':
      return (
        <g transform="translate(100 148)">
          <path d="M0 0 L-24 -12 L-24 12 Z" fill="#C9B8F0" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M0 0 L24 -12 L24 12 Z" fill="#C9B8F0" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <rect x="-6" y="-7" width="12" height="14" rx="4" fill="#9F88D6" stroke={INK} strokeWidth="3" />
        </g>
      );
    case 'bandana':
      return (
        <g>
          <path d="M56 134 Q100 152 144 134 L100 180 Z" fill="#7FC8F8" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          {[[86, 148], [112, 148], [100, 162], [74, 140], [126, 140]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.5" fill="#FFFFFF" />)}
        </g>
      );
    case 'scarf':
      return (
        <g>
          <path d="M56 134 Q100 158 144 134 L146 150 Q100 174 54 150 Z" fill="#EF7C6E" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M120 150 L126 182 L112 184 L108 156 Z" fill="#EF7C6E" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M66 142 Q100 160 134 142" fill="none" stroke="#FFE39A" strokeWidth="3" strokeDasharray="6 6" />
        </g>
      );
    default:
      return null;
  }
}

const ORDER = { back: -1, neck: 0, face: 1, head: 2 };
const SLOT = {
  party_hat: 'head', pink_bow: 'head', flower_crown: 'head', crown: 'head', beanie: 'head', headphones: 'head',
  sunglasses: 'face', heart_glasses: 'face', monocle: 'face',
  scarf: 'neck', bow_tie: 'neck', bandana: 'neck',
  fairy_wings: 'back', cape: 'back',
};

/** Things worn behind the body (drawn before it). */
function BackAccessory({ id }) {
  if (id === 'fairy_wings') {
    return (
      <g className="wings">
        {[1, -1].map((s) => (
          <g key={s} transform={`translate(100 0) scale(${s} 1) translate(-100 0)`}>
            <path d="M60 140 C20 96 -6 112 6 142 C14 162 40 162 60 150 Z" fill="#E6DCFB" fillOpacity="0.92" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <path d="M60 154 C30 160 16 182 30 190 C44 196 58 176 62 162 Z" fill="#FBD3DE" fillOpacity="0.92" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <circle cx="28" cy="134" r="3" fill="#FFFFFF" /><circle cx="38" cy="180" r="2.5" fill="#FFFFFF" />
          </g>
        ))}
      </g>
    );
  }
  if (id === 'cape') {
    return (
      <g>
        <path d="M62 138 Q28 176 36 200 L164 200 Q172 176 138 138 Z" fill="#EF7C6E" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M48 196 Q100 186 152 196" fill="none" stroke="#D9604F" strokeWidth="3" />
      </g>
    );
  }
  return null;
}
const sortAccessories = (list) => [...list].sort((a, b) => ORDER[SLOT[a]] - ORDER[SLOT[b]]);

function Zzz() {
  return (
    <g className="zzz" fill={INK} fontFamily="Fredoka, sans-serif" fontWeight="700">
      <text x="156" y="40" fontSize="18">z</text>
      <text x="168" y="22" fontSize="24">z</text>
      <text x="182" y="0" fontSize="30">Z</text>
    </g>
  );
}

const NEED_EMOJI = { hungry: '🍖', thirsty: '💧', sick: '💊', dirty: '🛁' };
function NeedBubble({ need }) {
  if (!NEED_EMOJI[need]) return null;
  return (
    <g className="bubble">
      <circle cx="22" cy="40" r="5" fill="#fff" stroke={INK} strokeWidth="2" />
      <circle cx="10" cy="24" r="8" fill="#fff" stroke={INK} strokeWidth="2" />
      <circle cx="6" cy="-6" r="22" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <text x="6" y="2" fontSize="24" textAnchor="middle">{NEED_EMOJI[need]}</text>
    </g>
  );
}

// ---------- Mud, baby curl, toys, bath bubbles ----------
function Mud() {
  return (
    <g className="mud">
      <g fill="#7A5236" opacity="0.8">
        <ellipse cx="70" cy="166" rx="9" ry="6" /><ellipse cx="128" cy="174" rx="7" ry="5" /><circle cx="117" cy="160" r="3" />
        <ellipse cx="128" cy="62" rx="8" ry="5" transform="rotate(-20 128 62)" /><circle cx="70" cy="70" r="3.5" />
      </g>
      {[0, 1].map((i) => (
        <g key={i} className={`fly fly-${i}`}>
          <circle cx={i ? 170 : 28} cy={i ? 60 : 84} r="2.6" fill={INK} />
          <ellipse cx={i ? 168 : 26} cy={i ? 56 : 80} rx="3" ry="2" fill="#FFFFFF" stroke={INK} strokeWidth="1" />
          <ellipse cx={i ? 172 : 30} cy={i ? 56 : 80} rx="3" ry="2" fill="#FFFFFF" stroke={INK} strokeWidth="1" />
        </g>
      ))}
    </g>
  );
}

function BabyCurl({ c }) {
  return <path d="M100 38 C92 22 112 18 108 30 C106 36 98 34 100 28" fill="none" stroke={c.mark} strokeWidth="4" strokeLinecap="round" />;
}

export function Toy({ id, x = 0, y = 0, s = 1 }) {
  let body = null;
  switch (id) {
    case 'ball':
      body = (
        <g>
          <circle r="14" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
          <path d="M-14 0 Q0 -8 14 0 M-6 -12.5 Q-2 0 -6 12.5 M6 -12.5 Q10 0 6 12.5" fill="none" stroke="#F79BB5" strokeWidth="3" />
        </g>
      );
      break;
    case 'yarn':
      body = (
        <g>
          <path d="M10 10 Q26 14 30 4" fill="none" stroke="#C9B8F0" strokeWidth="3" strokeLinecap="round" />
          <circle r="13" fill="#C9B8F0" stroke={INK} strokeWidth="3" />
          <path d="M-10 -6 Q0 2 10 -8 M-12 2 Q0 10 12 0 M-6 10 Q2 4 6 -12" fill="none" stroke="#9F88D6" strokeWidth="2" />
        </g>
      );
      break;
    case 'plush':
      body = (
        <g>
          <circle cx="-9" cy="-14" r="5" fill="#C48F5E" stroke={INK} strokeWidth="2.5" /><circle cx="9" cy="-14" r="5" fill="#C48F5E" stroke={INK} strokeWidth="2.5" />
          <ellipse cy="6" rx="12" ry="11" fill="#C48F5E" stroke={INK} strokeWidth="2.5" />
          <circle cy="-6" r="11" fill="#D9A87A" stroke={INK} strokeWidth="2.5" />
          <circle cx="-4" cy="-8" r="1.6" fill={INK} /><circle cx="4" cy="-8" r="1.6" fill={INK} />
          <ellipse cy="-3" rx="4" ry="3" fill="#F6E3C8" /><circle cy="-4" r="1.3" fill={INK} />
          <path d="M-3 8 Q0 12 3 8" fill="#F79BB5" />
        </g>
      );
      break;
    case 'duck':
      body = (
        <g>
          <path d="M-14 4 Q-16 14 0 14 Q16 14 14 2 Q8 6 2 2 Z" fill="#FFD86B" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="2" cy="-6" r="9" fill="#FFD86B" stroke={INK} strokeWidth="2.5" />
          <path d="M10 -6 L19 -3 L10 -1 Z" fill="#F2895A" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="5" cy="-8" r="1.6" fill={INK} />
        </g>
      );
      break;
    default:
      return null;
  }
  return <g transform={`translate(${x} ${y}) scale(${s})`}>{body}</g>;
}

function Bubbles() {
  const spots = [[40, 120, 9], [60, 70, 7], [150, 80, 10], [165, 140, 8], [100, 30, 7], [30, 170, 6], [130, 175, 9], [80, 150, 6]];
  return (
    <g className="bath-bubbles">
      {spots.map(([x, y, r], i) => (
        <g key={i} style={{ animationDelay: `${i * 0.12}s` }} className="bath-bubble">
          <circle cx={x} cy={y} r={r} fill="#FFFFFF" fillOpacity="0.75" stroke="#B79CEB" strokeWidth="2" />
          <path d={`M${x - r / 2} ${y - r / 3} a${r / 2} ${r / 2} 0 0 1 ${r / 3} ${-r / 3}`} stroke="#FFFFFF" strokeWidth="1.5" fill="none" />
        </g>
      ))}
    </g>
  );
}

const STAGE_SCALE = { baby: 0.74, young: 0.87, adult: 1 };

// ---------- Auto Water Bowl (upgrade) ----------
/** Upside-down bottle that refills a bowl. Animated while switched on. */
function WaterBowl({ on }) {
  const water = on ? '#6EC3EE' : '#D9D2CB';
  return (
    <g className={`water-bowl ${on ? 'is-on' : 'is-off'}`}>
      {/* bottle */}
      <rect x="0" y="108" width="30" height="52" rx="10" fill="#EEF8FE" stroke={INK} strokeWidth="3" />
      <rect x="5" y={on ? 116 : 146} width="20" height={on ? 39 : 9} rx="5" fill={water} />
      {on && [0, 1, 2].map((i) => <circle key={i} className="bowl-bubble" cx={10 + i * 5} cy="150" r={1.8 + (i % 2)} fill="#fff" style={{ animationDelay: `${i * 0.5}s` }} />)}
      <rect x="10" y="158" width="10" height="13" rx="2" fill="#EEF8FE" stroke={INK} strokeWidth="3" />
      {on && <path className="bowl-drop" d="M15 172 q-2.5 3.5 0 5 q2.5 -1.5 0 -5 z" fill={water} />}
      {/* bowl */}
      <path d="M-8 178 L42 178 L36 195 Q35 199 31 199 L3 199 Q-1 199 -2 195 Z" fill="#C9B8F0" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="17" cy="178" rx="25" ry="4.5" fill={on ? water : '#EFE7DF'} stroke={INK} strokeWidth="3" />
      {on && <ellipse className="bowl-ripple" cx="17" cy="178" rx="9" ry="1.8" fill="none" stroke="#fff" strokeWidth="1.5" />}
      {!on && <text x="17" y="192" textAnchor="middle" fontSize="9" fontWeight="700" fill={INK} fontFamily="Fredoka, sans-serif">OFF</text>}
    </g>
  );
}

// ---------- Bed pieces ----------
const BEDS = {
  basic: { board: '#D9A87A', panel: '#E8C39C', pillow: '#FFFDF8', blanket: '#A8E0CB', fold: '#8CCDB5', frame: '#C48F5E' },
  cozy: { board: '#C9B8F0', panel: '#DCD0F7', pillow: '#FBD3DE', blanket: '#FFE39A', fold: '#F5CF6A', frame: '#9F88D6' },
};

function BedBack({ kind }) {
  const b = BEDS[kind];
  return (
    <g>
      {kind === 'cozy' ? (
        <>
          <path d="M6 172 L6 56 Q6 30 32 30 Q58 10 100 10 Q142 10 168 30 Q194 30 194 56 L194 172 Z" fill={b.board} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M22 168 L22 60 Q22 44 40 44 Q64 28 100 28 Q136 28 160 44 Q178 44 178 60 L178 168 Z" fill={b.panel} />
          {[[50, 64], [100, 50], [150, 64], [50, 100], [150, 100]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.5" fill={b.board} />)}
          <path d="M100 26 C96 20 88 22 90 29 C91 33 100 38 100 38 C100 38 109 33 110 29 C112 22 104 20 100 26 Z" fill="#F26D96" />
        </>
      ) : (
        <>
          <rect x="8" y="34" width="184" height="138" rx="22" fill={b.board} stroke={INK} strokeWidth="3" />
          <rect x="24" y="50" width="152" height="118" rx="14" fill={b.panel} />
          <path d="M60 50 L60 168 M100 50 L100 168 M140 50 L140 168" stroke={b.board} strokeWidth="3" />
        </>
      )}
      <rect x="26" y="104" width="148" height="50" rx="24" fill={b.pillow} stroke={INK} strokeWidth="3" />
      {kind === 'cozy' && <path d="M40 112 Q100 104 160 112" fill="none" stroke="#F7A6B8" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />}
    </g>
  );
}

function Blanket({ kind, c, species }) {
  const b = BEDS[kind];
  const pawFill = species === 'panda' ? c.mark : c.fur;
  return (
    <g>
      <path d="M-6 150 Q30 136 64 146 Q100 156 136 146 Q170 136 206 150 L206 194 L-6 194 Z" fill={b.blanket} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {kind === 'cozy' ? (
        <g opacity="0.9">
          <path d="M-6 158 Q30 144 64 154 Q100 164 136 154 Q170 144 206 158" fill="none" stroke="#fff" strokeWidth="5" />
          {[[30, 176], [80, 180], [130, 178], [176, 174]].map(([x, y]) => (
            <path key={x} d={`M${x} ${y - 3} C${x - 3} ${y - 8} ${x - 10} ${y - 6} ${x - 8} ${y} C${x - 7} ${y + 3} ${x} ${y + 7} ${x} ${y + 7} C${x} ${y + 7} ${x + 7} ${y + 3} ${x + 8} ${y} C${x + 10} ${y - 6} ${x + 3} ${y - 8} ${x} ${y - 3} Z`} fill="#F7A6B8" />
          ))}
        </g>
      ) : (
        <path d="M40 186 Q60 172 80 184 M120 184 Q140 170 160 182" fill="none" stroke={b.fold} strokeWidth="3" strokeLinecap="round" />
      )}
      {/* little paws holding the blanket */}
      <ellipse cx="74" cy="148" rx="13" ry="9" fill={pawFill} stroke={INK} strokeWidth="3" />
      <ellipse cx="126" cy="148" rx="13" ry="9" fill={pawFill} stroke={INK} strokeWidth="3" />
      <rect x="-8" y="190" width="216" height="14" rx="6" fill={b.frame} stroke={INK} strokeWidth="3" />
    </g>
  );
}

/**
 * @param species      cat | dog | bunny | hamster | panda
 * @param mood         happy | hungry | thirsty | tired | exhausted | joy
 * @param asleep       draw the pet tucked into bed
 * @param bed          'basic' | 'cozy' (Cozy Bed upgrade)
 * @param accessories  ids of worn accessories (shown awake and asleep)
 * @param bowl         null (no Auto Water Bowl) | 'on' | 'off'
 * @param stage        baby | young | adult (babies are smaller and have a curl)
 * @param muddy        show mud spots and flies (low hygiene)
 * @param toy          toy id shown next to the pet; `playing` makes it bounce
 * @param bathing      soap bubbles all over
 */
export default function PetAvatar({
  species = 'cat', mood = 'happy', asleep = false, bed = 'basic', accessories = [], bowl = null, size = 200, animate = true,
  stage = 'adult', muddy = false, toy = null, playing = false, bathing = false,
}) {
  const k = STAGE_SCALE[stage] ?? 1;
  // A CSS transform (not the SVG attribute) so a stage change can animate: the pet visibly grows.
  const grow = { transform: `scale(${k})`, transformOrigin: '100px 196px', transformBox: 'view-box' };
  const c = LOOKS[species] || LOOKS.cat;
  const worn = sortAccessories(accessories).filter((id) => SLOT[id] !== 'back');
  const back = accessories.filter((id) => SLOT[id] === 'back');
  const label = `${SPECIES_LABEL[species] || species}, ${asleep ? 'sleeping in bed' : `feeling ${mood}`}`;

  if (asleep) {
    return (
      <svg viewBox="-10 -30 220 236" width={size} height={size} role="img" aria-label={label} className="pet-svg">
        <BedBack kind={bed} />
        <g className={animate ? 'pet-breathe' : undefined}>
          <Ears species={species} c={c} />
          <Head species={species} c={c} face="sleeping" />
        </g>
        <Blanket kind={bed} c={c} species={species} />
        <g className={animate ? 'pet-breathe' : undefined}>
          {worn.map((id) => <Accessory key={id} id={id} />)}
        </g>
        <Zzz />
        <NeedBubble need={mood} />
      </svg>
    );
  }

  return (
    <svg viewBox="-10 -30 220 236" width={size} height={size} role="img" aria-label={label} className="pet-svg">
      <ellipse cx="100" cy="196" rx="58" ry="8" fill="rgba(91,70,54,0.12)" />
      {bowl && <WaterBowl on={bowl === 'on'} />}
      {toy && <g className={playing ? 'toy-play' : undefined}><Toy id={toy} x={186} y={182} /></g>}
      <g className="stage-grow" style={grow}>
      <g className={animate ? `pet-bob mood-${mood}` : undefined}>
        {back.map((id) => <BackAccessory key={id} id={id} />)}
        <Tail species={species} c={c} />
        <Ears species={species} c={c} />
        <ellipse cx="100" cy="158" rx="52" ry="36" fill={c.fur} stroke={INK} strokeWidth="3" />
        <ellipse cx="100" cy="164" rx="30" ry="22" fill={c.belly} />
        {species === 'panda' && (
          <>
            <ellipse cx="56" cy="152" rx="14" ry="20" fill={c.mark} transform="rotate(25 56 152)" />
            <ellipse cx="144" cy="152" rx="14" ry="20" fill={c.mark} transform="rotate(-25 144 152)" />
          </>
        )}
        <ellipse cx="76" cy="190" rx="16" ry="9" fill={species === 'panda' ? c.mark : c.fur} stroke={INK} strokeWidth="3" />
        <ellipse cx="124" cy="190" rx="16" ry="9" fill={species === 'panda' ? c.mark : c.fur} stroke={INK} strokeWidth="3" />
        <Head species={species} c={c} face={mood} />
        {stage === 'baby' && !worn.some((id) => SLOT[id] === 'head') && <BabyCurl c={c} />}
        {muddy && <Mud />}
        {worn.map((id) => <Accessory key={id} id={id} />)}
        {mood === 'thirsty' && <path className="sweat" d="M154 56 Q146 70 154 74 Q162 70 154 56 Z" fill="#8FD3F4" stroke={INK} strokeWidth="2" />}
        {mood === 'hungry' && <path className="tear" d="M72 104 Q68 112 72 116 Q76 112 72 104 Z" fill="#8FD3F4" />}
        {(mood === 'exhausted' || mood === 'tired') && <Zzz />}
      </g>
      </g>
      {bathing && <Bubbles />}
      <NeedBubble need={mood} />
    </svg>
  );
}
