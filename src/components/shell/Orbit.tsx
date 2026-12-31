import { useEffect, useRef } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { GroupId } from '../../tools';

export interface OrbitItem { id: string; label: string; group: GroupId; icon: LucideIcon; count?: number }

interface OrbitProps { items: OrbitItem[]; title: string; hint: string; falling: boolean; onPick: (id: string) => void }

/** Buttons riding an ellipse around the hole. The orbit pauses while the person aims at one. */
export default function Orbit({ items, title, hint, falling, onPick }: OrbitProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const buttons = [...el.querySelectorAll<HTMLElement>('button')];
    let raf = 0, last = 0, t = 0;
    const place = (now: number) => {
      const dt = last ? Math.min(60, now - last) : 16;
      last = now;
      if (!el.querySelector('button:hover, button:focus-visible')) t += dt / 1000;
      const w = el.clientWidth, h = el.clientHeight;
      buttons.forEach((b, i) => {
        const a = i / buttons.length * 2 * Math.PI - Math.PI / 2 + t * 0.035;
        const reach = Math.max(0, (w - b.offsetWidth) / 2 - 12);
        const x = Math.max(-reach, Math.min(reach, Math.cos(a) * Math.min(w * 0.4, 640)));
        b.style.setProperty('--x', `${x.toFixed(1)}px`);
        b.style.setProperty('--y', `${(Math.sin(a) * (h / 2 - 30)).toFixed(1)}px`);
      });
      if (!still.matches) raf = requestAnimationFrame(place);
    };
    const go = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(place); };
    go();
    addEventListener('resize', go);
    still.addEventListener('change', go);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', go);
      still.removeEventListener('change', go);
    };
  }, [items]);
  return (
    <div className="orbit" ref={ref} data-fall={falling || undefined}>
      <div className="core"><h2>{title}</h2><p>{hint}</p></div>
      {items.map(({ icon: Icon, ...item }) => (
        <button key={item.id} data-g={item.group} onClick={() => onPick(item.id)}>
          <Icon size={18} aria-hidden />{item.label}
          {item.count && <span className="count" aria-label={`${item.count} tools`}>{item.count}</span>}
        </button>
      ))}
    </div>
  );
}
