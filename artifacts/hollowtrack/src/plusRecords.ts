import type { Tagesdatensatz } from './types';

export type PlusEntry = { uid: string; name: string; kg: string; reps: string };

export function parsePlusEntries(raw: unknown): PlusEntry[] {
  if (typeof raw !== 'string') return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter((entry): entry is PlusEntry =>
      entry && ['uid', 'name', 'kg', 'reps'].every(key => typeof entry[key] === 'string'),
    );
  } catch {
    return [];
  }
}

export function readPlusEntries(day: Tagesdatensatz | undefined, trackerId: string): PlusEntry[] {
  return parsePlusEntries(day?.ereignisse?.[trackerId + '::plus']);
}
