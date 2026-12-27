/** Liane de lierre dessinée par calcul : rappel des feuillages de la salle. Purement décorative. */
export function Ivy({ seed = 1, length = 320, className = '' }: { seed?: number; length?: number; className?: string }) {
  let s = seed * 9301 + 49297; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280
  const amp = 10 + r() * 8, ph = r() * 6, X = (y: number) => 50 + Math.sin(y / 48 + ph) * amp * Math.min(1, y / 70)
  let d = 'M50 0'; for (let y = 8; y <= length; y += 8) d += ` L${X(y).toFixed(1)} ${y}`
  const leaves = []; const hues = ['#2c4735', '#3c5f43', '#527751', '#6f8f63']
  for (let y = 14, i = 0; y < length; y += 11 + r() * 8, i++) { const side = i % 2 ? 1 : -1, k = (.75 + r() * .6) * (1 - .45 * y / length); leaves.push([X(y), y, side * (52 + r() * 46), k, hues[Math.floor(r() * 4)]] as const) }
  return (
    <svg aria-hidden viewBox={`0 0 100 ${length + 20}`} className={'pointer-events-none ' + className} style={{ overflow: 'visible' }}>
      <g className="sway" style={{ animationDelay: `${-seed * 1.7}s` }}>
        <path d={d} fill="none" stroke="#2c4735" strokeWidth="1.3" />
        {leaves.map(([x, y, a, k, c], i) => <path key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(0)}) scale(${k.toFixed(2)})`} fill={c} d="M0 0 C-3 3 -9 2 -11 7 C-8 8 -8 10 -9 13 C-5 12 -3 15 0 22 C3 15 5 12 9 13 C8 10 8 8 11 7 C9 2 3 3 0 0Z" />)}
      </g>
    </svg>
  )
}
