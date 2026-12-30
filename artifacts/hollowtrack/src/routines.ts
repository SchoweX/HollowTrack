import type { Tagesdatensatz, Tracker } from './types';
import { due, validRepeat, type Repeat } from './schedule';
import { newId } from './utils';
export type Task = {
  group?: string;
  reward?: boolean;
  repeat?: Repeat;
  id: string;
  name: string;
  level: number;
  when: 'alle' | 'Arbeit' | 'Frei';
};
export type Plan = {
  folders?: string[];
  tasks: Task[];
  days: number[];
  from: string;
  until: string;
  alarm: string;
};
export type Session = { level: number; tasks: Task[]; done: string[]; free: boolean };
export const levels = ['Grundversorgung', 'Standard', 'Erweiterung'];
export const weekdays = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
export const templates = {
  Sonntagsroutine: [
    'Küche|Geschirr einsammeln|Arbeitsflächen reinigen|Kühlschrank auswischen',
    'Wohnzimmer|Dinge wegräumen|Staubsaugen|Polster reinigen',
    'Schlafzimmer|Kleidung wegräumen|Bett beziehen|Schrank ordnen',
    'Badezimmer|Toilette und Waschbecken reinigen|Dusche und Spiegel reinigen|Armaturen entkalken',
    'Flur|Schuhe und Jacken ordnen|Boden wischen|Schuhschrank sortieren',
    'Wäsche|Schmutzwäsche sammeln|Waschen und aufhängen|Wäsche zusammenlegen',
    'Allgemein|Müll entsorgen|Vorräte prüfen|Eine Schublade ausmisten',
    'Wochenvorbereitung|Termine prüfen|Arbeitskleidung bereitlegen|Mahlzeiten planen',
  ],
  Morgenroutine: [
    'Wasser trinken|Frühstück essen oder Shake trinken|Arbeitsverpflegung einpacken|Getränke einpacken|Abendessen aus dem Tiefkühler in den Kühlschrank legen|Körperpflege|Schlüssel, Handy und Portemonnaie kontrollieren',
    'Frühstück für morgen vorbereiten|Küche kurz aufräumen|Tagesbedarf und Termine prüfen|HollowTrack aktualisieren',
    'Kleine Haushaltsaufgabe erledigen|Lebensmittelvorräte kontrollieren|Persönliche Tagesplanung',
  ],
  Abendroutine: [
    'Abendessen|Ausreichend trinken|Lebensmittel sicher verstauen|Benutztes Geschirr kurz ausspülen|Körperpflege',
    'Abwasch erledigen|Küchenarbeitsfläche freiräumen|Arbeitskleidung für morgen bereitlegen|Arbeitstasche vorbereiten|HollowTrack aktualisieren',
    '10 Minuten Haushaltsordnung|Wäsche kontrollieren|Kleine liegengebliebene Aufgabe erledigen|Nächsten Tag vorbereiten',
  ],
  Kochroutine: [
    'Zutaten bereitstellen|Behälter bereitstellen|Kochen|Wartezeiten für Abwasch nutzen|Portionieren|Mahlzeiten zügig abkühlen und einlagern|Kochgeschirr reinigen|Küche einsatzbereit hinterlassen',
  ],
};
export function template(key?: keyof typeof templates): Plan {
  if (key === 'Sonntagsroutine')
    return {
      ...template(),
      days: [0],
      tasks: templates[key].flatMap((row) => {
        const [group, ...items] = row.split('|');
        return items.map((name, i) => ({
          id: newId('aufgabe'),
          group,
          name,
          level: i + 1,
          when: 'alle' as const,
        }));
      }),
    };
  const tasks = (key ? templates[key] : []).flatMap((list, i) =>
    list
      .split('|')
      .map((name) => ({ id: newId('aufgabe'), level: i + 1, name, when: 'alle' as const })),
  );
  return {
    tasks,
    days: key === 'Kochroutine' ? [] : [1, 2, 3, 4, 5, 6, 0],
    from: '',
    until: '',
    alarm: '',
  };
}
export const weekday = (date: string) => new Date(date + 'T12:00:00').getDay();
export function inWindow(p: Plan, time: string) {
  const start = p.from || '00:00',
    end = p.until || '23:59';
  return start <= end ? start <= time && time <= end : time >= start || time <= end;
}
export function validTasks(a: unknown): a is Task[] {
  return (
    Array.isArray(a) &&
    a.length > 0 &&
    a.every(
      (t) =>
        t &&
        (t.group === undefined || typeof t.group === 'string') &&
        (t.reward === undefined || typeof t.reward === 'boolean') &&
        validRepeat(t.repeat) &&
        typeof t.id === 'string' &&
        t.id &&
        typeof t.name === 'string' &&
        t.name.trim() &&
        [1, 2, 3].includes(t.level) &&
        ['alle', 'Arbeit', 'Frei'].includes(t.when),
    ) &&
    new Set(a.map((t) => t.id)).size === a.length
  );
}
export function validPlan(p: Plan) {
  return (
    p &&
    (p.folders === undefined ||
      (Array.isArray(p.folders) && p.folders.every((x) => typeof x === 'string' && !!x.trim()))) &&
    validTasks(p.tasks) &&
    Array.isArray(p.days) &&
    p.days.length &&
    p.days.every((n) => Number.isInteger(n) && n >= 0 && n <= 6) &&
    p.tasks.every(
      (t) => t.repeat?.unit !== 'weekdays' || t.repeat.days.some((n) => p.days.includes(n)),
    ) &&
    [p.from, p.until, p.alarm].every(
      (v) => typeof v === 'string' && (!v || /^([01]\d|2[0-3]):[0-5]\d$/.test(v)),
    )
  );
}
export function readSession(raw: unknown): Session | undefined {
  if (typeof raw !== 'string') return;
  try {
    const s = JSON.parse(raw);
    if (
      s &&
      [1, 2, 3].includes(s.level) &&
      typeof s.free === 'boolean' &&
      (validTasks(s.tasks) || (Array.isArray(s.tasks) && s.tasks.length === 0)) &&
      Array.isArray(s.done) &&
      s.done.every((v: unknown) => typeof v === 'string')
    )
      return s;
  } catch {}
  return undefined;
}
export function summary(s: Session) {
  const active = s.tasks.filter(
    (t) => t.level <= s.level && (t.when === 'alle' || t.when === (s.free ? 'Frei' : 'Arbeit')),
  );
  const optional = active.filter((t) => t.repeat?.unit === 'optional');
  const tasks = active.filter((t) => t.repeat?.unit !== 'optional');
  const count = tasks.filter((t) => s.done.includes(t.id)).length;
  return {
    tasks,
    count,
    optional,
    percent: tasks.length ? Math.round((count * 100) / tasks.length) : undefined,
  };
}
export function sessionFor(t: Tracker, d?: Tagesdatensatz) {
  return readSession(d?.messwerte[t.id + '::routine']);
}

export type SavedPlan = { name: string; plan: Plan };
export function copyPlan(p: Plan): Plan {
  return { ...p, tasks: p.tasks.map((t) => ({ ...t, id: newId('aufgabe') })) };
}
export function dailyTasks(plan: Plan, date: string) {
  return plan.tasks.filter((t) => due(t.repeat, date, plan.days));
}
export function syncToday(days: Tagesdatensatz[], trackers: Tracker[], date: string) {
  const d = days.find((x) => x.datum === date);
  if (!d) return days;
  let next = d;
  for (const t of trackers) {
    if (
      !t.routine ||
      t.archive ||
      t.trackerTyp !== 'routine' ||
      !t.routine.days.includes(weekday(date))
    )
      continue;
    const old = sessionFor(t, d);
    if (!old) continue;
    const tasks = dailyTasks(t.routine, date);
    const key = t.id + '::routine';
    const updated = {
      ...old,
      tasks,
      done: old.done.filter((id) => t.routine!.tasks.some((x) => x.id === id)),
    };
    const raw = JSON.stringify(updated);
    if (raw === d.messwerte[key]) continue;
    if (next === d)
      next = { ...d, geaendertAm: new Date().toISOString(), messwerte: { ...d.messwerte } };
    const pct = summary(updated).percent;
    next.messwerte[key] = raw;
    if (pct === undefined) delete next.messwerte[t.id];
    else next.messwerte[t.id] = pct;
  }
  return next === d ? days : days.map((row) => (row === d ? next : row));
}
export function focusTasks(
  tasks: Task[],
  level: number,
  keep: string[],
  random = Math.random,
  avoid: string[] = [],
) {
  const slots = level === 1 ? [1, 1, 1] : level === 2 ? [1, 2, 2] : [1, 2, 3];
  const chosen = slots.map((_, i) => tasks.find((t) => t.id === keep[i]));
  const pool = tasks.filter((t) => !chosen.includes(t));
  function pick(n?: number) {
    const all = pool.filter((x) => !n || x.level === n);
    const fresh = all.filter((x) => !avoid.includes(x.id));
    const candidates = fresh.length ? fresh : all;
    const plain = candidates.filter((x) => !x.reward);
    const choices = plain.length && chosen.some((x) => x?.reward) ? plain : candidates;
    const t = choices[Math.floor(random() * choices.length)];
    if (t) pool.splice(pool.indexOf(t), 1);
    return t;
  }
  slots.forEach((n, i) => {
    if (!chosen[i]) chosen[i] = pick(n);
  });
  return chosen.map((t) => t ?? pick()).filter((t): t is Task => !!t);
}

export function folderNames(plan: Pick<Plan, 'tasks' | 'folders'>) {
  return Array.from(
    new Set(
      [...(plan.folders ?? []), ...plan.tasks.map((x) => x.group ?? '')]
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  );
}
export function scheduled(plan: Plan, date: string) {
  return (
    plan.days.includes(weekday(date)) &&
    (dailyTasks(plan, date).length > 0 || folderNames(plan).length > 0)
  );
}
