import type { Formularwert, Tracker } from '../types';

export function InputField({ item, value, onChange }: { item: Tracker; value: Formularwert; onChange: (value: Formularwert) => void }) {
  const label = <span className="field__label">{item.name}{item.einheit ? <small> ({item.einheit})</small> : null}</span>;
  if (item.typ === 'Ja/Nein') return <label className="field field--check"><input type="checkbox" checked={value === true} onChange={(event) => onChange(event.target.checked ? true : undefined)} />{label}</label>;
  if (item.typ === 'Mehrzeiliger Text' || item.typ === 'Mehrfachauswahl') return <label className="field">{label}<textarea value={Array.isArray(value) ? value.join(', ') : String(value ?? '')} onChange={(event) => onChange(event.target.value || undefined)} placeholder="Noch keine Angabe" rows={3} /></label>;
  if (item.typ === 'Auswahlliste') return <label className="field">{label}<select value={String(value ?? '')} onChange={(event) => onChange(event.target.value || undefined)}><option value="">Nicht angegeben</option>{(item.optionen || []).map((option) => <option value={option} key={option}>{option}</option>)}</select></label>;
  if (item.typ === 'Bewertung 0 bis 10') return <div className="rating">
    <label>{label}<input type="number" min="0" max="10" aria-label={item.name} placeholder="–" value={String(value??'')} onChange={e=>{
      const v=e.target.value;
      if(!v || (Number.isInteger(+v) && +v>=0 && +v<=10)) onChange(v||undefined);
    }}/><small>/ 10</small></label>
    <div>{Array.from({length:10},(_,i)=><button key={i} type="button" aria-label={item.name+' '+(i+1)} aria-pressed={Number(value)>=i+1} onClick={()=>onChange(String(i+1))}/>)}</div>
  </div>;
  const numberType = item.typ === 'Zahl' || item.typ === 'Dezimalzahl' || item.typ === 'Dauer';
  return <label className="field">{label}<input type={numberType ? 'number' : item.typ === 'Datum' ? 'date' : item.typ === 'Uhrzeit' ? 'time' : 'text'}  step={item.typ === 'Dezimalzahl' ? '0.1' : '1'} value={String(value ?? '')} onChange={(event) => onChange(event.target.value || undefined)} placeholder="Nicht angegeben" /></label>;
}
