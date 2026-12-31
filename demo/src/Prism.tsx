import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { TOOLS } from './registry';
import { SAMPLES } from './samples';
import { calm, type ShellProps } from './types';

const HUE = ['#ff4a4a', '#ff9330', '#ffe14a', '#4be37a', '#3fd4ff', '#6f8bff', '#c478ff'];
const TOKEN = SAMPLES.jwt[0];

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current!;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/** White light carrying a token goes in; one colour per tool comes out. `down` sends the fan to a row of tabs. */
function Light({ w, h, down, hot, tilt }: { w: number; h: number; down: boolean; hot: number; tilt: number }) {
  if (!w || !h) return null;
  const slim = w < 700;
  const s = down ? h * 0.62 : slim ? w * 0.46 : Math.min(h * 0.46, w * 0.27);
  const cx = down || slim ? w / 2 : w * 0.36, cy = down ? h * 0.36 : slim ? h * 0.2 : h * 0.5;
  const H = s * 0.866, top = [cx, cy - H * 0.56], bl = [cx - s / 2, cy + H * 0.44], br = [cx + s / 2, cy + H * 0.44];
  const on = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const below = down || slim;
  const entry = on(top, bl, 0.52 + tilt * 0.05);
  const from = [0, entry[1] + (down ? h * 0.12 : h * 0.13) + tilt * 40];
  const n = HUE.length;
  const rays = HUE.map((c, i) => {
    const a = below ? on(bl, br, 0.3 + 0.4 * i / (n - 1)) : on(top, br, 0.38 + 0.3 * i / (n - 1));
    const step = slim ? 56 : h * 0.108;
    const half = down ? w / n / 2 : slim ? 0 : step / 2;
    const end = down ? [w / n * (i + 0.5), h] : slim ? [w * (0.12 + 0.76 * i / (n - 1)), h * 0.42] : [w - Math.min(w * 0.33, 460), h / 2 + (i - (n - 1) / 2) * step];
    const p = below
      ? [[a[0] - 1.5, a[1]], [a[0] + 1.5, a[1]], [end[0] + (half || w * 0.063), end[1]], [end[0] - (half || w * 0.063), end[1]]]
      : [[a[0], a[1] - 1.5], [a[0], a[1] + 1.5], [end[0], end[1] + half], [w, end[1] + half], [w, end[1] - half], [end[0], end[1] - half]];
    return { c, a, end, d: p.map(q => q.map(v => v.toFixed(1)).join()).join(' ') };
  });
  const id = down ? 'd' : 'h';
  const angle = Math.atan2(entry[1] - from[1], entry[0] - from[0]) * 180 / Math.PI;
  return (
    <svg className="light" width={w} height={h} aria-hidden>
      <defs>
        {rays.map((r, i) => (
          <linearGradient key={r.c} id={`${id}${i}`} gradientUnits="userSpaceOnUse" x1={r.a[0]} y1={r.a[1]} x2={r.end[0]} y2={r.end[1]}>
            <stop offset="0" stopColor={r.c} /><stop offset="1" stopColor={r.c} stopOpacity={down ? 0.35 : 0.55} />
          </linearGradient>
        ))}
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".34" /><stop offset=".5" stopColor="#bcd4ff" stopOpacity=".07" /><stop offset="1" stopColor="#fff" stopOpacity=".2" /></linearGradient>
        <linearGradient id={`${id}b`}><stop offset="0" stopColor="#fff" stopOpacity=".25" /><stop offset="1" stopColor="#fff" /></linearGradient>
        <clipPath id={`${id}c`}><polygon points={`0,0 ${top} ${bl} 0,${h}`} /></clipPath>
      </defs>
      <g className="rays">{rays.map((r, i) => <polygon key={r.c} points={r.d} fill={`url(#${id}${i})`} opacity={hot < 0 ? 0.85 : hot === i ? 1 : 0.22} />)}</g>
      {rays.map(r => <line key={r.c} x1={entry[0]} y1={entry[1]} x2={r.a[0]} y2={r.a[1]} stroke="#fff" strokeOpacity=".22" strokeWidth="2" />)}
      <polygon points={`${top} ${br} ${bl}`} fill={`url(#${id}g)`} stroke="#fff" strokeOpacity=".75" strokeWidth="1.5" strokeLinejoin="round" />
      <polyline points={`${bl} ${top}`} stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <g transform={`translate(${from}) rotate(${angle})`}>
        <rect width={Math.hypot(entry[0] - from[0], entry[1] - from[1])} height="7" y="-3.5" fill={`url(#${id}b)`} />
        <rect className="pulse" width="70" height="7" y="-3.5" fill="#fff" />
      </g>
      {!down && !slim && <g clipPath={`url(#${id}c)`}><text className="token" transform={`translate(${from}) rotate(${angle})`} x="16" y="-16">{TOKEN.slice(0, 90)}</text></g>}
    </svg>
  );
}

export default function Prism({ tool, body, open, home, search }: ShellProps) {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const [hot, setHot] = useState(-1);
  const [tilt, setTilt] = useState(0);
  const [flash, setFlash] = useState<{ i: number; y: number } | null>(null);
  const timer = useRef<number[]>([]);
  useEffect(() => () => timer.current.forEach(clearTimeout), []);
  const at = tool ? TOOLS.indexOf(tool) : -1;
  const enter = (id: string, i: number, el: HTMLElement) => {
    if (calm()) { open(id); return; }
    if (flash) return;
    const r = el.getBoundingClientRect();
    setFlash({ i, y: (r.y + r.height / 2) / innerHeight * 100 });
    timer.current = [window.setTimeout(() => { setHot(-1); open(id); }, 430), window.setTimeout(() => setFlash(null), 800)];
  };
  const row = (down: boolean) => TOOLS.map((t, i) => (
    <button key={t.id} style={{ '--h': HUE[i] } as CSSProperties} aria-current={i === at || undefined}
      onPointerEnter={() => setHot(i)} onPointerLeave={() => setHot(-1)} onFocus={() => setHot(i)} onBlur={() => setHot(-1)}
      onClick={e => (down ? open(t.id) : enter(t.id, i, e.currentTarget))}>{!down && <t.icon size={22} aria-hidden />}{t.label}</button>
  ));
  return (
    <>
      <header>
        {tool ? <button onClick={home}><ArrowLeft size={18} aria-hidden />Full spectrum</button> : <h1>Dev Tools</h1>}
        <button className="find" onClick={search}><Search size={18} aria-hidden />Search <kbd>⌘K</kbd></button>
      </header>
      <div ref={ref} className={tool ? 'fan' : 'spectrum'}
        onPointerMove={e => { if (!tool && e.pointerType === 'mouse' && !calm()) setTilt(e.clientY / innerHeight * 2 - 1); }}>
        <Light w={w} h={h} down={!!tool} hot={hot >= 0 ? hot : at} tilt={tool ? 0 : tilt} />
        <nav aria-label="Tools">{row(!!tool)}</nav>
      </div>
      {tool && <main className="panel" style={{ '--h': HUE[at] } as CSSProperties}>{body}</main>}
      {flash && <div className="flash" style={{ '--h': HUE[flash.i], '--y': `${flash.y}%` } as CSSProperties} />}
    </>
  );
}
