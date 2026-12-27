import type { Formularwert, Tracker } from '../types';

export function InputField({ item, value, onChange }: { item: Tracker; value: Formularwert; onChange: (value: Formularwert) => void }) {
  const label = <span className="field__label">{item.name}{item.einheit ? <small> ({item.einheit})</small> : null}</span>;

  if(item.typ==='Ja/Nein') return (
    <label className="field">{label}
      <select aria-label={item.name} value={String(value??'')}
        onChange={e=>onChange(e.target.value===''?undefined:e.target.value==='true')}>
        <option value="">Keine Angabe</option>
        <option value="true">Ja</option>
        <option value="false">Nein</option>
      </select>
    </label>
  );

  if(item.typ==='Mehrfachauswahl' && item.optionen?.length){
    const selected=Array.isArray(value)?value:
      typeof value==='string'?value.split(',').map(x=>x.trim()):[];

    return <fieldset>
      <legend>{label}</legend>
      {Array.from(new Set([...item.optionen,...selected])).map(x=>
        <label key={x} className="ht-tick">
          <input type="checkbox" checked={selected.includes(x)}
            onChange={e=>onChange(e.target.checked?
              [...selected,x]:selected.filter(v=>v!==x))}/>
          {x}
        </label>
      )}
    </fieldset>
  }
  if (item.typ === 'Mehrzeiliger Text' || item.typ === 'Mehrfachauswahl') return <label className="field">{label}<textarea value={Array.isArray(value) ? value.join(', ') : String(value ?? '')} onChange={(event) => onChange(event.target.value || undefined)} placeholder="Noch keine Angabe" rows={3} /></label>;
  if (item.typ === 'Auswahlliste') return <label className="field">{label}<select aria-label={item.name} value={String(value ?? '')} onChange={(event) => onChange(event.target.value || undefined)}><option value="">Nicht angegeben</option>{Array.from(new Set([...(item.optionen||[]),...(value?[String(value)]:[])])).map((option) => <option value={option} key={option}>{option}</option>)}</select></label>;
  if (item.typ === 'Bewertung 0 bis 10') return <div className="rating">
    <label>{label}<input type="number" min="0" max="10" aria-label={item.name} placeholder="–" value={String(value??'')} onChange={e=>{
      const v=e.target.value;
      if(!v || (Number.isInteger(+v) && +v>=0 && +v<=10)) onChange(v||undefined);
    }}/><small>/ 10</small></label>
    <div>{Array.from({length:10},(_,i)=><button key={i} type="button" aria-label={item.name+' '+(i+1)} aria-pressed={Number(value)>=i+1} onClick={()=>onChange(String(i+1))}/>)}</div>
  </div>;
  const numberType = item.typ === 'Zahl' || item.typ === 'Dezimalzahl' || item.typ === 'Dauer';
  return <label className="field">{label}<input type={numberType ? 'number' : item.typ === 'Datum' ? 'date' : item.typ === 'Uhrzeit' ? 'time' : 'text'}  step={item.typ==='Dezimalzahl'?'any':item.typ==='Uhrzeit'?'60':'1'} value={String(value ?? '')} onChange={(event) => onChange(event.target.value || undefined)} placeholder="Nicht angegeben" /></label>;
}
