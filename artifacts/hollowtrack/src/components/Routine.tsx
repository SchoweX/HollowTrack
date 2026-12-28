import { useEffect, useState } from 'react';
import {
  type Plan,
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

export function RoutineEditor({ plan, set }: { plan: Plan; set: (v: Plan) => void }) {
  const patch = (changes: Partial<Plan>) => set({ ...plan, ...changes });
  const rows = plan.tasks;
  function move(i: number, by: number) {
    const tasks = rows.slice();
    [tasks[i], tasks[i + by]] = [tasks[i + by], tasks[i]];
    patch({ tasks });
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
              (!rows.length || confirm('Aktuelle Aufgaben und Zeiten durch Vorlage ersetzen?'))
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
      <small>
        Jede Stufe enthält die Aufgaben der niedrigeren Stufen. Bereits begonnene Tage behalten ihre
        Aufgabenliste.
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
      {rows.map((r, i) => {
        const change = (v: Partial<typeof r>) =>
          patch({ tasks: rows.map((x) => (x === r ? { ...r, ...v } : x)) });
        return (
          <div className="ht-task-edit" key={r.id}>
            <input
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
            <div className="ht-flex">
              <button type="button" disabled={!i} onClick={() => move(i, -1)}>
                ↑ Hoch
              </button>
              <button type="button" disabled={i === rows.length - 1} onClick={() => move(i, 1)}>
                ↓ Runter
              </button>
              <button type="button" onClick={() => patch({ tasks: rows.filter((x) => x !== r) })}>
                Entfernen
              </button>
            </div>
          </div>
        );
      })}
      <button
        type="button"
        onClick={() =>
          patch({ tasks: [...rows, { name: '', level: 1, when: 'alle', id: newId('aufgabe') }] })
        }
      >
        ＋ Aufgabe hinzufügen
      </button>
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
    tasks: plan.tasks,
    done: [],
    free: [0, 6].includes(weekday(date)),
  };
  const { tasks, count, percent } = summary(s);
  const change = (v: Partial<Session>) => save(t.id + '::routine', JSON.stringify({ ...s, ...v }));
  const panel = (
    <div className="ht-new">
      <strong>{t.name}</strong>
      <div className="ht-flex">
        {levels.map((x, i) => (
          <button
            type="button"
            key={x}
            className={'ht-level l' + i}
            aria-pressed={s.level === i + 1}
            onClick={() => change({ level: i + 1 })}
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
          onChange={(e) => change({ free: e.target.value === '1' })}
        >
          <option value="0">Arbeitstag</option>
          <option value="1">Freier Tag</option>
        </select>
      </div>
      {percent == null ? (
        <small>Für diese Auswahl sind keine Aufgaben geplant.</small>
      ) : (
        <>
          <progress max="100" value={percent} />
          <small aria-live="polite">
            {count} von {tasks.length} erledigt · {percent} %
          </small>
        </>
      )}
      {tasks.map((x) => (
        <label key={x.id} className="ht-check">
          <input
            type="checkbox"
            checked={s.done.includes(x.id)}
            onChange={(e) =>
              change({
                done: e.target.checked ? [...s.done, x.id] : s.done.filter((k) => k !== x.id),
              })
            }
          />
          <span>{x.name}</span>
        </label>
      ))}
    </div>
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
