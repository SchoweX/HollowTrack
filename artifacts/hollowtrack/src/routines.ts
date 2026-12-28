import type { Tagesdatensatz, Tracker } from './types';
import { newId } from './utils';
export type Task = { id: string; name: string; level: number; when: 'alle' | 'Arbeit' | 'Frei' };
export type Plan = { tasks: Task[]; days: number[]; from: string; until: string; alarm: string };
export type Session = { level: number; tasks: Task[]; done: string[]; free: boolean };
export const levels = ['Grundversorgung', 'Standard', 'Erweiterung'];
export const weekdays = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
export const templates = {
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
    validTasks(p.tasks) &&
    Array.isArray(p.days) &&
    p.days.length &&
    p.days.every((n) => Number.isInteger(n) && n >= 0 && n <= 6) &&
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
      validTasks(s.tasks) &&
      Array.isArray(s.done) &&
      s.done.every((v: unknown) => typeof v === 'string')
    )
      return s;
  } catch {}
  return undefined;
}
export function summary(s: Session) {
  const tasks = s.tasks.filter(
    (t) => t.level <= s.level && (t.when === 'alle' || t.when === (s.free ? 'Frei' : 'Arbeit')),
  );
  const count = tasks.filter((t) => s.done.includes(t.id)).length;
  return {
    tasks,
    count,
    percent: tasks.length ? Math.round((count * 100) / tasks.length) : undefined,
  };
}
export function sessionFor(t: Tracker, d?: Tagesdatensatz) {
  return readSession(d?.messwerte[t.id + '::routine']);
}
