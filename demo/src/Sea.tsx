import { useEffect, useRef, useState, type RefObject } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { TOOLS, type Tool } from './registry';
import { calm, type ShellProps } from './types';

const TINT: Record<string, [string, string]> = {
  jwt: ['#ffb56b', '#ff6f91'], 'jwt-encode': ['#ff9ecb', '#c86bff'],
  json: ['#7ff5e6', '#2fb4ff'], 'json-extractor': ['#9dffb0', '#28d9c0'], 'json-diff': ['#8fd0ff', '#5a7bff'],
  'json-convert': ['#c3b4ff', '#7a6bff'], 'json-types': ['#7fffd9', '#2f9dff'],
};
/** The three parts of a token, one tentacle colour each. */
const PARTS = ['#fb7185', '#a78bfa', '#22d3ee'];
const WIDE = [[0.13, 0.32, 1.1], [0.3, 0.66, 1], [0.44, 0.26, 0.92], [0.55, 0.69, 1.12], [0.67, 0.3, 1.02], [0.89, 0.27, 0.8], [0.82, 0.7, 0.95]];

interface Jelly { t: Tool; x: number; y: number; r: number; seed: number }
interface Scene { jellies: Jelly[]; dive: boolean }

function drawJelly(g: CanvasRenderingContext2D, j: Jelly, t: number, lift: number) {
  const [c1, c2] = TINT[j.t.id] ?? TINT.json;
  const beat = Math.sin(t * 1.5 + j.seed * 2.1), sq = beat * 0.09;
  const rx = j.r * (1 - sq), ry = j.r * (0.82 + sq);
  const x = j.x + Math.sin(t * 0.35 + j.seed) * j.r * 0.08, y = j.y + Math.sin(t * 0.55 + j.seed * 1.7) * j.r * 0.12 - lift;
  if (y < -j.r * 4 || y > innerHeight + j.r * 2) return;
  g.save(); g.translate(x, y);
  g.globalCompositeOperation = 'lighter';
  const halo = g.createRadialGradient(0, 0, j.r * 0.2, 0, 0, j.r * 2.3);
  halo.addColorStop(0, c2 + '66'); halo.addColorStop(1, c2 + '00');
  g.fillStyle = halo; g.fillRect(-j.r * 2.3, -j.r * 2.3, j.r * 4.6, j.r * 4.6);
  g.lineCap = 'round';
  const jwt = j.t.group === 'jwt', n = jwt ? 12 : 10;
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1) * 2 - 1, len = j.r * (1.7 + 0.7 * Math.sin(i * 2.4 + j.seed));
    g.beginPath();
    for (let k = 0; k <= 14; k++) {
      const u = k / 14, px = f * rx * 0.82 * (1 - u * 0.25) + Math.sin(t * 1.3 - u * 4.5 + i * 0.7 + j.seed) * j.r * 0.17 * u;
      const py = ry * 0.12 + u * len * (1 - sq * 0.8);
      if (k) g.lineTo(px, py); else g.moveTo(px, py);
    }
    const c = jwt ? PARTS[Math.min(2, Math.floor(i / 4))] : i % 2 ? c1 : c2;
    const fade = g.createLinearGradient(0, 0, 0, len);
    fade.addColorStop(0, c + 'dd'); fade.addColorStop(1, c + '00');
    g.strokeStyle = fade; g.lineWidth = j.r * (i % 3 ? 0.022 : 0.05); g.stroke();
  }
  const bell = new Path2D();
  bell.moveTo(-rx, ry * 0.12);
  bell.bezierCurveTo(-rx * 1.04, -ry * 1.32, rx * 1.04, -ry * 1.32, rx, ry * 0.12);
  for (let i = 0; i < 6; i++) {
    const a = rx - (i + 0.5) * rx / 3, b = rx - (i + 1) * rx / 3;
    bell.quadraticCurveTo(a, ry * (0.32 + sq), b, ry * 0.12);
  }
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#04263dcc'; g.fill(bell);
  g.globalCompositeOperation = 'lighter';
  const skin = g.createRadialGradient(-rx * 0.25, -ry * 0.6, 0, 0, -ry * 0.25, rx * 1.15);
  skin.addColorStop(0, c1 + 'ee'); skin.addColorStop(0.45, c2 + '77'); skin.addColorStop(1, c1 + 'bb');
  g.fillStyle = skin; g.fill(bell); g.strokeStyle = c1; g.lineWidth = 1.5; g.stroke(bell);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#021320'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `600 ${j.r * (j.t.glyph.length > 4 ? 0.36 : 0.46)}px "JetBrains Mono", monospace`;
  g.fillText(j.t.glyph, 0, -ry * 0.36);
  g.restore();
}

function Water({ scene }: { scene: RefObject<Scene> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, g = cv.getContext('2d')!;
    const snow = Array.from({ length: 130 }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7, s: Math.random() * 6 }));
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0, last = 0, t = 3, lift = 0, v = 0, w = 0, h = 0;
    const frame = (now: number) => {
      const dt = still.matches ? 0 : Math.min(50, now - last || 16) / 1000; last = now; t += dt;
      const s = scene.current;
      if (s.dive) { v += dt * 3200; lift += v * dt; } else { v = 0; lift = 0; }
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < 5; i++) {
        const x = w * (0.08 + i * 0.2) + Math.sin(t * 0.2 + i * 2) * 40, a = 0.075 + 0.035 * Math.sin(t * 0.5 + i * 1.9);
        const f = g.createLinearGradient(0, 0, 0, h * 0.75);
        f.addColorStop(0, `rgba(150,235,255,${a})`); f.addColorStop(1, 'rgba(150,235,255,0)');
        g.fillStyle = f; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w * 0.06, 0); g.lineTo(x + w * 0.02, h * 0.75); g.lineTo(x - w * 0.16, h * 0.75); g.fill();
      }
      for (const p of snow) {
        p.y -= dt * p.z * (0.012 + v / 1400); if (p.y < 0) { p.y += 1; p.x = Math.random(); }
        g.globalAlpha = 0.25 + 0.5 * p.z * (0.5 + 0.5 * Math.sin(t + p.s)); g.fillStyle = '#c4f4ff';
        const stretch = 1 + v / 60;
        g.beginPath(); g.ellipse(p.x * w + Math.sin(t * 0.4 + p.s) * 8, p.y * h, p.z * 1.7, p.z * 1.7 * stretch, 0, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
      for (const j of s.jellies) drawJelly(g, { ...j, y: j.y - scrollY }, t, lift);
      raf = requestAnimationFrame(frame);
    };
    const size = () => {
      const d = Math.min(2, devicePixelRatio); w = innerWidth; h = innerHeight;
      cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
    };
    size(); raf = requestAnimationFrame(frame);
    addEventListener('resize', size);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); };
  }, [scene]);
  return <canvas ref={ref} className="water" aria-hidden />;
}

function useWindow() {
  const [s, set] = useState({ w: innerWidth, h: innerHeight });
  useEffect(() => {
    const f = () => set({ w: document.documentElement.clientWidth, h: innerHeight });
    f(); addEventListener('resize', f);
    return () => removeEventListener('resize', f);
  }, []);
  return s;
}

export default function Sea({ tool, body, open, home, search }: ShellProps) {
  const { w, h } = useWindow();
  const [dive, setDive] = useState(false);
  const timer = useRef(0);
  const scene = useRef<Scene>({ jellies: [], dive: false });
  useEffect(() => () => clearTimeout(timer.current), []);

  const wide = w >= 860, base = Math.min(w * 0.058, h * 0.095);
  const field: Jelly[] = TOOLS.map((t, i) => wide
    ? { t, x: WIDE[i][0] * w, y: 60 + WIDE[i][1] * (h - 130), r: base * WIDE[i][2], seed: i * 1.3 }
    : { t, x: w * (i % 2 ? 0.73 : 0.27), y: 190 + Math.floor(i / 2) * 230 + (i % 2) * 70, r: Math.min(54, w * 0.13), seed: i * 1.3 });
  const shown: Jelly[] = !tool ? field : wide ? [{ t: tool, x: w - 150, y: 205, r: 74, seed: 1 }] : [];
  useEffect(() => { scene.current = { jellies: shown, dive }; });

  const enter = (id: string) => {
    if (calm()) { open(id); return; }
    if (dive) return;
    setDive(true);
    timer.current = window.setTimeout(() => { open(id); setDive(false); }, 700);
  };
  return (
    <div className="deep" data-tool={tool ? '' : undefined}>
      <Water scene={scene} />
      <header>
        {tool ? <button onClick={home}><ArrowLeft size={18} aria-hidden />Surface</button> : <h1>Dev Tools</h1>}
        <button className="find" onClick={search}><Search size={18} aria-hidden />Search <kbd>⌘K</kbd></button>
      </header>
      {tool ? (
        <div className="seabed">
          <main className="panel">{body}</main>
          <nav aria-label="Tools">
            {TOOLS.map(t => <button key={t.id} style={{ color: t === tool ? TINT[t.id][0] : undefined }} aria-current={t === tool || undefined} onClick={() => open(t.id)}>{t.label}</button>)}
          </nav>
        </div>
      ) : (
        <main className="shoal" data-dive={dive || undefined} style={{ height: wide ? h - 156 : 1110 }}>
          {field.map(j => (
            <button key={j.t.id} style={{ left: j.x, top: j.y, width: Math.max(150, j.r * 2.3), height: j.r * 3.4, marginTop: -j.r * 1.15 - 40, paddingBottom: j.r * 2.2 }} onClick={() => enter(j.t.id)}>{j.t.label}</button>
          ))}
        </main>
      )}
    </div>
  );
}
