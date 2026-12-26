const scoped = (key: string) => key;
/** Default countdown durations, all individually configurable. */
export const DEFAULT_PAUSE_SECONDS: Record<string, number> = {
  Hypertrophie: 120,
  Maximalkraft: 180,
  Kraftausdauer: 60,
  Techniktraining: 120,
  Deload: 120,
  Reha: 90,
  Mobility: 30,
  Ausdauer: 60,
  Zirkeltraining: 30,
  HIIT: 60,
};

export type PauseMode = 'automatic' | 'manual' | 'count';
export const MAX_PAUSE_SECONDS = 5999;
export function isPauseDuration(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= MAX_PAUSE_SECONDS;
}
export function formatPause(seconds: number): string {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

type Preferences = { mode: PauseMode; manualSeconds: number };
const preferencesKey = 'hollowtrack-pause-preferences';
export function loadPausePreferences(): Preferences {
  const initial: Preferences = { mode: 'automatic', manualSeconds: 120 };
  try {
    const saved = JSON.parse(localStorage.getItem(scoped(preferencesKey)) || '{}');
    return {
      mode: ['automatic', 'manual', 'count'].includes(saved.mode) ? saved.mode : initial.mode,
      manualSeconds: isPauseDuration(saved.manualSeconds) ? saved.manualSeconds : initial.manualSeconds,
    };
  } catch {
    return initial;
  }
}
export function savePausePreferences(preferences: Preferences) {
  try {
    localStorage.setItem(scoped(preferencesKey), JSON.stringify(preferences));
  } catch {
    // The timer remains usable even if persisting preferences is unavailable.
  }
}
