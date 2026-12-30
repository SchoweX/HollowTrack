import { type Repeat } from '../schedule';
import { weekdays } from '../routines';
import { localDate } from '../utils';
export function RepeatEditor({
  value: r,
  set,
  allowed,
}: {
  value?: Repeat;
  set: (r?: Repeat) => void;
  allowed?: number[];
}) {
  const start = r?.start ?? localDate();
  const key = !r
    ? 'daily'
    : r.unit === 'months' && [3, 6].includes(r.every)
      ? String(r.every)
      : r.unit;
  return (
    <div className="ht-new">
      <label>
        Wiederholung
        <select
          value={key}
          onChange={(e) => {
            const v = e.target.value;
            if (v === 'daily') return set(undefined);
            set({
              unit: v === '3' || v === '6' ? 'months' : (v as Repeat['unit']),
              every: Number(v) || 1,
              start,
              days: allowed ?? [1, 2, 3, 4, 5, 6, 0],
            });
          }}
        >
          <option value="daily">Täglich</option>
          <option value="weekdays">Bestimmte Wochentage</option>
          <option value="days">Alle X Tage</option>
          <option value="weeks">Wöchentlich / alle X Wochen</option>
          <option value="months">Monatlich / alle X Monate</option>
          <option value="3">Vierteljährlich</option>
          <option value="6">Halbjährlich</option>
          <option value="optional">Bei Bedarf</option>
        </select>
      </label>
      {r &&
        (r.unit === 'weekdays' ? (
          <div className="ht-flex">
            {[1, 2, 3, 4, 5, 6, 0].map((n) => (
              <button
                type="button"
                key={n}
                disabled={allowed && !allowed.includes(n)}
                aria-pressed={r.days.includes(n)}
                onClick={() =>
                  set({
                    ...r,
                    days: r.days.includes(n) ? r.days.filter((x) => x !== n) : [...r.days, n],
                  })
                }
              >
                {weekdays[n]}
              </button>
            ))}
          </div>
        ) : r.unit === 'optional' ? (
          <small>Freiwillig, zählt nicht zum Tagesziel.</small>
        ) : (
          <>
            <div className="ht-flex">
              <label>
                Alle ({r.unit === 'days' ? 'Tage' : r.unit === 'weeks' ? 'Wochen' : 'Monate'})
                <input
                  type="number"
                  min={1}
                  max={999}
                  required
                  value={r.every || ''}
                  onChange={(e) => set({ ...r, every: Number(e.target.value) })}
                />
              </label>
              <label>
                Ab
                <input
                  type="date"
                  required
                  value={start}
                  onChange={(e) => set({ ...r, start: e.target.value })}
                />
              </label>
            </div>
            {allowed && (
              <small>
                Fällt der Termin auf einen Tag ohne Routine, erscheint die Aufgabe am nächsten
                Routinetag.
              </small>
            )}
          </>
        ))}
    </div>
  );
}
