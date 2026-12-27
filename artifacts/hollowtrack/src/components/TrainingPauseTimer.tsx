import {pauseFor} from './LevelSettings';
import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Square } from 'lucide-react';
import { timerConfig, useTimerTools } from './TrainingTools';
import { PauseTimeFields } from './PauseTimeFields';
import {
  DEFAULT_PAUSE_SECONDS,
  formatPause,
  loadPausePreferences,
  savePausePreferences,
  type PauseMode,
} from '../trainingPause';

const MODES: [PauseMode, string][] = [
  ['automatic', 'Automatisch'],
  ['manual', 'Manuell'],
  ['count', 'Pausezeit zählen'],
];

type Clock = {
  phase: 'idle' | 'running' | 'paused' | 'done' | 'stopped';
  elapsedMs: number;
  startedAt: number;
};
const idle = (): Clock => ({ phase: 'idle', elapsedMs: 0, startedAt: 0 });
function elapsed(clock: Clock) {
  return clock.elapsedMs + (clock.phase === 'running' ? Math.max(0, Date.now() - clock.startedAt) : 0);
}

export function TrainingPauseTimer({ trainingsart,offset=0 }: { trainingsart:string;offset?:number }) {
  const [preferences, setPreferences] = useState(loadPausePreferences);
  const { mode, manualSeconds } = preferences;
  const [config] = useState(timerConfig);
  const { prepare, ring } = useTimerTools(config);

  const automaticSeconds = trainingsart
    ? config.pauses[trainingsart] ?? DEFAULT_PAUSE_SECONDS[trainingsart] ?? 0
    : 0;
  
  const base=mode==='manual'?manualSeconds:automaticSeconds;
  const duration=pauseFor(base,offset);
  const isCount = mode === 'count';
  const limitMs = duration * 1000;

  const clockRef = useRef<Clock>(idle());
  const [clock, setClock] = useState<Clock>(clockRef.current);
  const [elapsedMs, setElapsedMs] = useState(0);

  function transition(next: Clock) {
    clockRef.current = next;
    setClock(next);
    setElapsedMs(next.elapsedMs);
  }

  function updatePreferences(next: typeof preferences) {
    transition(idle());
    setPreferences(next);
    savePausePreferences(next);
  }

  // Reset if the automatic duration changes because another training type is selected.
  useEffect(() => {
    transition(idle());
  }, [mode, isCount ? null : limitMs]);

  function finish() {
    // The ref is updated immediately, so an expiry and a pause click cannot both ring.
    if (clockRef.current.phase !== 'running') return;
    transition({ phase: 'done', elapsedMs: limitMs, startedAt: 0 });
    ring();
  }

  function start() {
    if (!isCount && duration <= 0) return;
    prepare();
    const previous = clockRef.current;
    transition({
      phase: 'running',
      elapsedMs: previous.phase === 'paused' ? previous.elapsedMs : 0,
      startedAt: Date.now(),
    });
  }

  function pause() {
    if (clockRef.current.phase !== 'running') return;
    const ms = elapsed(clockRef.current);
    if (!isCount && ms >= limitMs) {
      finish();
      return;
    }
    transition({ phase: 'paused', elapsedMs: ms, startedAt: 0 });
  }

  function stop() {
    // The count-up mode keeps the measured time visible until the next start.
    if (isCount) {
      transition({ phase: 'stopped', elapsedMs: elapsed(clockRef.current), startedAt: 0 });
    } else {
      transition(idle());
    }
  }

  useEffect(() => {
    if (clock.phase !== 'running') return;
    function tick() {
      if (clockRef.current.phase !== 'running') return;
      const ms = elapsed(clockRef.current);
      if (!isCount && ms >= limitMs) finish();
      else setElapsedMs(ms);
    }
    tick();
    const interval = window.setInterval(tick, 150);
    return () => window.clearInterval(interval);
  }, [clock.phase, limitMs, isCount]);

  const running = clock.phase === 'running';
  const displaySeconds = isCount
    ? Math.floor(elapsedMs / 1000)
    : Math.max(0, Math.ceil((limitMs - elapsedMs) / 1000));
  const label = clock.phase === 'done'
    ? 'Pause beendet'
    : clock.phase === 'stopped'
      ? 'Pause erfasst'
      : clock.phase === 'paused'
        ? 'Pausiert'
        : isCount ? 'Pausenzeit' : 'Pause';

  return (
    <>
      <div className="sport-pause-panel">
        <span className="field-label">Pausentimer</span>
        <div className="ht-pause-modes" role="group" aria-label="Timer-Modus">
          {MODES.map(([value, name]) => (
            <button
              key={value}
              type="button"
              className={'button' + (mode === value ? ' button--primary' : '')}
              aria-pressed={mode === value}
              onClick={() => {
                if (mode !== value) updatePreferences({ ...preferences, mode: value });
              }}
            >{name}</button>
          ))}
        </div>
        {mode === 'automatic' && (
          <div className="sport-pause-setting">
            {trainingsart && duration > 0 ? (
              <>
                <span>Pausenzeit</span>
                <strong>{formatPause(base)}</strong>
                <span className="sport-pause-setting__hint">aus Sport-Einstellungen</span>
              </>
            ) : (
              <span className="sport-pause-setting__hint">
                {trainingsart ? 'Pausenzeit in den Sport-Einstellungen festlegen.' : 'Trainingsart wählen.'}
              </span>
            )}
          </div>
        )}
        {mode === 'manual' && (
          <PauseTimeFields
            label="Manuelle Pausenzeit"
            seconds={manualSeconds}
            onChange={seconds => updatePreferences({ ...preferences, manualSeconds: seconds })}
          />
        )}

        {!isCount&&base>0&&<div className="sport-pause-setting">
          <span>Pause mit Stufe</span>
          <strong>{formatPause(duration)}</strong>
          <small>{duration>=base?'+':''}{duration-base} Sek.</small>
        </div>}
        {isCount && (
          <span className="sport-pause-setting__hint">Stoppuhr zählt die verstrichene Pausenzeit ab Start.</span>
        )}
      </div>
      {(isCount || duration > 0) && (
        <div className={'sport-pause-floating' + (running ? ' sport-pause-floating--running' : clock.phase === 'done' ? ' sport-pause-floating--done' : '')}>
          <span>{label}</span>
          <strong>{formatPause(displaySeconds)}</strong>
          <div className="sport-pause-floating__controls">
            <button
              type="button"
              className="sport-pause-floating__control"
              onClick={running ? pause : start}
              aria-label={running ? 'Pausentimer pausieren' : 'Pausentimer starten'}
              title={running ? 'Pause' : 'Start'}
            >{running ? <Pause size={18} /> : <Play size={18} />}</button>
            <button
              type="button"
              className="sport-pause-floating__control"
              onClick={stop}
              aria-label="Pausentimer stoppen"
              title="Stop"
            ><Square size={17} /></button>
          </div>
        </div>
      )}
    </>
  );
}
