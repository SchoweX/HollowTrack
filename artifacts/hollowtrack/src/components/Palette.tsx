import { useState } from 'react';
import { categoryIcon, groups } from '../categoryIcons';
import type { Plan } from '../routines';
export type Meta = { icon: string; iconColor: string; info: string; routine?: Plan };
const colors = ['', '#79e3ff', '#b4a3ff', '#64e3bb', '#ffd487', '#ff9da8', '#eff7ff'];
export function Mark({
  item,
  fallback = 'FolderOpen',
}: {
  item: { icon?: string; iconColor?: string };
  fallback?: string;
}) {
  const Icon = categoryIcon(item.icon || fallback);
  return <Icon size={17} style={{ color: item.iconColor || undefined }} aria-hidden />;
}
export function Palette({
  value,
  set,
  expanded,
}: {
  value: Meta;
  set: (v: Meta) => void;
  expanded: boolean;
}) {
  const [open, toggle] = useState(expanded),
    [q, search] = useState('');
  const [recent, remember] = useState<string[]>(() => {
    try {
      const a = JSON.parse(localStorage.getItem('ht-icons') || '[]');
      return Array.isArray(a) ? a.filter((x) => typeof x === 'string').slice(0, 6) : [];
    } catch {
      return [];
    }
  });
  const select = (k: string) => {
    set({ ...value, icon: k });
    const a = [k, ...recent.filter((x) => x !== k)].slice(0, 6);
    remember(a);
    try {
      localStorage.setItem('ht-icons', JSON.stringify(a));
    } catch {}
    search('');
    toggle(false);
  };
  function choice(k: string) {
    return (
      <button
        key={k}
        type="button"
        aria-label={k}
        title={k}
        aria-pressed={value.icon === k}
        onClick={() => select(k)}
      >
        <Mark item={{ icon: k, iconColor: value.iconColor }} />
      </button>
    );
  }
  return (
    <div className="ht-new">
      <button type="button" aria-expanded={open} onClick={() => toggle(!open)}>
        <Mark item={value} /> Icon auswählen
      </button>
      {open && (
        <>
          <input
            type="search"
            placeholder="Symbol suchen"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <div className="ht-symbols">
            {!q && recent.length > 0 && (
              <>
                <small>Zuletzt verwendet</small>
                <div>{recent.map(choice)}</div>
              </>
            )}
            {Object.entries(groups).map(([group, list]) => {
              const names = Object.keys(list).filter((k) =>
                (group + ' ' + k).toLowerCase().includes(q.trim().toLowerCase()),
              );
              return names.length ? (
                <div key={group}>
                  <small>{group}</small>
                  <div>{names.map(choice)}</div>
                </div>
              ) : null;
            })}
          </div>
        </>
      )}
      <div className="ht-flex">
        {colors.map((c, i) => (
          <button
            type="button"
            aria-label={['Standardfarbe', 'Cyan', 'Violett', 'Grün', 'Gold', 'Rosa', 'Weiß'][i]}
            key={c}
            aria-pressed={value.iconColor === c}
            onClick={() => set({ ...value, iconColor: c })}
          >
            <span style={{ color: c, fontSize: 19 }}>{c ? '●' : '↺'}</span>
          </button>
        ))}
      </div>
      <label>
        Info (optional)
        <textarea
          rows={2}
          value={value.info}
          onChange={(e) => set({ ...value, info: e.target.value })}
          placeholder="Kurzer Hinweis zur Verwendung"
        />
      </label>
    </div>
  );
}
