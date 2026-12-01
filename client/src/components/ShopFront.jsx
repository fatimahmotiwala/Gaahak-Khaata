// The whole shop front (awning, sign, window full of tins and jars, counter with the khaata book).
// It is only shown on LAPTOP screens, standing on the pavement of the street scene
// with the login card beside it. On a phone the shop is drawn in pieces instead (ShopIllustration.jsx).
// Plain SVG code (no image file). Drawn on a 360 x 192 canvas, ground at the bottom.

// Shelf items: [x, width, height, colour]. They sit on the shelf line.
const TINS = [
  [50, 14, 16, '#b5391b'], [67, 12, 20, '#f5a623'], [82, 16, 14, '#2b7a5f'],
  [101, 12, 18, '#f8f1e3'], [116, 16, 16, '#b5391b'], [135, 12, 22, '#f5a623'],
  [150, 16, 14, '#f8f1e3'], [169, 14, 18, '#2b7a5f'], [186, 12, 20, '#b5391b'],
  [201, 18, 15, '#f5a623'],
];
const JARS = [
  [52, 20, 22, '#f8f1e3'], [76, 20, 18, '#f5a623'], [100, 20, 24, '#f8f1e3'],
  [124, 20, 20, '#2b7a5f'], [148, 20, 22, '#f5a623'], [172, 20, 18, '#f8f1e3'],
  [196, 20, 24, '#b5391b'],
];

// name:  the words on the signboard (the app name in the chosen language)
// small: Urdu letters are tall, so the text gets a slightly different size and position (the board stays the same)
export default function ShopFront({ name = 'Gaahak Khaata', small = false }) {
  // 12 awning stripes, alternating gold and cream
  const stripes = Array.from({ length: 12 }, (_, i) => i);

  return (
    <svg className="scene-shopfront" viewBox="0 0 360 192" aria-hidden="true" focusable="false">
      <defs>
        {/* Warm light that spills out of the shop */}
        <radialGradient id="gk-glow" cx="50%" cy="30%" r="80%">
          <stop offset="0" stopColor="#f5a623" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f5a623" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Shop front wall */}
      <rect x="24" y="38" width="312" height="152" fill="#6c2449" />

      {/* Awning: stripes with a scalloped edge */}
      {stripes.map((i) => {
        const x = 24 + i * 26;
        const colour = i % 2 === 0 ? '#f5a623' : '#f8f1e3';
        return (
          <g key={i} fill={colour}>
            <rect x={x} y="52" width="26" height="28" />
            <circle cx={x + 13} cy="80" r="13" />
          </g>
        );
      })}

      {/* Signboard with the app name. The board is the same size in every language;
          only the text size and position change a little, because Urdu letters are taller. */}
      <rect x="100" y="46" width="6" height="8" fill="#f8f1e3" />
      <rect x="254" y="46" width="6" height="8" fill="#f8f1e3" />
      <rect
        x="84"
        y="3"
        width="192"
        height="45"
        rx="6"
        fill="#f8f1e3"
        stroke="#f5a623"
        strokeWidth="2.5"
      />
      <text
        className="sign-text"
        x="180"
        y={small ? 37 : 33}
        textAnchor="middle"
        fontSize={small ? 21 : 20}
        fontWeight="800"
        fill="#5b1a3c"
      >
        {name}
      </text>

      {/* Window: shelves of tins and jars, sacks at the bottom */}
      <rect x="40" y="100" width="192" height="84" rx="4" fill="#2a0f20" />
      <rect className="glow" x="40" y="100" width="192" height="84" rx="4" fill="url(#gk-glow)" />
      <rect x="44" y="126" width="184" height="3" fill="#c98a3d" />
      <rect x="44" y="154" width="184" height="3" fill="#c98a3d" />
      {TINS.map(([x, w, h, c]) => (
        <rect key={`t${x}`} x={x} y={126 - h} width={w} height={h} rx="2" fill={c} />
      ))}
      {JARS.map(([x, w, h, c]) => (
        <g key={`j${x}`}>
          <rect x={x} y={154 - h} width={w} height={h} rx="3" fill={c} />
          <rect x={x + 2} y={154 - h - 4} width={w - 4} height="4" rx="1" fill="#c98a3d" />
        </g>
      ))}
      {[[50, '#f8f1e3'], [90, '#f5a623'], [130, '#f8f1e3']].map(([x, c]) => (
        <g key={`s${x}`}>
          <rect x={x} y="162" width="32" height="22" rx="9" fill={c} />
          <rect x={x + 11} y="159" width="10" height="5" rx="1" fill="#c98a3d" />
        </g>
      ))}
      <rect x="176" y="166" width="44" height="18" fill="#c98a3d" />
      <rect x="176" y="171" width="44" height="1.5" fill="#a56d28" />
      <rect x="176" y="177" width="44" height="1.5" fill="#a56d28" />
      <rect x="40" y="100" width="192" height="84" rx="4" fill="none" stroke="#c98a3d" strokeWidth="3" />

      {/* Counter opening with a hanging bulb */}
      <rect x="244" y="100" width="76" height="84" rx="4" fill="#2a0f20" />
      <rect className="glow" x="244" y="100" width="76" height="84" rx="4" fill="url(#gk-glow)" />
      <line x1="282" y1="100" x2="282" y2="114" stroke="#f8f1e3" strokeWidth="1.5" />
      <circle className="glow" cx="282" cy="118" r="20" fill="#f5a623" opacity="0.28" />
      <circle cx="282" cy="118" r="5.5" fill="#f5a623" />
      <rect x="244" y="100" width="76" height="84" rx="4" fill="none" stroke="#c98a3d" strokeWidth="3" />

      {/* Counter with the open khaata (ledger book) */}
      <rect x="240" y="156" width="84" height="28" fill="#c98a3d" />
      <rect x="236" y="152" width="92" height="6" rx="2" fill="#e0a24f" />
      <rect x="248" y="149" width="66" height="3" fill="#b5391b" />
      <rect x="250" y="138" width="31" height="11" fill="#f8f1e3" />
      <rect x="281" y="138" width="31" height="11" fill="#efe4cc" />
      <line x1="281" y1="138" x2="281" y2="149" stroke="#5b1a3c" strokeWidth="1" />
      <g stroke="#c9b99a" strokeWidth="0.8">
        <line x1="254" y1="141" x2="277" y2="141" />
        <line x1="254" y1="144" x2="277" y2="144" />
        <line x1="254" y1="147" x2="277" y2="147" />
        <line x1="285" y1="141" x2="308" y2="141" />
        <line x1="285" y1="144" x2="308" y2="144" />
        <line x1="285" y1="147" x2="308" y2="147" />
      </g>
      <g stroke="#5b1a3c" strokeWidth="1.2" strokeLinecap="round">
        <line x1="286" y1="140" x2="293" y2="140" />
        <line x1="286" y1="143" x2="296" y2="143" />
        <line x1="286" y1="146" x2="291" y2="146" />
      </g>
      <line x1="296" y1="147" x2="314" y2="134" stroke="#2b7a5f" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
