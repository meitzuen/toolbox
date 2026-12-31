import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { GROUPS, TOOLS, toolsOf, type GroupId } from './registry';
import { calm, type ShellProps } from './types';

const STEP = 36, HEAD = 62, GAP = 40;
const ZIG = [22, 78, 40, 96, 58, 12, 70, 34, 88];
const COLUMNS: Record<number, GroupId[][]> = {
  4: [['jwt', 'lists'], ['json', 'enc'], ['gen', 'img'], ['postman']],
  2: [['jwt', 'gen', 'postman', 'img'], ['json', 'lists', 'enc']],
  1: [['jwt', 'json', 'gen', 'postman', 'lists', 'enc', 'img']],
};

function chart(w: number, h: number) {
  const shown = new Set(GROUPS.map(g => g.id));
  const columns = COLUMNS[w >= 1080 ? 4 : w >= 640 ? 2 : 1].map(c => c.filter(g => shown.has(g))).filter(c => c.length);
  const n = columns.length, colW = w / n, inset = colW > 420 ? (colW - 300) / 2 : 24;
  const size = (g: GroupId) => HEAD + toolsOf(g).length * STEP;
  const need = columns.map(c => c.reduce((s, g) => s + size(g) + GAP, 0));
  const height = Math.max(h, ...need);
  const heads: { g: GroupId; x: number; y: number }[] = [];
  const pos: Record<string, { x: number; y: number }> = {};
  columns.forEach((col, c) => {
    const slack = (height - need[c]) / (col.length + 1);
    let y = slack + GAP / 2;
    col.forEach(g => {
      heads.push({ g, x: c * colW + inset, y });
      toolsOf(g).forEach((t, i) => { pos[t.id] = { x: c * colW + inset + ZIG[(i + c * 2) % 9], y: y + HEAD + i * STEP }; });
      y += size(g) + GAP + slack;
    });
  });
  return { height, heads, pos };
}

/** Slow flight through a star field; `warp` speeds it up while a star opens. */
function Sky({ warp }: { warp: RefObject<number> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, g = cv.getContext('2d')!;
    const pts = Array.from({ length: 520 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() * 0.95 + 0.05, m: Math.random() }));
    let raf = 0, w = 0, h = 0, px = 0, py = 0, tx = 0, ty = 0, speed = 0.00025;
    const draw = () => {
      g.clearRect(0, 0, w, h);
      speed += ((warp.current ? 0.022 : 0.00025) - speed) * 0.08;
      px += (tx - px) * 0.04; py += (ty - py) * 0.04;
      for (const p of pts) {
        const z0 = p.z;
        p.z -= speed;
        if (p.z <= 0.05) { p.z = 1; continue; }
        const k = 0.5 / p.z, k0 = 0.5 / z0;
        const x = w / 2 + (p.x * w - px * 40) * k, y = h / 2 + (p.y * h - py * 40) * k;
        if (x < 0 || x > w || y < 0 || y > h) continue;
        const r = Math.min(2.4, (0.35 + p.m * 0.7) * k);
        g.globalAlpha = Math.min(1, (1 - p.z) * 1.4) * (0.35 + p.m * 0.65);
        g.fillStyle = g.strokeStyle = p.m > 0.8 ? '#ffd9a8' : p.m > 0.55 ? '#a9e6ff' : '#ffffff';
        if (speed > 0.002) {
          g.lineWidth = r;
          g.beginPath();
          g.moveTo(w / 2 + (p.x * w - px * 40) * k0 * 0.94, h / 2 + (p.y * h - py * 40) * k0 * 0.94);
          g.lineTo(x, y); g.stroke();
        } else { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      }
      if (!still.matches) raf = requestAnimationFrame(draw);
    };
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const start = () => { cancelAnimationFrame(raf); draw(); };
    const size = () => {
      const d = Math.min(2, devicePixelRatio);
      w = innerWidth; h = innerHeight; cv.width = w * d; cv.height = h * d;
      g.setTransform(d, 0, 0, d, 0, 0); start();
    };
    const move = (e: PointerEvent) => { tx = e.clientX / w * 2 - 1; ty = e.clientY / h * 2 - 1; };
    size();
    addEventListener('resize', size); addEventListener('pointermove', move); still.addEventListener('change', start);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', size); removeEventListener('pointermove', move); still.removeEventListener('change', start);
    };
  }, [warp]);
  return <canvas ref={ref} className="sky" aria-hidden />;
}

export default function Stars({ tool, body, open, home, search }: ShellProps) {
  const warp = useRef(0);
  const map = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: innerWidth, h: innerHeight - 72 });
  const [dive, setDive] = useState<string | null>(null);
  const timer = useRef(0);
  const onMap = !tool;

  useLayoutEffect(() => {
    const el = map.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: innerHeight - 72 - 64 }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [onMap]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const enter = (id: string) => {
    if (calm()) { open(id); return; }
    if (dive) return;
    warp.current = 1; setDive(id);
    timer.current = window.setTimeout(() => { open(id); setDive(null); warp.current = 0; }, 650);
  };

  const { height, heads, pos } = chart(size.w, size.h);
  const links = (g: GroupId) => toolsOf(g).map(t => `${pos[t.id].x},${pos[t.id].y}`).join(' ');
  const target = dive ? pos[dive] : null;

  return (
    <>
      <div className="nebula" aria-hidden />
      <Sky warp={warp} />
      <header>
        {tool ? <button onClick={home}><ArrowLeft size={18} aria-hidden />Star map</button> : <h1>Dev Tools</h1>}
        <button className="find" onClick={search}><Search size={18} aria-hidden />Search <kbd>⌘K</kbd></button>
      </header>
      {tool ? (
        <div className="orbit">
          <nav aria-label="Tools in this constellation">
            <h2>{GROUPS.find(g => g.id === tool.group)!.title}</h2>
            {toolsOf(tool.group).map(t => (
              <button key={t.id} aria-current={t === tool || undefined} onClick={() => open(t.id)}><i />{t.label}</button>
            ))}
          </nav>
          <main className="panel">{body}</main>
        </div>
      ) : (
        <main ref={map} className="map" data-dive={dive ? '' : undefined}
          style={{ height, transformOrigin: target ? `${target.x}px ${target.y}px` : undefined }}>
          <svg aria-hidden>{GROUPS.map(g => <polyline key={g.id} data-g={g.id} points={links(g.id)} pathLength={1} />)}</svg>
          {heads.map(({ g, x, y }) => <h2 key={g} data-g={g} style={{ left: x, top: y }}>{GROUPS.find(t => t.id === g)!.title}</h2>)}
          {TOOLS.map(t => (
            <button key={t.id} data-g={t.group} style={{ left: pos[t.id].x, top: pos[t.id].y }} onClick={() => enter(t.id)}><i />{t.label}</button>
          ))}
        </main>
      )}
    </>
  );
}
