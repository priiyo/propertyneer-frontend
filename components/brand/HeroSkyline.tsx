/**
 * Decorative dusk skyline for hero panels: layered tower silhouettes with warm-lit windows over a
 * river reflection. Purely presentational (aria-hidden); deterministic so server and client match.
 */
function rand(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

type Tower = { x: number; w: number; h: number; crown: number; lit: number[] };

function towers(seed: number, count: number, minH: number, maxH: number, y0: number): Tower[] {
  const r = rand(seed);
  const out: Tower[] = [];
  let x = -20;
  for (let i = 0; i < count && x < 1240; i++) {
    const w = 46 + Math.round(r() * 70);
    const h = minH + Math.round(r() * (maxH - minH));
    const crown = Math.floor(r() * 4);
    const lit: number[] = [];
    const rows = Math.floor((h - 20) / 16);
    const cols = Math.max(2, Math.floor((w - 12) / 14));
    for (let k = 0; k < rows * cols; k++) if (r() < 0.32) lit.push(k);
    out.push({ x, w, h, crown, lit });
    x += w + 6 + Math.round(r() * 26);
  }
  void y0;
  return out;
}

const BACK = towers(11, 26, 90, 230, 0);
const FRONT = towers(47, 20, 140, 360, 0);

function Layer({ list, base, fill, windowFill, windowOpacity }: { list: Tower[]; base: number; fill: string; windowFill: string; windowOpacity: number }) {
  return (
    <g>
      {list.map((t, i) => {
        const top = base - t.h;
        const cols = Math.max(2, Math.floor((t.w - 12) / 14));
        return (
          <g key={i}>
            <rect x={t.x} y={top} width={t.w} height={t.h} fill={fill} />
            {t.crown === 1 && <polygon points={`${t.x},${top} ${t.x + t.w / 2},${top - 26} ${t.x + t.w},${top}`} fill={fill} />}
            {t.crown === 2 && <rect x={t.x + t.w / 2 - 1.5} y={top - 34} width={3} height={34} fill={fill} />}
            {t.crown === 3 && <rect x={t.x + 8} y={top - 12} width={t.w - 16} height={12} fill={fill} />}
            {t.lit.map((k) => {
              const cx = t.x + 7 + (k % cols) * 14;
              const cy = top + 12 + Math.floor(k / cols) * 16;
              return cy < base - 8 ? <rect key={k} x={cx} y={cy} width={7} height={8} rx={1} fill={windowFill} opacity={windowOpacity} /> : null;
            })}
          </g>
        );
      })}
    </g>
  );
}

export function HeroSkyline({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1200 640" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden focusable="false">
      <defs>
        <linearGradient id="hs-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#11100e" />
          <stop offset="0.45" stopColor="#152a23" />
          <stop offset="0.78" stopColor="#5a4426" />
          <stop offset="1" stopColor="#c49a52" />
        </linearGradient>
        <radialGradient id="hs-sun" cx="0.72" cy="0.78" r="0.4">
          <stop offset="0" stopColor="#f4ead3" stopOpacity="0.9" />
          <stop offset="0.35" stopColor="#d8b97a" stopOpacity="0.35" />
          <stop offset="1" stopColor="#d8b97a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hs-water" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#2a2216" />
          <stop offset="1" stopColor="#0c0b0a" />
        </linearGradient>
      </defs>
      <rect width="1200" height="640" fill="url(#hs-sky)" />
      <rect width="1200" height="640" fill="url(#hs-sun)" />
      {Array.from({ length: 40 }).map((_, i) => (
        <circle key={i} cx={(i * 137) % 1200} cy={(i * 59) % 220} r={i % 5 === 0 ? 1.3 : 0.7} fill="#f4ead3" opacity={0.25 + (i % 4) * 0.12} />
      ))}
      <Layer list={BACK} base={540} fill="#1d2a25" windowFill="#d8b97a" windowOpacity={0.35} />
      <Layer list={FRONT} base={560} fill="#0f1513" windowFill="#f4d48a" windowOpacity={0.8} />
      <rect y="560" width="1200" height="80" fill="url(#hs-water)" />
      {Array.from({ length: 22 }).map((_, i) => (
        <rect key={i} x={(i * 97) % 1200} y={572 + (i % 5) * 12} width={30 + (i % 4) * 18} height={1.5} fill="#d8b97a" opacity={0.18 + (i % 3) * 0.1} />
      ))}
    </svg>
  );
}
