// Drawn at 14.4 units per em of the 100 × 56 em camp, twice its size in both directions
const LEFT = -720, WIDTH = 2880, HORIZON = 290;

let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const r1 = (n: number) => Math.round(n * 10) / 10;

const stars = (count: number) => Array.from({ length: count }, () => `M${r1(LEFT + random() * WIDTH)} ${r1(-400 + random() * 620)}h.1`).join("");

function pines(base: number, min: number, max: number, step: number) {
  let d = "";
  for (let x = LEFT; x < LEFT + WIDTH; x += step * (0.6 + random() * 0.8)) {
    const h = min + random() * (max - min), w = h * 0.23, y = base - h;
    const right = [1, 2, 3, 4].map((i) => [w * i / 4, w * i / 4 * 0.55, y + h * i / 4.4]);
    d += `M${r1(x)} ${r1(y)}${right.map(([out, inner, at]) => `L${r1(x + out)} ${r1(at)}H${r1(x + inner)}`).join("")}V${base}H${r1(x - w * 0.55)}`;
    d += `${right.reverse().map(([out, inner, at]) => `L${r1(x - inner)} ${r1(at)}H${r1(x - out)}`).join("")}Z`;
  }
  return d;
}

const STARS = [stars(150), stars(110), stars(70)];
const FAR = pines(HORIZON + 30, 130, 250, 46);
const NEAR = pines(HORIZON + 50, 190, 350, 84);
const hill = (y: number, rise: number) => `M${LEFT} ${y + rise}Q720 ${y - rise} ${LEFT + WIDTH} ${y + rise}V1300H${LEFT}Z`;

/** Forest clearing at night: twinkling stars, drifting clouds and a shooting star now and then */
export default function Scenery() {
  return (
    <div className="wb-night" aria-hidden>
      <svg viewBox={`${LEFT} -403 ${WIDTH} 1612.8`}>
        <defs>
          <radialGradient id="wb-moon"><stop offset=".3" stopColor="#c9d8ff" stopOpacity=".28" /><stop offset="1" stopColor="#c9d8ff" stopOpacity="0" /></radialGradient>
          <radialGradient id="wb-cloud"><stop stopColor="#8fa3d1" stopOpacity=".2" /><stop offset="1" stopColor="#8fa3d1" stopOpacity="0" /></radialGradient>
          <linearGradient id="wb-trail"><stop stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" /></linearGradient>
        </defs>
        {STARS.map((d, i) => <path key={i} d={d} className="wb-stars" stroke="#dfe6ff" strokeWidth={1.8 + i * 0.7} strokeLinecap="round" style={{ animationDuration: `${3.4 + i * 1.7}s`, animationDelay: `${i * -2.1}s` }} />)}
        <circle cx="1250" cy="62" r="110" fill="url(#wb-moon)" />
        <path d="M1262 28a36 36 0 1 0 24 58a30 30 0 1 1-24-58z" fill="#e8eeff" />
        <rect className="wb-shooting" x="180" y="-40" width="130" height="2.4" rx="1.2" fill="url(#wb-trail)" />
        <g className="wb-clouds"><ellipse cx="260" cy="70" rx="420" ry="46" fill="url(#wb-cloud)" /><ellipse cx="1500" cy="130" rx="520" ry="52" fill="url(#wb-cloud)" /></g>
        <g className="wb-clouds wb-clouds-back"><ellipse cx="900" cy="20" rx="460" ry="40" fill="url(#wb-cloud)" /><ellipse cx="-200" cy="-120" rx="480" ry="60" fill="url(#wb-cloud)" /></g>
        <path d={FAR} fill="#13213a" />
        <path d={NEAR} fill="#0a1220" />
        <path d={hill(HORIZON + 20, 28)} fill="#17150f" />
        <path d={hill(HORIZON + 150, 65)} fill="#1e1a12" />
      </svg>
    </div>
  );
}
