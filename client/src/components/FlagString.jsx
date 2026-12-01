// A string of little flags (bunting) across the top of a page, like the one over the shop on the login screen.
// It is only decoration, so screen readers skip it. The same tile repeats, so it fits any width.

const FLAG_COLOURS = ['#f5a623', '#5b1a3c', '#2b7a5f', '#b5391b']; // gold, plum, green, red
const SWAG = 52; // width of one dip of the string

export default function FlagString() {
  return (
    <svg className="flag-string" width="100%" height="40" aria-hidden="true" focusable="false">
      <defs>
        {/* One tile = four dips of the string, each with a flag hanging from the middle */}
        <pattern id="gk-flags" width={SWAG * 4} height="40" patternUnits="userSpaceOnUse">
          {FLAG_COLOURS.map((colour, i) => {
            const x = i * SWAG;
            return (
              <g key={colour}>
                <path d={`M${x} 3 Q${x + SWAG / 2} 19 ${x + SWAG} 3`} fill="none" stroke="#5b1a3c" strokeOpacity="0.45" strokeWidth="1.5" />
                <polygon points={`${x + SWAG / 2 - 10},11 ${x + SWAG / 2 + 10},11 ${x + SWAG / 2},31`} fill={colour} />
              </g>
            );
          })}
        </pattern>
      </defs>
      <rect width="100%" height="40" fill="url(#gk-flags)" />
    </svg>
  );
}
