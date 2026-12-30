import { RepeatEditor } from './RepeatEditor';
import { useEffect, useState, useRef } from 'react';
import {
  type Plan,
  type SavedPlan,
  type Task,
  copyPlan,
  dailyTasks,
  folderNames,
  validPlan,
  focusTasks,
  type Session,
  template,
  templates,
  levels,
  weekdays,
  weekday,
  summary,
  sessionFor,
  inWindow,
} from '../routines';
import type { Tracker, Tagesdatensatz } from '../types';
import type { Write } from './TrackerFields';
import { localDate, newId } from '../utils';

import { validRepeat, type Repeat } from '../schedule';

function repeatLabel(r?: Repeat) {
  if (!r) return 'Täglich';
  if (r.unit === 'optional') return 'Bei Bedarf';
  if (r.unit === 'weekdays')
    return (
      [1, 2, 3, 4, 5, 6, 0]
        .filter((n) => r.days.includes(n))
        .map((n) => weekdays[n])
        .join(', ') || 'Tage wählen'
    );
  if (r.every === 1)
    return r.unit === 'weeks' ? 'Wöchentlich' : r.unit === 'months' ? 'Monatlich' : 'Täglich';
  return (
    'Alle ' +
    r.every +
    ' ' +
    (r.unit === 'weeks' ? 'Wochen' : r.unit === 'months' ? 'Monate' : 'Tage')
  );
}

function BulkRepeat({
  items,
  days,
  apply,
}: {
  items: Task[];
  days: number[];
  apply: (v?: Repeat) => void;
}) {
  const initial = items[0]?.repeat;
  const mixed = items.some((t) => JSON.stringify(t.repeat) !== JSON.stringify(initial));
  const [editing, open] = useState(false);
  const [value, setValue] = useState<Repeat>();
  const valid =
    validRepeat(value) && (value?.unit !== 'weekdays' || value.days.some((n) => days.includes(n)));
  return editing ? (
    <div className="ht-new">
      <RepeatEditor value={value} set={setValue} allowed={days} />
      <small>
        Ersetzt die Wiederholung der aktuellen Aufgaben in diesem Ordner. Einzelne Aufgaben kannst
        du danach anpassen.
      </small>
      {!valid && <small role="alert">Bitte Intervall und Wochentage prüfen.</small>}
      <div className="ht-flex">
        <button type="button" onClick={() => open(false)}>
          Abbrechen
        </button>
        <button
          type="button"
          disabled={!valid}
          onClick={() => {
            apply(value);
            open(false);
          }}
        >
          Für alle übernehmen ({items.length})
        </button>
      </div>
    </div>
  ) : (
    <button
      type="button"
      onClick={() => {
        setValue(mixed ? undefined : initial);
        open(true);
      }}
    >
      Wiederholung für alle · {mixed ? 'Gemischt' : repeatLabel(initial)}
    </button>
  );
}

export function RoutineEditor({
  plan,
  set,
  saved,
  store,
}: {
  saved: SavedPlan[];
  store: (v: SavedPlan[]) => void;
  plan: Plan;
  set: (v: Plan) => void;
}) {
  const patch = (changes: Partial<Plan>) => set({ ...plan, ...changes });
  const rows = plan.tasks;
  const folders = folderNames(plan);
  const [draftFolder, setDraftFolder] = useState('');
  const [warning, warn] = useState('');
  const fresh = useRef<string>('');
  function createFolder() {
    const name = draftFolder.trim();
    if (!name) return;
    if (folders.some((x) => x.toLowerCase() === name.toLowerCase())) {
      warn('Diesen Unterordner gibt es schon.');
      return;
    }
    patch({ folders: [...folders, name] });
    setDraftFolder('');
    warn('');
  }
  function changeFolder(old: string, remove = false) {
    const name = remove ? '' : prompt('Unterordner umbenennen', old)?.trim();
    if (name == null || name === old || (!remove && !name)) return;
    if (remove && !confirm('„' + old + '“ entfernen? Die Aufgaben bleiben ohne Ordner erhalten.'))
      return;
    if (folders.some((x) => x !== old && x.toLowerCase() === name.toLowerCase())) {
      warn('Diesen Unterordner gibt es schon.');
      return;
    }
    warn('');
    patch({
      folders: folders.map((x) => (x === old ? name : x)).filter(Boolean),
      tasks: rows.map((x) => (x.group?.trim() === old ? { ...x, group: name } : x)),
    });
  }
  function addTask(group = '') {
    const id = newId('aufgabe');
    fresh.current = id;
    const siblings = rows.filter((t) => (t.group?.trim() || '') === group);
    const first = siblings[0]?.repeat;
    const repeat =
      group && siblings.every((t) => JSON.stringify(t.repeat) === JSON.stringify(first))
        ? first
        : undefined;
    patch({ folders, tasks: [...rows, { name: '', level: 1, when: 'alle', id, group, repeat }] });
  }
  const [title, setTitle] = useState('');
  const [notice, setNotice] = useState('');
  function saveTemplate() {
    const name = title.trim();
    if (!name || !validPlan(plan)) {
      alert('Vorlagenname, Aufgaben und Wochentage prüfen.');
      return;
    }
    if (saved.some((x) => x.name === name) && !confirm('Vorlage überschreiben?')) return;
    store([...saved.filter((x) => x.name !== name), { name, plan: copyPlan(plan) }]);
    setTitle('');
    setNotice('Vorlage „' + name + '“ vorgemerkt. Jetzt den Tracker speichern.');
  }
  function move(i: number, by: number) {
    const tasks = rows.slice();
    [tasks[i], tasks[i + by]] = [tasks[i + by], tasks[i]];
    patch({ folders, tasks });
  }
  return (
    <div className="ht-new">
      <strong>Routine einrichten</strong>
      <label>
        Vorlage laden
        <select
          value=""
          onChange={(e) => {
            const k = e.target.value as keyof typeof templates;
            if (
              k &&
              (!rows.length ||
                confirm(
                  'Liste und Zeiten ersetzen? Die neuen Aufgaben starten heute ohne Häkchen.',
                ))
            )
              set(template(k));
          }}
        >
          <option value="">Eigene Liste</option>
          {Object.keys(templates).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      <details className="ht-room">
        <summary>Eigene Vorlagen ({saved.length})</summary>
        {saved.map((v, i) => (
          <div className="ht-task-edit" key={v.name}>
            <strong>{v.name}</strong>
            <div className="ht-flex">
              <button
                type="button"
                onClick={() => {
                  if (
                    !rows.length ||
                    confirm(
                      'Liste und Zeiten ersetzen? Die Kopie startet mit neuen Aufgaben ohne Häkchen.',
                    )
                  ) {
                    set(copyPlan(v.plan));
                    setTitle(v.name);
                  }
                }}
              >
                Kopie laden
              </button>
              <button
                type="button"
                onClick={() => {
                  const name = prompt('Name der Kopie', v.name + ' (Kopie)')?.trim();
                  if (name && !saved.some((x) => x.name === name))
                    store([...saved, { name, plan: copyPlan(v.plan) }]);
                }}
              >
                Duplizieren
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirm('Vorlage entfernen? Bestehende Routinen bleiben erhalten.'))
                    store(saved.filter((_, j) => i !== j));
                }}
              >
                Entfernen
              </button>
            </div>
          </div>
        ))}
        <label>
          Vorlagenname
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <button type="button" onClick={saveTemplate}>
          Als Vorlage vormerken
        </button>
        <small role="status">{notice}</small>
        <small>
          Zum Bearbeiten eine Kopie laden und unter gleichem Namen vormerken. Änderungen an Vorlagen
          werden mit dem Tracker gespeichert.
        </small>
      </details>
      <small>
        Höhere Stufen enthalten die niedrigeren. Änderungen gelten ab heute. Frühere Tage bleiben
        erhalten.
      </small>
      <strong>Wochentage</strong>
      <div className="ht-flex">
        {[1, 2, 3, 4, 5, 6, 0].map((n) => (
          <button
            type="button"
            key={n}
            aria-pressed={plan.days.includes(n)}
            onClick={() =>
              patch({
                days: plan.days.includes(n) ? plan.days.filter((d) => d !== n) : [...plan.days, n],
              })
            }
          >
            {weekdays[n]}
          </button>
        ))}
      </div>
      {!plan.days.length && <small>Bitte die gewünschten Tage wählen.</small>}
      <div className="ht-flex">
        {(['from', 'until', 'alarm'] as const).map((key, i) => (
          <label key={key}>
            {['Anzeigen ab', 'Bis', 'In-App-Hinweis'][i]}
            <input
              type="time"
              value={plan[key]}
              onChange={(e) => patch({ [key]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <small>Zeiten sind optional. Erinnerungen erscheinen nur in der geöffneten App.</small>

      <strong>Unterordner ({folders.length})</strong>
      <div className="ht-flex">
        <label>
          Neuer Unterordner
          <input
            value={draftFolder}
            placeholder="z. B. Küche"
            onChange={(e) => {
              setDraftFolder(e.target.value);
              warn('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                createFolder();
              }
            }}
          />
        </label>
        <button
          style={{ alignSelf: 'end' }}
          type="button"
          disabled={!draftFolder.trim()}
          onClick={createFolder}
        >
          ＋ Anlegen
        </button>
      </div>
      {warning && <small role="alert">{warning}</small>}
      {[...folders, ''].map((f) => {
        const items = rows.filter((x) => (x.group?.trim() || '') === f);
        const label = f || 'Ohne Unterordner';
        return (
          <details key={f} className="ht-room ht-folder-edit" open={!f && !folders.length}>
            <summary>
              <strong>{label}</strong> · {items.length}
            </summary>
            <div className="ht-new">
              {items.length > 0 && (
                <BulkRepeat
                  key={JSON.stringify(items.map((x) => [x.id, x.repeat]))}
                  items={items}
                  days={plan.days}
                  apply={(repeat) =>
                    patch({
                      folders,
                      tasks: rows.map((x) => (items.includes(x) ? { ...x, repeat } : x)),
                    })
                  }
                />
              )}
              {f && (
                <div className="ht-flex">
                  <button type="button" onClick={() => changeFolder(f)}>
                    Umbenennen
                  </button>
                  <button type="button" onClick={() => changeFolder(f, true)}>
                    Ordner entfernen
                  </button>
                </div>
              )}
              <button
                type="button"
                aria-label={'Aufgabe hinzufügen in ' + label}
                onClick={() => addTask(f)}
              >
                ＋ Aufgabe hinzufügen
              </button>
              {items.map((r, pos) => {
                const i = rows.indexOf(r);
                const change = (v: Partial<typeof r>) =>
                  patch({ folders, tasks: rows.map((x) => (x === r ? { ...r, ...v } : x)) });
                return (
                  <div className="ht-task-edit" key={r.id}>
                    <input
                      ref={(node) => {
                        if (node && fresh.current === r.id) {
                          fresh.current = '';
                          node.focus();
                          node.scrollIntoView({ block: 'center' });
                        }
                      }}
                      required
                      placeholder="Aufgabe"
                      aria-label={'Aufgabe ' + (i + 1)}
                      value={r.name}
                      onChange={(e) => change({ name: e.target.value })}
                    />
                    <div className="ht-flex">
                      <select
                        aria-label="Ab Stufe"
                        value={r.level}
                        onChange={(e) => change({ level: Number(e.target.value) })}
                      >
                        {levels.map((x, j) => (
                          <option value={j + 1} key={x}>
                            Ab Stufe {j + 1}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Tagestyp"
                        value={r.when}
                        onChange={(e) => change({ when: e.target.value as typeof r.when })}
                      >
                        <option value="alle">Alle Tage</option>
                        <option value="Arbeit">Arbeitstag</option>
                        <option value="Frei">Freier Tag</option>
                      </select>
                    </div>
                    <label>
                      Unterordner
                      <select
                        aria-label={'Unterordner für Aufgabe ' + (i + 1)}
                        value={r.group?.trim() ?? ''}
                        onChange={(e) => change({ group: e.target.value })}
                      >
                        <option value="">Ohne Unterordner</option>
                        {folders.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </label>
                    <details className="ht-room">
                      <summary>
                        Wiederholung · {repeatLabel(r.repeat)}
                        {r.reward ? ' ★' : ''}
                      </summary>
                      <RepeatEditor
                        value={r.repeat}
                        allowed={plan.days}
                        set={(repeat) => change({ repeat })}
                      />
                      <label className="ht-star">
                        <input
                          type="checkbox"
                          checked={!!r.reward}
                          onChange={(e) => change({ reward: e.target.checked })}
                        />{' '}
                        Belohnungsaufgabe
                      </label>
                    </details>
                    <div className="ht-flex">
                      <button
                        type="button"
                        disabled={!pos}
                        onClick={() => move(i, rows.indexOf(items[pos - 1]) - i)}
                      >
                        ↑ Hoch
                      </button>
                      <button
                        type="button"
                        disabled={pos === items.length - 1}
                        onClick={() => move(i, rows.indexOf(items[pos + 1]) - i)}
                      >
                        ↓ Runter
                      </button>
                      <button
                        type="button"
                        onClick={() => patch({ folders, tasks: rows.filter((x) => x !== r) })}
                      >
                        Entfernen
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </details>
        );
      })}
    </div>
  );
}
export function useClock() {
  const [now, set] = useState(new Date());
  useEffect(() => {
    const tick = () => set(new Date());
    const id = setInterval(tick, 30000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return now.toTimeString().slice(0, 5);
}
export function Routine({
  t,
  d,
  date,
  save,
}: {
  t: Tracker;
  d?: Tagesdatensatz;
  date: string;
  save: Write;
}) {
  const time = useClock();
  const plan = t.routine;
  const prior = sessionFor(t, d);
  if (!plan || (!prior && !plan.days.includes(weekday(date)))) return null;
  const s: Session = prior ?? {
    level: 2,
    tasks: dailyTasks(plan, date),
    done: [],
    free: [0, 6].includes(weekday(date)),
  };
  const source = prior && date !== localDate() ? { tasks: s.tasks } : plan;
  if (!s.tasks.length && !folderNames(source).length)
    return <small>Heute sind keine Aufgaben fällig.</small>;
  const panel = (
    <RoutinePanel
      key={t.id + date}
      source={source}
      name={t.name}
      s={s}
      change={(v) => save(t.id + '::routine', JSON.stringify({ ...s, ...v }))}
    />
  );
  return date === localDate() && !inWindow(plan, time) ? (
    <details>
      <summary>{t.name} · außerhalb der Zeit</summary>
      {panel}
    </details>
  ) : (
    panel
  );
}

function RoutinePanel({
  source,
  name,
  s,
  change,
}: {
  source: Pick<Plan, 'tasks' | 'folders'>;
  name: string;
  s: Session;
  change: (v: Partial<Session>) => void;
}) {
  const { tasks, count, percent, optional } = summary(s);
  const [focus, setFocus] = useState(false);
  const [ids, setIds] = useState<string[]>([]);
  const [pulse, setPulse] = useState({ n: 0, bright: false, room: '' });
  const [pending, setPending] = useState('');
  const remaining = tasks.filter((x) => !s.done.includes(x.id));
  const rooms = folderNames(source);
  const reason = (x: Task) => {
    if (!s.tasks.some((t) => t.id === x.id)) return 'Heute nicht fällig';
    if (x.level > s.level) return 'Ab Stufe ' + x.level;
    return x.when === 'Frei' ? 'Nur an freien Tagen' : 'Nur an Arbeitstagen';
  };
  const inRoom = (room: string) => tasks.filter((t) => (t.group?.trim() || '') === room);
  const visible = ids.map((id) => remaining.find((x) => x.id === id)).filter((x): x is Task => !!x);
  function shuffle() {
    setIds(focusTasks(remaining, s.level, [], Math.random, ids).map((t) => t.id));
  }
  function toggle(x: Task, on: boolean) {
    if (pending) return;
    const done = on ? [...s.done, x.id] : s.done.filter((k) => k !== x.id);
    if (on && x.repeat?.unit !== 'optional')
      setPulse((v) => ({ n: v.n + 1, bright: !!x.reward, room: x.group?.trim() || '' }));
    if (focus && on && ids.includes(x.id)) {
      setPending(x.id);
    }
    change({ done });
  }
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => {
      setIds(focusTasks(remaining, s.level, ids).map((t) => t.id));
      setPending('');
    }, 210);
    return () => clearTimeout(timer);
  }, [pending]);
  const row = (x: Task, compact = false) => (
    <label
      key={x.id}
      className={'ht-check' + (compact ? ' ht-enter' : '') + (pending === x.id ? ' ht-exit' : '')}
    >
      <input
        type="checkbox"
        disabled={!!pending}
        checked={s.done.includes(x.id)}
        onChange={(e) => toggle(x, e.target.checked)}
      />
      <span>
        {compact && x.group && <small>{x.group}</small>}
        {x.name}
        {x.reward && <b aria-label="Belohnungsaufgabe"> ✧</b>}
      </span>
    </label>
  );
  const bar = (n: number, total: number, main = false, room?: string) => (
    <div
      className={'ht-xp' + (main ? ' ht-mainxp' : '')}
      role="progressbar"
      aria-label={main ? 'Gesamtfortschritt' : 'Fortschritt der Unterliste'}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={n}
      style={{ backgroundSize: 100 / total + '% 100%' }}
    >
      <div style={{ width: (100 * n) / total + '%' }}>
        {(main || (room === pulse.room && n === total)) && pulse.n > 0 && (
          <i key={pulse.n} className={pulse.bright ? 'ht-flare' : ''} />
        )}
      </div>
    </div>
  );
  function reset(v: Partial<Session>) {
    const next = { ...s, ...v };
    const open = summary(next).tasks.filter((x) => !next.done.includes(x.id));
    setPending('');
    if (focus) setIds(focusTasks(open, next.level, []).map((x) => x.id));
    change(v);
  }
  return (
    <div className="ht-new">
      <strong>{name}</strong>
      <div className="ht-flex">
        {levels.map((x, i) => (
          <button
            type="button"
            key={x}
            className={'ht-level l' + i}
            aria-pressed={s.level === i + 1}
            onClick={() => reset({ level: i + 1 })}
          >
            Stufe {i + 1}
          </button>
        ))}
      </div>
      <div className="ht-flex">
        <span>{levels[s.level - 1]}</span>
        <select
          aria-label="Tag für diese Routine"
          value={Number(s.free)}
          onChange={(e) => reset({ free: e.target.value === '1' })}
        >
          <option value="0">Arbeitstag</option>
          <option value="1">Freier Tag</option>
        </select>
      </div>
      {percent == null ? (
        <small>Für diese Auswahl sind keine festen Aufgaben geplant.</small>
      ) : (
        <>
          <div className="ht-score" aria-live="polite">
            {count} von {tasks.length} erledigt <strong>{percent} %</strong>
          </div>
          {bar(count, tasks.length, true)}
          {focus ? (
            <>
              <div className="ht-focus">
                {ids
                  .map((id) =>
                    tasks.find((t) => t.id === id && (id === pending || !s.done.includes(id))),
                  )
                  .map((x) => x && row(x, true))}
              </div>
              <div className="ht-flex">
                {remaining.length > visible.length && (
                  <button type="button" disabled={!!pending} onClick={shuffle}>
                    Andere Aufgaben anzeigen
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setPending('');
                    setFocus(false);
                  }}
                >
                  Alle Aufgaben anzeigen
                </button>
              </div>
            </>
          ) : (
            <>
              {!!remaining.length && (
                <button
                  type="button"
                  onClick={() => {
                    setIds(focusTasks(remaining, s.level, []).map((t) => t.id));
                    setFocus(true);
                  }}
                >
                  Fokusmodus
                </button>
              )}
            </>
          )}
        </>
      )}
      {(!focus || percent == null) && (
        <>
          {inRoom('').map((x) => row(x))}
          {rooms.map((room) => {
            const list = inRoom(room);
            const extras = optional.filter((x) => x.group?.trim() === room);
            const all = source.tasks.filter((x) => x.group?.trim() === room);
            const hidden = all.filter((x) => ![...list, ...extras].some((a) => a.id === x.id));
            const n = list.filter((t) => s.done.includes(t.id)).length;
            return (
              <details className="ht-room" key={room}>
                <summary>
                  {room} ·{' '}
                  {list.length
                    ? n + '/' + list.length
                    : extras.length
                      ? 'Bei Bedarf'
                      : all.length
                        ? 'Heute keine Aufgaben'
                        : 'Leer'}
                  {!!list.length && bar(n, list.length, false, room)}
                </summary>
                {list.map((x) => row(x))}
                {!!extras.length && (
                  <>
                    <small>Bei Bedarf · freiwillig</small>
                    {extras.map((x) => row(x))}
                  </>
                )}
                {hidden.map((x) => (
                  <small key={x.id}>
                    {x.name} · {reason(x)}
                  </small>
                ))}
                {!all.length && (
                  <small>In den Einstellungen kannst du hier Aufgaben hinzufügen.</small>
                )}
              </details>
            );
          })}
        </>
      )}
      {optional.some((x) => (focus && percent != null) || !x.group?.trim()) && (
        <details className="ht-room">
          <summary>Bei Bedarf · freiwillig</summary>
          {optional
            .filter((x) => (focus && percent != null) || !x.group?.trim())
            .map((x) => row(x, true))}
        </details>
      )}
    </div>
  );
}
