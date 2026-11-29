// The night street behind everything on the Login / Signup / Choose-shop screens.
// It has two layers, both plain SVG code (no image files) so they load instantly on slow data:
//   1. Sky: stars and a crescent moon (the sky colour itself is a CSS gradient in index.css)
//   2. Skyline: apartment blocks with lit windows, a mosque, a neem tree and a street lamp
//
// The skyline is 1200 wide, but a phone only shows its middle part
// (preserveAspectRatio "slice" crops the sides), so the mosque, tree and lamp sit near the centre.
// Laptops are wider, so they simply show more of the street.
// The pavement is at y = 230. The shop pieces (ShopIllustration.jsx) are placed on top of this.
// On laptops a string of bunting (flags) is also drawn across the top.

import { useEffect, useState } from 'react';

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

// Stars on one 380 x 420 tile: [x, y]. The tile repeats across the sky, so any screen width is filled
// with stars of the same small size.
const STARS = [
  [30, 150], [78, 190], [130, 128], [186, 176], [240, 140], [300, 232], [352, 160],
  [44, 262], [110, 310], [170, 270], [226, 330], [290, 292], [366, 300], [20, 366],
  [96, 400], [212, 392], [336, 380], [150, 92], [262, 60], [360, 30],
  [60, 40], [330, 70], [200, 80],
];

// Bunting: ONE string of little flags across the whole screen, dipping in the middle.
// The number of flags depends on the screen width, so the flags are always the same size
// (a wide laptop just gets more of them). Only laptops show it (see .scene-bunting in index.css).
const FLAG_COLOURS = ['#f5a623', '#f8f1e3', '#2b7a5f', '#b5391b'];
const FLAG_GAP = 36; // pixels between flags
const SAG = 118;     // how far down the middle of the string hangs (bigger = deeper dip)

function Bunting() {
  const [width, setWidth] = useState(window.innerWidth);
  useEffect(() => {
    const update = () => setWidth(window.innerWidth);
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // A curve from the left edge to the right edge: start (0, 10), pulled down in the middle, end (width, 10)
  const flags = Array.from({ length: Math.floor(width / FLAG_GAP) - 1 }, (_, i) => {
    const t = (i + 1) / Math.floor(width / FLAG_GAP);
    const x = width * t;
    const y = (1 - t) ** 2 * 10 + 2 * (1 - t) * t * SAG + t ** 2 * 10; // point on the curve
    return { x, y, colour: FLAG_COLOURS[i % 4] };
  });

  return (
    <svg className="scene-bunting" width="100%" height="92" aria-hidden="true" focusable="false">
      <path
        d={`M0 10 Q${width / 2} ${SAG} ${width} 10`}
        fill="none"
        stroke="#f8f1e3"
        strokeOpacity="0.55"
        strokeWidth="1.5"
      />
      {flags.map(({ x, y, colour }, i) => (
        <polygon key={i} points={`${x - 10},${y} ${x + 10},${y} ${x},${y + 19}`} fill={colour} />
      ))}
    </svg>
  );
}

// One apartment block with a few "lit" windows (the same every time)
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
    <>
      {/* Layer 1a: stars (a small tile repeated over the whole sky) */}
      <svg className="scene-sky" width="100%" height="100%" aria-hidden="true" focusable="false">
        <defs>
          <pattern id="gk-stars" width="380" height="420" patternUnits="userSpaceOnUse">
            {STARS.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.8 : 1.2} fill="#f8f1e3" opacity="0.85" />
            ))}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#gk-stars)" />
      </svg>

      {/* Layer 1b: the crescent moon, a fixed size (its place is set in index.css) */}
      <svg className="scene-moon" viewBox="0 0 90 90" aria-hidden="true" focusable="false">
        <defs>
          {/* Cuts a bite out of a circle to make the crescent */}
          <mask id="gk-moon">
            <rect width="90" height="90" fill="#fff" />
            <circle cx="56" cy="38" r="17" fill="#000" />
          </mask>
        </defs>
        <circle cx="45" cy="45" r="44" fill="#f8f1e3" opacity="0.07" />
        <circle cx="45" cy="45" r="21" fill="#f8f1e3" mask="url(#gk-moon)" />
      </svg>

      {/* Layer 1c: bunting (little flags) on one string across the top */}
      <Bunting />

      {/* Layer 2: the skyline, pinned to the bottom of the screen */}
      <svg
        className="scene-skyline"
        viewBox="0 0 1200 260"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <radialGradient id="gk-lamp-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#f5a623" stopOpacity="0.55" />
            <stop offset="1" stopColor="#f5a623" stopOpacity="0" />
          </radialGradient>
        </defs>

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

        {/* Pavement */}
        <rect y={GROUND} width="1200" height="30" fill="#431229" />
        <rect y={GROUND} width="1200" height="2" fill="#7a2a52" />
      </svg>
    </>
  );
}
