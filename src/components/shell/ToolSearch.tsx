import { useEffect, useRef, useState } from 'react';
import { TOOLS } from '../../tools';

export default function ToolSearch({ onPick, onClose }: { onPick: (id: string) => void; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [at, setAt] = useState(0);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = TOOLS.filter(t => words.every(w => `${t.label} ${t.id}`.toLowerCase().includes(w)));
  const move = (d: number) => {
    if (!hits.length) return;
    const next = (at + d + hits.length) % hits.length;
    setAt(next);
    document.getElementById(`hit-${hits[next].id}`)?.scrollIntoView({ block: 'nearest' });
  };
  return (
    <dialog ref={ref} className="search" aria-label="Search tools" onClose={onClose}
      onClick={e => { if (e.target === ref.current) onClose(); }}>
      <input id="tool-search" autoFocus autoComplete="off" value={q} placeholder={`Search ${TOOLS.length} tools`} aria-label="Search tools"
        role="combobox" aria-expanded="true" aria-controls="hits" aria-activedescendant={hits[at] ? `hit-${hits[at].id}` : undefined}
        onChange={e => { setQ(e.target.value); setAt(0); }}
        onKeyDown={e => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
          else if (e.key === 'Enter' && hits[at]) { e.preventDefault(); onPick(hits[at].id); }
        }} />
      <div id="hits" role="listbox" aria-label="Tools">
        {hits.map((t, i) => (
          <button key={t.id} id={`hit-${t.id}`} role="option" aria-selected={i === at} tabIndex={-1} data-g={t.group}
            onMouseMove={() => setAt(i)} onClick={() => onPick(t.id)}>
            <t.icon size={18} aria-hidden /><span>{t.label}</span>
          </button>
        ))}
        {!hits.length && <p>No tool matches “{q}”. Try “json”, “diff” or “url”.</p>}
      </div>
    </dialog>
  );
}
