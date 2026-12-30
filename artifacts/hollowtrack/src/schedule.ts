export type Repeat = {
  unit: 'days' | 'weeks' | 'months' | 'weekdays' | 'optional';
  every: number;
  start: string;
  days: number[];
};
export const validDate = (s: string) =>
  typeof s === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s;
export function validRepeat(r?: Repeat) {
  return (
    r === undefined ||
    (!!r &&
      ['days', 'weeks', 'months', 'weekdays', 'optional'].includes(r.unit) &&
      Number.isInteger(r.every) &&
      r.every >= 1 &&
      r.every <= 999 &&
      validDate(r.start) &&
      Array.isArray(r.days) &&
      r.days.every((n) => Number.isInteger(n) && n >= 0 && n <= 6) &&
      (r.unit !== 'weekdays' || r.days.length > 0))
  );
}
export function due(r: Repeat | undefined, date: string, allowed = [0, 1, 2, 3, 4, 5, 6]) {
  if (!r || r.unit === 'optional') return true;
  if (!validRepeat(r)) return false;
  const day = 86400000,
    end = Date.parse(date),
    first = Date.parse(r.start);
  if (r.unit === 'weekdays') return r.days.includes(new Date(end).getUTCDay());
  if (end < first) return false;
  // Move a due date to the first scheduled routine day. Keep the original anchor.
  for (let time = end; time >= first && time > end - 7 * day; time -= day) {
    const at = new Date(time);
    if (time !== end && allowed.includes(at.getUTCDay())) break;
    if (r.unit === 'months') {
      const a = new Date(first),
        y = at.getUTCFullYear(),
        m = at.getUTCMonth();
      const delta = (y - a.getUTCFullYear()) * 12 + m - a.getUTCMonth();
      const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      if (delta % r.every === 0 && at.getUTCDate() === Math.min(last, a.getUTCDate())) return true;
    } else if (((time - first) / day) % (r.every * (r.unit === 'weeks' ? 7 : 1)) === 0) return true;
  }
  return false;
}
