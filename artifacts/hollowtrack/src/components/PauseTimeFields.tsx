export function PauseTimeFields({
  label,
  seconds,
  onChange,
}: {
  label: string;
  seconds: number;
  onChange: (seconds: number) => void;
}) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  const integer = (raw: string, maximum: number) =>
    Math.min(maximum, Math.max(0, Math.trunc(Number(raw) || 0)));
  return (
    <fieldset className="ht-duration">
      <legend>{label}</legend>
      <label>
        <input
          className="field-input"
          aria-label={label + ' Minuten'}
          type="number"
          inputMode="numeric"
          min="0"
          max="99"
          step="1"
          value={minutes}
          onFocus={e => e.currentTarget.select()}
          onChange={e => onChange(integer(e.currentTarget.value, 99) * 60 + rest)}
        />
        <span>Min.</span>
      </label>
      <label>
        <input
          className="field-input"
          aria-label={label + ' Sekunden'}
          type="number"
          inputMode="numeric"
          min="0"
          max="59"
          step="1"
          value={rest}
          onFocus={e => e.currentTarget.select()}
          onChange={e => onChange(minutes * 60 + integer(e.currentTarget.value, 59))}
        />
        <span>Sek.</span>
      </label>
    </fieldset>
  );
}
