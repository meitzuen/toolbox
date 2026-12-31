import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { byId } from './registry';
import Rack from './Rack';
import Stars from './Stars';
import Poster from './Poster';
import Search from './Search';

const THEMES = [
  { id: 'rack', name: 'A 模組機架', Shell: Rack },
  { id: 'stars', name: 'B 星圖', Shell: Stars },
  { id: 'poster', name: 'C 色塊海報', Shell: Poster },
] as const;

const readHash = () => {
  const [theme, ...rest] = location.hash.slice(1).split('-');
  const known = THEMES.find(t => t.id === theme);
  return { theme: known?.id ?? 'rack', tool: known ? byId.get(rest.join('-')) ?? null : null };
};

export default function App() {
  const [{ theme, tool }, setRoute] = useState(readHash);
  const [recent, setRecent] = useState(['json', 'uuid', 'curl', 'regex', 'base64']);
  const [searching, setSearching] = useState(false);
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const timer = useRef(0);

  useEffect(() => {
    const sync = () => { setRoute(readHash()); setSearching(false); };
    addEventListener('hashchange', sync);
    return () => removeEventListener('hashchange', sync);
  }, []);

  const open = useCallback((id: string) => {
    setSearching(false);
    setRecent(r => [...r.filter(x => x !== id), id].slice(-6));
    location.hash = `${theme}-${id}`;
  }, [theme]);
  const home = useCallback(() => { location.hash = theme; }, [theme]);
  const search = useCallback(() => setSearching(true), []);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.matches('input,textarea,select,[contenteditable]');
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearching(s => !s); }
      else if (e.key === '/' && !typing && !searching) { e.preventDefault(); setSearching(true); }
      else if (e.key === 'Escape' && !typing && !searching && tool) home();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [searching, tool, home]);

  useEffect(() => { scrollTo(0, 0); }, [tool, theme]);

  const onCopy = useCallback((text: string, id: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopyStatus(id);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopyStatus(null), 2000);
    }, () => undefined);
  }, []);

  const { Shell } = THEMES.find(t => t.id === theme)!;
  const body = tool && (
    <div className="tool" key={tool.id}>
      <Suspense fallback={<p>Loading {tool.label}</p>}><tool.View onCopy={onCopy} copyStatus={copyStatus} /></Suspense>
    </div>
  );
  return (
    <div className={`theme ${theme}`} data-g={tool?.group}>
      <Shell tool={tool} body={body} recent={recent} open={open} home={home} search={search} />
      <nav className="switch" aria-label="切換 demo">
        {THEMES.map(t => (
          <a key={t.id} href={`#${t.id}${tool ? `-${tool.id}` : ''}`} aria-current={t.id === theme ? 'page' : undefined}>{t.name}</a>
        ))}
      </nav>
      {searching && <Search onPick={open} onClose={() => setSearching(false)} />}
      {copyStatus && <div className="toast" role="status">Copied to clipboard</div>}
    </div>
  );
}
