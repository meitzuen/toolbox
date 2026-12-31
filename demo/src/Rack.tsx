import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { byId, GROUPS, toolsOf, type GroupId, type Tool } from './registry';
import type { ShellProps } from './types';

const RAILS: GroupId[][] = [['jwt', 'json'], ['gen'], ['postman', 'img'], ['lists'], ['enc']];
const HEX = '0123456789abcdef';
const rand = (n: number, set: string) => Array.from({ length: n }, () => set[Math.floor(Math.random() * set.length)]).join('');

/** Modules that have something real to show run live; the rest show a glyph. */
function useReadouts() {
  const read = () => ({
    timestamp: String(Math.floor(Date.now() / 1000)),
    uuid: `${rand(4, HEX)}-4${rand(3, HEX)}`,
    password: rand(8, 'abcdefghkmnpqrstuvwxyzACDEFGHJKLMNPQRTUVWXY34679!#%&*'),
    'date-calc': new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
    color: `#${rand(6, HEX)}`,
  } as Record<string, string>);
  const [live, setLive] = useState(read);
  useEffect(() => {
    const t = setInterval(() => setLive(read()), 1000);
    return () => clearInterval(t);
  }, []);
  return live;
}

function Module({ t, text, on, open }: { t: Tool; text: string; on: boolean; open: (id: string) => void }) {
  return (
    <button className="mod" data-g={t.group} data-id={t.id} data-on={on || undefined} onClick={() => open(t.id)}>
      <i className="screw" /><i className="screw" />
      <span className="lcd" aria-hidden style={t.id === 'color' ? { background: text, color: 'transparent' } : undefined}>{text}</span>
      <span className="name"><t.icon size={16} aria-hidden />{t.label}</span>
      <i className="led" /><i className="jack" />
    </button>
  );
}

interface Cable { d: string; g: GroupId; key: string }

function Wall({ recent, open }: Pick<ShellProps, 'recent' | 'open'>) {
  const box = useRef<HTMLDivElement>(null);
  const [cables, setCables] = useState<Cable[]>([]);
  const live = useReadouts();
  useLayoutEffect(() => {
    const el = box.current!;
    const draw = () => {
      const o = el.getBoundingClientRect();
      const at = (id: string) => {
        const r = el.querySelector(`[data-id="${id}"] .jack`)!.getBoundingClientRect();
        return [r.x - o.x + r.width / 2, r.y - o.y + r.height / 2];
      };
      setCables(recent.slice(1).map((id, i) => {
        const [x1, y1] = at(recent[i]), [x2, y2] = at(id);
        const sag = 50 + Math.hypot(x2 - x1, y2 - y1) * 0.22;
        return { key: `${recent[i]}>${id}`, g: byId.get(recent[i])!.group, d: `M${x1} ${y1}C${x1} ${y1 + sag} ${x2} ${y2 + sag} ${x2} ${y2}` };
      }));
    };
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
  }, [recent]);
  return (
    <div className="cabinet" ref={box}>
      {RAILS.map(groups => (
        <div className="rail" key={groups[0]}>
          {groups.map(g => (
            <section key={g} style={{ flexGrow: toolsOf(g).length }} aria-label={GROUPS.find(x => x.id === g)!.title}>
              <h2>{GROUPS.find(x => x.id === g)!.title}</h2>
              <div>{toolsOf(g).map(t => <Module key={t.id} t={t} text={live[t.id] ?? t.glyph} on={recent.includes(t.id)} open={open} />)}</div>
            </section>
          ))}
        </div>
      ))}
      <svg className="cables" aria-hidden>
        {cables.map(c => (
          <g key={c.key} data-g={c.g}>
            <path d={c.d} className="shade" /><path d={c.d} pathLength={1} className="wire" /><path d={c.d} className="shine" />
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function Rack({ tool, body, recent, open, home, search }: ShellProps) {
  return (
    <>
      <header>
        {tool ? <button className="key" onClick={home}><ArrowLeft size={18} aria-hidden />All modules</button> : <h1>Dev Tools</h1>}
        {!tool && <p>Cables link the tools you used last.</p>}
        <button className="key find" onClick={search}><Search size={18} aria-hidden />Search <kbd>⌘K</kbd></button>
      </header>
      {tool ? (
        <div className="bench">
          <nav aria-label="Modules in this group">
            {toolsOf(tool.group).map(t => (
              <button key={t.id} className="strip" data-g={t.group} aria-current={t === tool || undefined} onClick={() => open(t.id)}>
                <i className="led" /><t.icon size={16} aria-hidden />{t.label}
              </button>
            ))}
          </nav>
          <main className="panel"><i className="screw" /><i className="screw" /><i className="screw" /><i className="screw" />{body}</main>
        </div>
      ) : <main><Wall recent={recent} open={open} /></main>}
    </>
  );
}
