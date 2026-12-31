import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { GROUPS, toolsOf, type GroupId } from './registry';
import { calm, type ShellProps } from './types';

export default function Poster({ tool, body, open, home, search }: ShellProps) {
  const [band, setBand] = useState<GroupId>('json');
  const [flood, setFlood] = useState<{ x: number; y: number; g: GroupId } | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const enter = (e: MouseEvent<HTMLButtonElement>, id: string, g: GroupId) => {
    if (calm()) { open(id); return; }
    if (flood) return;
    const r = e.currentTarget.getBoundingClientRect();
    setFlood({ x: e.clientX || r.x + r.width / 2, y: e.clientY || r.y + r.height / 2, g });
    timers.current = [window.setTimeout(() => open(id), 480), window.setTimeout(() => setFlood(null), 560)];
  };

  return (
    <>
      <header>
        {tool ? <button onClick={home}><ArrowLeft size={20} aria-hidden />All tools</button> : <h1>Dev Tools</h1>}
        <button className="find" onClick={search}><Search size={20} aria-hidden />Search <kbd>⌘K</kbd></button>
      </header>
      {tool ? (
        <div className="sheet">
          <nav aria-label="Tools in this group">
            {toolsOf(tool.group).map(t => (
              <button key={t.id} aria-current={t === tool || undefined} onClick={() => open(t.id)}>{t.label}</button>
            ))}
          </nav>
          <main>{body}</main>
        </div>
      ) : (
        <main className="bands">
          {GROUPS.map(g => (
            <section key={g.id} data-g={g.id} data-open={band === g.id || undefined}
              onPointerEnter={e => { if (e.pointerType === 'mouse') setBand(g.id); }}>
              <h2><button aria-expanded={band === g.id} onFocus={() => setBand(g.id)} onClick={() => setBand(g.id)}>{g.title}</button></h2>
              <div className="more" inert={band !== g.id}>
                <div>{toolsOf(g.id).map(t => (
                  <button key={t.id} onClick={e => enter(e, t.id, g.id)}><t.icon size={20} aria-hidden />{t.label}</button>
                ))}</div>
              </div>
            </section>
          ))}
        </main>
      )}
      {flood && <div className="flood" data-g={flood.g} style={{ '--x': `${flood.x}px`, '--y': `${flood.y}px` } as CSSProperties} />}
    </>
  );
}
