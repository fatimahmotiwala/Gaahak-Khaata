// The night street BEHIND the shop: sky, moon, a mosque, apartment blocks
// with lit windows, a tree, a street lamp, and flags strung across the top.
// Plain SVG code (no image file) so it loads instantly on slow data.
//
// The drawing is 1200 wide but only the middle part is shown on a phone
// (preserveAspectRatio "slice" crops the sides), so the mosque, moon and bunting
// are placed near the centre. Wider screens simply show more of the street.
// The ground (pavement) is at y = 230. The shop is placed on top of this in CSS.

const GROUND = 230;
const DARK = '#3b0f28'; // colour of the silhouettes

// Apartment blocks: [x, width, height]
const BLOCKS = [
  [0, 60, 110], [64, 44, 80], [112, 70, 130], [186, 40, 90], [230, 64, 118],
  [298, 48, 84], [350, 52, 102], [404, 34, 74],
  [696, 56, 150], [756, 34, 112],
  [790, 50, 96], [844, 66, 126], [914, 44, 84], [962, 70, 138],
  [1036, 46, 92], [1086, 64, 120], [1154, 46, 88],
];

const STARS = [
  [300, 36], [352, 74], [404, 24], [458, 52], [504, 20], [628, 18], [668, 34],
  [770, 58], [828, 26], [884, 66], [936, 30], [1010, 54], [1070, 22], [1130, 60], [60, 40], [150, 66], [230, 28],
];

// Little flags (bunting) hanging along a curved string
const FLAG_COLOURS = ['#f5a623', '#f8f1e3', '#2b7a5f', '#b5391b'];
const FLAGS = Array.from({ length: 39 }, (_, i) => {
  const t = (i + 1) / 40;
  const x = 1200 * t;
  const y = (1 - t) ** 2 * 22 + 2 * (1 - t) * t * 78 + t ** 2 * 22; // point on the curve
  return { x, y, colour: FLAG_COLOURS[i % 4] };
});

// One apartment block with a few randomly "lit" windows (same every time)
function Block({ x, w, h }) {
  const windows = [];
  for (let wx = x + 8; wx + 6 <= x + w - 6; wx += 13) {
    for (let wy = GROUND - h + 10; wy + 8 < GROUND - 14; wy += 16) {
      if ((wx * 7 + wy * 3) % 11 < 3) {
        windows.push(<rect key={`${wx}-${wy}`} x={wx} y={wy} width="6" height="8" fill="#f5a623" opacity="0.75" />);
      }
    }
  }
  return (
    <g>
      <rect x={x} y={GROUND - h} width={w} height={h} fill={DARK} />
      {windows}
    </g>
  );
}

export default function HeroBackdrop() {
  return (
    <svg
      className="hero-scene"
      viewBox="0 0 1200 260"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {/* Sky: dark at the top, warmer near the street */}
        <linearGradient id="gk-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#35102a" />
          <stop offset="0.55" stopColor="#5b1a3c" />
          <stop offset="1" stopColor="#8a3158" />
        </linearGradient>
        {/* Warm light spilling from the shop */}
        <radialGradient id="gk-ground-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#f5a623" stopOpacity="0.3" />
          <stop offset="1" stopColor="#f5a623" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="gk-lamp-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#f5a623" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f5a623" stopOpacity="0" />
        </radialGradient>
        {/* Cuts a bite out of a circle to make the crescent moon */}
        <mask id="gk-moon">
          <rect width="1200" height="260" fill="#fff" />
          <circle cx="742" cy="24" r="11" fill="#000" />
        </mask>
      </defs>

      {/* Sky and stars */}
      <rect width="1200" height="260" fill="url(#gk-sky)" />
      {STARS.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.7 : 1.1} fill="#f8f1e3" opacity="0.85" />
      ))}

      {/* Moon */}
      <circle cx="736" cy="28" r="34" fill="#f8f1e3" opacity="0.07" />
      <circle cx="736" cy="28" r="13" fill="#f8f1e3" mask="url(#gk-moon)" />

      {/* Light behind the shop */}
      <ellipse cx="600" cy="200" rx="300" ry="120" fill="url(#gk-ground-glow)" />

      {/* Apartment blocks */}
      {BLOCKS.map(([x, w, h]) => (
        <Block key={x} x={x} w={w} h={h} />
      ))}

      {/* Mosque: dome, two minarets and the main hall */}
      <g fill={DARK}>
        <rect x="476" y="86" width="68" height={GROUND - 86} />
        <path d={`M476 86 A34 34 0 0 1 544 86 Z`} />
        <rect x="508.5" y="48" width="3" height="12" />
        <circle cx="510" cy="46" r="3" />
        <rect x="451" y="44" width="12" height={GROUND - 44} />
        <rect x="448" y="64" width="18" height="4" />
        <path d="M451 44 A6 6 0 0 1 463 44 Z" />
        <rect x="557" y="52" width="12" height={GROUND - 52} />
        <rect x="554" y="72" width="18" height="4" />
        <path d="M557 52 A6 6 0 0 1 569 52 Z" />
      </g>
      {/* A few lit windows on the minarets */}
      <rect x="455" y="80" width="4" height="8" rx="2" fill="#f5a623" opacity="0.8" />
      <rect x="561" y="88" width="4" height="8" rx="2" fill="#f5a623" opacity="0.8" />

      {/* Neem tree on the left */}
      <rect x="426" y="168" width="8" height={GROUND - 168} fill="#2a0f20" />
      <g fill="#1e5a46">
        <circle cx="430" cy="150" r="26" />
        <circle cx="410" cy="168" r="20" />
        <circle cx="450" cy="166" r="20" />
      </g>

      {/* Street lamp on the right */}
      <rect x="774" y="112" width="4" height={GROUND - 112} fill="#2a0f20" />
      <rect x="768" y="106" width="16" height="6" rx="3" fill="#2a0f20" />
      <circle className="glow" cx="776" cy="104" r="40" fill="url(#gk-lamp-glow)" />
      <circle cx="776" cy="104" r="6" fill="#f5a623" />

      {/* Bunting (flags) across the top */}
      <path d="M0 22 Q600 78 1200 22" fill="none" stroke="#f8f1e3" strokeOpacity="0.55" strokeWidth="1.5" />
      {FLAGS.map(({ x, y, colour }) => (
        <polygon key={x} points={`${x - 9},${y} ${x + 9},${y} ${x},${y + 17}`} fill={colour} />
      ))}

      {/* Pavement */}
      <rect y={GROUND} width="1200" height="30" fill="#431229" />
      <rect y={GROUND} width="1200" height="2" fill="#7a2a52" />
    </svg>
  );
}
