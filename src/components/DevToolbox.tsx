import { Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { ArrowLeft, Check, Search } from 'lucide-react';
import { GROUPS, groupById, TOOLS, toolById, toolsOf } from '../tools';
import BlackHole, { type Scene } from './shell/BlackHole';
import Orbit, { type OrbitItem } from './shell/Orbit';
import ToolSearch from './shell/ToolSearch';

const FALL_MS = 600;

/** Addresses: `#/` everything, `#/group/json` one group, `#/json-diff` one tool. */
const readRoute = () => {
  const [first, second] = location.hash.replace(/^#\/?/, '').split('/');
  const tool = toolById.get(first) ?? null;
  const group = tool ? groupById.get(tool.group) ?? null : first === 'group' ? groupById.get(second) ?? null : null;
  return { tool, group };
};
const go = (path: string) => { location.hash = `#/${path}`; };

const wideQuery = matchMedia('(min-width: 860px)');
const useWide = () => useSyncExternalStore(
  cb => { wideQuery.addEventListener('change', cb); return () => wideQuery.removeEventListener('change', cb); },
  () => wideQuery.matches,
);

const DevToolbox = () => {
  const [{ tool, group }, setRoute] = useState(readRoute);
  const [falling, setFalling] = useState(false);
  const [searching, setSearching] = useState(false);
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const fallTimer = useRef(0);
  const copyTimer = useRef(0);
  const main = useRef<HTMLElement>(null);
  const wide = useWide();

  useEffect(() => {
    const sync = () => {
      clearTimeout(fallTimer.current);
      setFalling(false);
      setSearching(false);
      setRoute(readRoute());
    };
    addEventListener('hashchange', sync);
    return () => {
      removeEventListener('hashchange', sync);
      clearTimeout(fallTimer.current);
      clearTimeout(copyTimer.current);
    };
  }, []);

  const openTool = useCallback((id: string) => {
    setSearching(false);
    if (toolById.get(id) === readRoute().tool) return;
    if (readRoute().tool || matchMedia('(prefers-reduced-motion: reduce)').matches) { go(id); return; }
    setFalling(true);
    clearTimeout(fallTimer.current);
    fallTimer.current = window.setTimeout(() => go(id), FALL_MS);
  }, []);
  const up = useCallback(() => {
    const now = readRoute();
    go(now.tool && wideQuery.matches ? `group/${now.tool.group}` : '');
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.matches('input, textarea, select, [contenteditable]');
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearching(s => !s); }
      else if (searching || typing || e.defaultPrevented) return;
      else if (e.key === '/') { e.preventDefault(); setSearching(true); }
      else if (e.key === 'Escape' && location.hash.length > 2) up();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [searching, up]);

  const arrived = useRef(false);
  useEffect(() => {
    document.title = tool ? `${tool.label} | Dev Tools` : group ? `${group.title} | Dev Tools` : 'Dev Tools';
    const section = !tool && group ? document.getElementById(`group-${group.id}`) : null;
    if (section) section.scrollIntoView(); else scrollTo(0, 0);
    // Tab rows scroll sideways on phones: bring the current tool into view.
    const tab = document.querySelector<HTMLElement>('.tool-nav [aria-current]');
    const row = tab?.parentElement;
    if (tab && row) row.scrollLeft += tab.getBoundingClientRect().x - row.getBoundingClientRect().x - 16;
    if (arrived.current) main.current?.focus({ preventScroll: true });
    arrived.current = true;
  }, [tool, group]);

  const handleCopy = useCallback((text: string, id: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopyStatus(id);
      clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopyStatus(null), 2000);
    }, (err: unknown) => console.error('Copy failed', err));
  }, []);

  const orbiting = useMemo<OrbitItem[]>(() => group
    ? toolsOf(group.id)
    : GROUPS.map(g => ({ id: g.id, label: g.title, group: g.id, icon: g.icon, count: toolsOf(g.id).length })), [group]);

  const scene: Scene = falling ? 'fall' : tool ? 'tool' : group ? 'group' : 'home';
  const siblings = group ? toolsOf(group.id) : [];

  return (
    <div className="shell" data-g={group?.id}>
      <BlackHole scene={scene} />
      <header>
        <h1><a href="#/">Dev Tools</a></h1>
        {group && (wide || tool) && (
          <button onClick={up}><ArrowLeft size={18} aria-hidden />{tool && wide ? group.title : 'All groups'}</button>
        )}
        <button className="find" onClick={() => setSearching(true)}><Search size={18} aria-hidden />Search <kbd>Ctrl K</kbd></button>
      </header>

      {tool ? (
        <div className="horizon">
          <nav className="tool-nav" aria-label={`${group?.title} tools`}>
            {siblings.map((t, i) => (
              <a key={t.id} href={`#/${t.id}`} aria-current={t === tool ? 'page' : undefined}
                style={{ '--in': `${Math.round((1 - Math.cos((i - (siblings.length - 1) / 2) * 0.27)) * 170)}px` } as CSSProperties}>
                {t.label}
              </a>
            ))}
          </nav>
          <main className="panel" ref={main} tabIndex={-1}>
            <div className="tool" key={tool.id}>
              <Suspense fallback={<p>Loading {tool.label}…</p>}>
                <tool.View onCopy={handleCopy} copyStatus={copyStatus} />
              </Suspense>
            </div>
          </main>
        </div>
      ) : wide ? (
        <main ref={main} tabIndex={-1}>
          <Orbit key={group?.id ?? 'all'} items={orbiting} falling={falling}
            title={group?.title ?? `${TOOLS.length} tools`}
            hint={group ? 'Pick a tool' : 'Pick a group, or press / to search'}
            onPick={id => (group ? openTool(id) : go(`group/${id}`))} />
        </main>
      ) : (
        <main className="catalog" ref={main} tabIndex={-1} data-fall={falling || undefined}>
          {GROUPS.map(g => (
            <section key={g.id} id={`group-${g.id}`} data-g={g.id}>
              <h2>{g.title}</h2>
              <div>{toolsOf(g.id).map(t => (
                <button key={t.id} onClick={() => openTool(t.id)}><t.icon size={18} aria-hidden />{t.label}</button>
              ))}</div>
            </section>
          ))}
        </main>
      )}

      {searching && <ToolSearch onPick={openTool} onClose={() => setSearching(false)} />}
      {copyStatus && <div className="toast" role="status"><Check size={16} aria-hidden />Copied to clipboard</div>}
    </div>
  );
};

export default DevToolbox;
