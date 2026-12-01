// The shop, split into pieces and sprinkled around the screen (not one picture):
//   - a striped awning across the top
//   - a signboard hanging from it with the app name
//   - two lanterns
//   - a counter along the bottom with sacks, tins, jars and the open khaata book
// They sit on top of the street in HeroBackdrop.jsx. Plain SVG code (no image files).
// Where each piece goes on the screen is set in index.css (.scene-awning, .scene-sign ...).

// Jars on the counter: [x, height, colour]
const JARS = [[190, 28, '#f8f1e3'], [216, 22, '#f5a623'], [242, 30, '#f8f1e3']];

// name:  the words on the signboard (the app name in the chosen language)
// small: Urdu script letters are tall and curly, so they use a different size and position to sit in the middle of the sign
export default function ShopIllustration({ name = 'Gaahak Khaata', small = false }) {
  return (
    <>
      {/* Signboard (drawn first, so the awning covers the tops of its two strings) */}
      <svg className="scene-sign" viewBox="0 0 240 90" aria-hidden="true" focusable="false">
        <line x1="42" y1="0" x2="42" y2="30" stroke="#c98a3d" strokeWidth="3" />
        <line x1="198" y1="0" x2="198" y2="30" stroke="#c98a3d" strokeWidth="3" />
        <rect x="8" y="26" width="224" height="60" rx="8" fill="#f8f1e3" stroke="#f5a623" strokeWidth="3" />
        <text
          className="sign-text"
          x="120"
          y={small ? 69 : 64}
          textAnchor="middle"
          fontSize={small ? 26 : 24}
          fontWeight="800"
          fill="#5b1a3c"
        >
          {name}
        </text>
      </svg>

      {/* Awning: gold and cream stripes with a scalloped edge.
          The pattern repeats by itself, so it fills any width, phone or laptop. */}
      <svg className="scene-awning" width="100%" height="58" aria-hidden="true" focusable="false">
        <defs>
          <pattern id="gk-awning" width="52" height="58" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="26" height="44" fill="#f5a623" />
            <rect x="26" y="0" width="26" height="44" fill="#f8f1e3" />
            <circle cx="13" cy="44" r="13" fill="#f5a623" />
            <circle cx="39" cy="44" r="13" fill="#f8f1e3" />
          </pattern>
        </defs>
        <rect width="100%" height="58" fill="url(#gk-awning)" />
        <rect width="100%" height="6" fill="#c98a3d" />
      </svg>

      {/* Two lanterns hanging from the awning */}
      <svg className="scene-lantern lantern-left" viewBox="0 0 40 90" aria-hidden="true" focusable="false">
        <Lantern />
      </svg>
      <svg className="scene-lantern lantern-right" viewBox="0 0 40 90" aria-hidden="true" focusable="false">
        <Lantern />
      </svg>

      {/* Counter top, as wide as the screen */}
      <div className="scene-plank" />

      {/* Things on the counter */}
      <svg className="scene-counter" viewBox="0 0 400 84" aria-hidden="true" focusable="false">
        {/* Two sacks of grain */}
        <rect x="12" y="44" width="46" height="40" rx="14" fill="#f8f1e3" />
        <rect x="27" y="39" width="16" height="7" rx="2" fill="#c98a3d" />
        <rect x="54" y="52" width="40" height="32" rx="12" fill="#f5a623" />
        <rect x="66" y="47" width="14" height="7" rx="2" fill="#c98a3d" />

        {/* A pile of tins */}
        <rect x="116" y="68" width="28" height="16" rx="2" fill="#b5391b" />
        <rect x="146" y="68" width="28" height="16" rx="2" fill="#2b7a5f" />
        <rect x="131" y="52" width="28" height="16" rx="2" fill="#f5a623" />
        <rect x="116" y="73" width="28" height="3" fill="#f8f1e3" opacity="0.7" />
        <rect x="146" y="73" width="28" height="3" fill="#f8f1e3" opacity="0.7" />
        <rect x="131" y="57" width="28" height="3" fill="#f8f1e3" opacity="0.7" />

        {/* Jars with lids */}
        {JARS.map(([x, h, c]) => (
          <g key={x}>
            <rect x={x} y={84 - h} width="22" height={h} rx="4" fill={c} />
            <rect x={x + 2} y={84 - h - 5} width="18" height="5" rx="1.5" fill="#c98a3d" />
          </g>
        ))}

        {/* The open khaata book with a pen */}
        <rect x="288" y="76" width="104" height="8" rx="2" fill="#b5391b" />
        <rect x="292" y="58" width="48" height="20" fill="#f8f1e3" />
        <rect x="340" y="58" width="48" height="20" fill="#efe4cc" />
        <line x1="340" y1="58" x2="340" y2="78" stroke="#5b1a3c" strokeWidth="1.2" />
        <g stroke="#c9b99a" strokeWidth="1">
          <line x1="298" y1="64" x2="334" y2="64" />
          <line x1="298" y1="69" x2="334" y2="69" />
          <line x1="298" y1="74" x2="334" y2="74" />
          <line x1="346" y1="64" x2="382" y2="64" />
          <line x1="346" y1="69" x2="382" y2="69" />
        </g>
        <g stroke="#5b1a3c" strokeWidth="1.6" strokeLinecap="round">
          <line x1="348" y1="67" x2="358" y2="67" />
          <line x1="348" y1="72" x2="364" y2="72" />
        </g>
        <line x1="366" y1="76" x2="390" y2="54" stroke="#2b7a5f" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </>
  );
}

// One lantern: string, caps, a glowing body. Drawn on a 40 x 90 canvas.
function Lantern() {
  return (
    <>
      <line x1="20" y1="0" x2="20" y2="30" stroke="#c98a3d" strokeWidth="2" />
      <circle className="glow" cx="20" cy="56" r="26" fill="#f5a623" opacity="0.25" />
      <rect x="11" y="30" width="18" height="6" rx="2" fill="#c98a3d" />
      <rect x="8" y="36" width="24" height="34" rx="8" fill="#f5a623" />
      <rect x="13" y="42" width="14" height="22" rx="5" fill="#fff3cf" opacity="0.8" />
      <rect x="11" y="70" width="18" height="5" rx="2" fill="#c98a3d" />
    </>
  );
}
