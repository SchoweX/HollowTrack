import { useState } from 'react';
import type { Struktur, Tagesdatensatz } from '../types';
import { sessionFor, summary } from '../routines';
import { localDate } from '../utils';
import { recordValue } from '../records';
import { kostenSumme } from '../costLogic';
import { metricKey, unit } from '../trackerLogic';

type Series = {
  label: string;
  read: (d: Tagesdatensatz) => number | undefined;
  binary?: boolean;
  unit?: string;
};
function dateOffset(date: string, n: number) {
  const d = new Date(date + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString('sv-SE');
}
const numeric = (v: unknown) =>
  typeof v === 'boolean' ? Number(v) : typeof v === 'number' && Number.isFinite(v) ? v : undefined;
const fmt = (x: number) => x.toLocaleString('de-DE', { maximumFractionDigits: 2 });
const mean = (a: number[]) => a.reduce((s, n) => s + n, 0) / a.length;
export function correlation(pairs: number[][]) {
  const x = mean(pairs.map((p) => p[0])),
    y = mean(pairs.map((p) => p[1]));
  let xx = 0,
    yy = 0,
    xy = 0;
  for (const [a, b] of pairs) {
    xx += (a - x) ** 2;
    yy += (b - y) ** 2;
    xy += (a - x) * (b - y);
  }
  return pairs.length >= 3 && xx && yy ? xy / Math.sqrt(xx * yy) : undefined;
}
export function Insights({ structure, days }: { structure: Struktur; days: Tagesdatensatz[] }) {
  const [left, setLeft] = useState(''),
    [right, setRight] = useState(''),
    [period, setPeriod] = useState(30),
    [lag, setLag] = useState(0);
  const map = new Map<string, Series>();
  for (const t of structure.tracker) {
    if (t.archive || !t.aktiv) continue;
    const area = structure.bereiche.find(
      (a) => a.trackerIds.includes(t.id) && a.aktiv && !a.archive,
    );
    const category = structure.kategorien.find(
      (c) => area && c.bereichIds.includes(area.id) && !c.archive && c.aktiv,
    );
    if (!area || !category) continue;
    const label = t.name + ' · ' + category.name + ' / ' + area.name;
    if (t.trackerTyp === 'routine') {
      map.set(t.id, {
        label: 'Erfüllung · ' + label,
        unit: '%',
        read: (d) => {
          const s = sessionFor(t, d);
          return s && summary(s).percent;
        },
      });
      map.set(t.id + 'L', { label: 'Stufe · ' + label, read: (d) => sessionFor(t, d)?.level });
      for (const task of t.routine?.tasks ?? [])
        map.set(t.id + task.id, {
          label: task.name + ' · ' + label,
          binary: true,
          read: (d) => {
            const s = sessionFor(t, d);
            return s && summary(s).tasks.some((x) => x.id === task.id)
              ? Number(s.done.includes(task.id))
              : undefined;
          },
        });
    } else if (t.trackerTyp === 'kosten') {
      map.set(t.id, {
        label,
        unit: '€',
        read: (d) => {
          const rows = d.kostenBuchungen?.[t.id];
          return rows?.length ? kostenSumme(rows) / 100 : undefined;
        },
      });
    } else if (t.erfassungsart === 'saetze') {
      map.set(t.id, {
        label: label + ' · Satz 1',
        read: (d) => numeric(d.messwerte[t.id + '::satz-1']),
      });
      map.set(t.id + 'kg', {
        label: label + ' · Gewicht',
        unit: 'kg',
        read: (d) => numeric(d.messwerte[t.id + '::gewicht']),
      });
    } else if (['Zahl', 'Dezimalzahl', 'Dauer', 'Ja/Nein', 'Bewertung 0 bis 10'].includes(t.typ)) {
      map.set(t.id, {
        label,
        binary: t.typ === 'Ja/Nein',
        unit: t.einheit,
        read: (d) => numeric(recordValue(d, t)),
      });
    }
    for (const m of t.metrics ?? [])
      if (!m.hidden && m.kind !== 'Uhrzeit')
        map.set(metricKey(t, m), {
          label: m.name + ' · ' + label,
          unit: unit(m),
          read: (d) => numeric(d.messwerte[metricKey(t, m)]),
        });
  }
  map.set('sport-level', {
    label: 'Sport · Trainingsstufe',
    read: (d) => Number(d.ereignisse['sport-trainingsstufe']) || undefined,
  });
  const today = localDate();
  const range = days
    .filter((d) => d.datum <= today && (!period || d.datum >= dateOffset(today, 1 - period)))
    .sort((a, b) => a.datum.localeCompare(b.datum));
  const byDate = new Map(range.map((d) => [d.datum, d]));
  const a = map.get(left),
    b = map.get(right);
  const pairs: number[][] = [];
  if (a && b)
    for (const d of range) {
      const then = byDate.get(dateOffset(d.datum, lag));
      if (!then) continue;
      const x = a.read(d),
        y = b.read(then);
      if (x != null && y != null) pairs.push([x, y]);
    }
  const r = correlation(pairs);
  const buckets = new Map<number, number[]>();
  for (const [x, y] of pairs) {
    const group = buckets.get(x) ?? [];
    group.push(y);
    buckets.set(x, group);
  }
  function stats(m?: Series) {
    if (!m) return null;
    const entries = range.filter((d) => m.read(d) != null);
    if (!entries.length) return <small>Keine Angaben im Zeitraum</small>;
    const vals = entries.map((d) => m.read(d)!);
    if (!m.binary)
      return (
        <small>
          {m.label}
          <br />Ø {fmt(mean(vals))} {m.unit} · {entries.length} Tage
        </small>
      );
    let best = 0,
      run = 0;
    entries.forEach((d, i) => {
      run =
        vals[i] === 1 ? (i && dateOffset(entries[i - 1].datum, 1) === d.datum ? run + 1 : 1) : 0;
      best = Math.max(best, run);
    });
    return (
      <small>
        {m.label}
        <br />
        {vals.filter(Boolean).length} von {vals.length} erfasst als Ja · {fmt(mean(vals) * 100)} % ·
        Längste Serie {best} Tage
      </small>
    );
  }
  const picker = (id: string, set: (k: string) => void, disabled: string) => (
    <select value={id} onChange={(e) => set(e.target.value)}>
      <option value="">Messwert wählen</option>
      {[...map].map(([key, m]) => (
        <option disabled={key === disabled} key={key} value={key}>
          {m.label}
        </option>
      ))}
    </select>
  );
  return (
    <details className="ht-block ht-insights">
      <summary>Zusammenhänge & Routinen</summary>
      <div className="ht-new">
        <label>
          Zeitraum
          <select value={period} onChange={(e) => setPeriod(Number(e.target.value))}>
            {[7, 30, 90, 0].map((n) => (
              <option key={n} value={n}>
                {n ? n + ' Tage' : 'Gesamt'}
              </option>
            ))}
          </select>
        </label>
        <label>Erster Wert{picker(left, setLeft, right)}</label>
        {stats(a)}
        <label>Vergleichen mit{picker(right, setRight, left)}</label>
        {stats(b)}
        <label>
          Zweiter Wert am
          <select value={lag} onChange={(e) => setLag(+e.target.value)}>
            <option value="0">Gleichen Tag</option>
            <option value="1">Folgetag</option>
          </select>
        </label>
        {a && b && (
          <>
            <strong>{pairs.length} Wertepaare</strong>
            {buckets.size > 1 && buckets.size <= 10 && (
              <div className="ht-assoc">
                <small>Durchschnitt des zweiten Werts je Gruppe</small>
                {[...buckets]
                  .sort(([x], [y]) => x - y)
                  .map(([x, ys]) => (
                    <div key={x}>
                      <span>{a.binary ? (x ? 'Ja' : 'Nein') : fmt(x) + ' ' + (a.unit || '')}</span>
                      <b>
                        {b.binary
                          ? fmt(mean(ys) * 100) + ' %'
                          : fmt(mean(ys)) + ' ' + (b.unit ?? '')}
                      </b>
                      <small>{ys.length}×</small>
                    </div>
                  ))}
              </div>
            )}
            {r == null ? (
              <p>Mindestens drei vollständige Paare mit wechselnden Werten nötig.</p>
            ) : (
              <>
                <p>
                  Pearson r = {fmt(r)} ·{' '}
                  {Math.abs(r) < 0.1
                    ? 'Kaum linearer Zusammenhang'
                    : r > 0
                      ? 'Tendenziell gleichläufig'
                      : 'Tendenziell gegenläufig'}
                </p>
                <small>
                  Nur gemeinsam erfasste Werte. Kleine Stichproben sind unsicher. Ein Zusammenhang
                  belegt keine Ursache.
                </small>
              </>
            )}
          </>
        )}
      </div>
    </details>
  );
}
