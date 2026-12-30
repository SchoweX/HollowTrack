import {Routine} from './Routine'
import {Mark} from './Palette'
import {Rating} from './Rating';
import {Dumbbell} from 'lucide-react';
import {Plus} from './TrainingTools';
import {useState} from 'react';
import type {Tracker,Tagesdatensatz,Formularwert} from '../types';
import {metricKey,unit} from '../trackerLogic';
import {InputField} from './InputField';
import type {Extra,Metric} from '../types';
import {newId} from '../utils';

export function ExtraEditor({draft,set,notes,choices,hideUnit}:{
  draft:Extra;set:(v:Extra)=>void;notes:boolean;choices:boolean;hideUnit?:boolean
}){
  const fields=draft.metrics??[];
  function update(id:string,p:Partial<Metric>){
    set({...draft,metrics:fields.map(m=>m.id===id?{...m,...p}:m)});
  }
  function move(i:number,j:number){
    const a=[...fields];
    [a[i],a[j]]=[a[j],a[i]];
    set({...draft,metrics:a});
  }
  return <div className="ht-fields">
    {notes?<>
      <p>Die Notiz funktioniert auch ohne Messfelder.</p>
      {fields.map((m,i)=>m.hidden?
        <button type="button" className="button" key={m.id}
          onClick={()=>update(m.id,{hidden:false})}>
          {m.name} wieder einblenden
        </button>:
        <fieldset key={m.id}>
          <legend>Messfeld {i+1}</legend>
          <label>Name
            <input required pattern=".*\S.*" placeholder="z. B. Anstrengung"
              value={m.name} onChange={e=>update(m.id,{name:e.target.value})}/>
          </label>
          <label>Format
            <select value={m.kind} onChange={e=>update(m.id,{
              kind:e.target.value as Metric['kind'],min:1,max:10,unit:''})}>
              {['Bewertung','Zahl','Dezimalzahl','Dauer','Uhrzeit'].map(k=>
                <option key={k}>{k}</option>)}
            </select>
          </label>
          {m.kind==='Bewertung'?<div className="tracker-actions">
            {(['min','max'] as const).map(k=>
              <label key={k}>{k==='min'?'Von':'Bis'}
                <input type="number" required min={k==='max'?(m.min??0)+1:undefined}
                  value={m[k]??''} onChange={e=>update(m.id,{
                    [k]:e.target.value===''?undefined:+e.target.value})}/>
              </label>)}
          </div>:m.kind!=='Uhrzeit'&&<label>Einheit
            <input placeholder={m.kind==='Dauer'?'min':'z. B. kg'}
              value={m.unit??''} onChange={e=>update(m.id,{unit:e.target.value})}/>
          </label>}
          <div className="tracker-actions">
            <button type="button" disabled={!i} onClick={()=>move(i,i-1)}>↑</button>
            <button type="button" disabled={i===fields.length-1}
              onClick={()=>move(i,i+1)}>↓</button>
            <button type="button" onClick={()=>m.name.trim()?
              update(m.id,{hidden:true}):
              set({...draft,metrics:fields.filter(f=>f.id!==m.id)})}>
              {m.name.trim()?'Ausblenden':'Entfernen'}
            </button>
          </div>
        </fieldset>)}
      <button className="button" type="button" onClick={()=>set({...draft,
        metrics:[...fields,{id:newId('wert'),name:'',kind:'Bewertung',min:1,max:10}]
      })}>＋ Messfeld hinzufügen</button>
    </>:choices?<label>Antworten · eine pro Zeile
      <textarea required rows={4} value={draft.optionen?.join('\n')??''}
        onChange={e=>set({...draft,optionen:e.target.value.split('\n')})}/>
    </label>:hideUnit?null:<label>Einheit (optional)
      <input value={draft.einheit??''} onChange={e=>set({...draft,einheit:e.target.value})}/>
    </label>}
    <label className="ht-tick">
      <input type="checkbox" checked={!!draft.notePlus}
        onChange={e=>set({...draft,notePlus:e.target.checked?'kurz':undefined})}/>
      Notiz+
    </label>
    {draft.notePlus&&<select aria-label="Notizformat" value={draft.notePlus}
      onChange={e=>set({...draft,notePlus:e.target.value as Extra['notePlus']})}>
      <option value="kurz">Einzeilig</option>
      <option value="lang">Mehrzeilig</option>
    </select>}
  </div>;
}

export type Write=(id:string,v:Formularwert)=>void;

function Measure({m,v,save}:{
  m:Metric;v:Formularwert;save:(v:string)=>void
}){
  const [raw,set]=useState(String(v??''));
  const rating=m.kind==='Bewertung';
  if(rating)return <Rating name={m.name} min={m.min??1} max={m.max??10}
    value={v} save={n=>save(n==null?'':String(n))}/>;
  const invalid=raw!==''&&(
    (rating&&(!Number.isInteger(+raw)||+raw<(m.min??1)||+raw>(m.max??10)))||
    (m.kind==='Zahl'&&!Number.isInteger(+raw))
  );

  return <label>
    {m.name}{unit(m)?' ('+unit(m)+')':''}
    <input type={m.kind==='Uhrzeit'?'time':'number'}
      min={rating?m.min??1:undefined}
      max={rating?m.max??10:undefined}
      step={m.kind==='Dezimalzahl'||m.kind==='Dauer'?'any':m.kind==='Uhrzeit'?60:1}
      value={raw}
      onChange={e=>{
        set(e.target.value);
        if(e.target.validity.valid)save(e.target.value);
      }}
      onBlur={e=>{if(!e.target.validity.valid)set(String(v??''))}}/>
    {invalid&&<small>Ungültiger Wert · nicht gespeichert</small>}
  </label>;
}

export function TrackerFields({t,days,date,save,training}:{training?:Training;
  t:Tracker;days:Tagesdatensatz[];date:string;save:Write
}){
  const d=days.find(day=>day.datum===date);
  const val=d?.messwerte??{};
  const key=t.id+'::notiz';
  const value=val[t.id]??d?.ereignisse[t.id];

  const note={
    value:String(val[key]??''),
    placeholder:'Ergänzung für diesen Tag',
    onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>
      save(key,e.target.value)
  };

  return <div className="ht-fields">
    {t.icon&&t.icon!=='Activity'&&<Mark item={t}/>}
    {t.info&&<small className="ht-info">{t.info}</small>}
    {t.trackerTyp==='routine'?<Routine t={t} d={d} date={date} save={save}/>:t.datentyp==='Häkchen'?<div className="ht-tick-row">
 <label className="ht-check"><input type="checkbox" checked={value===true} onChange={e=>save(t.id,e.target.checked)}/><span>{t.name}{t.repeat?.unit==='optional'?' · Bei Bedarf':''}</span></label>
 {value!==true&&<button type="button" onClick={()=>save(t.id,value===false?undefined:false)}>{value===false?'Nein · zurücksetzen':'Nein erfassen'}</button>}
 </div>:<>
    {t.trackerTyp==='notiz'&&<>
      <strong>{t.name}</strong>
      {t.metrics?.filter(m=>!m.hidden).map(m=>
        <Measure key={date+':'+metricKey(t,m)} m={m}
          v={val[metricKey(t,m)]} save={v=>save(metricKey(t,m),v)}/>)}
    </>}

    {t.erfassungsart==='saetze'?
      <SetFields tracker={t} days={days} date={date} save={save} training={training}/>
      :<>{t.trackerTyp==='training'&&t.trainingsgewichtAktiv&&
      <label>Trainingsgewicht (kg)
        <input type="number" step="any"
          value={String(val[t.id+'::gewicht']??'')}
          onChange={e=>save(t.id+'::gewicht',e.target.value)}/>
      </label>}

    <InputField item={t.trackerTyp==='notiz'?
      {...t,name:'Notiz',typ:'Mehrzeiliger Text',einheit:undefined}:t}
      value={value} onChange={v=>save(t.id,v)}/>

    {t.trackerTyp==='schnellzaehler'&&
      <div className="tracker-actions">
        {[-1,1].map(n=><button type="button" key={n}
          onClick={()=>save(t.id,Number(value??0)+n)}>
          {n===1?'+1':'−1'}
        </button>)}
      </div>}

    </>}
    </>}
    {t.notePlus&&<label>Notiz+
      {t.notePlus==='lang'?<textarea rows={3} {...note}/>:<input {...note}/>}
    </label>}
  </div>;
}

type Training={
  values:Record<string,string>;
  previousValues:Record<string,string|number>;
  change:(key:string,v:string)=>void;
  level:number;sets:number;
  stagnation:Record<string,number>;
};

function SetFields({tracker,days,date,save,training}:{
  tracker:Tracker;days:Tagesdatensatz[];date:string;save:Write;training?:Training
}){
  const day=days.find(d=>d.datum===date);
  const local:Record<string,string>={};
  const previous:Record<string,string>={};

  if(!training){
    for(const d of [...days].sort((a,b)=>a.datum.localeCompare(b.datum))){
      if(d.datum>date)continue;
      for(const [k,v] of Object.entries(d.messwerte)){
        if(k.startsWith(tracker.id+'::')){
          (d.datum===date?local:previous)[k]=String(v);
        }
      }
    }
  }

  const values=training?.values??local;
  const previousValues=training?.previousValues??previous;
  const stagnation=training?.stagnation??{};
  const change=training?.change??save;
  const level=training?.level??Number(day?.ereignisse['sport-trainingsstufe']??2);
  
  const setCount=training?.sets??(level===3?3:2);
  const comparisonClass = (
    currentValue: string | undefined,
    previousValue: string | number | undefined,
    previousStagnationCount = 0,
  ) => {
    if (
      currentValue === undefined ||
      currentValue.trim() === '' ||
      previousValue === undefined
    ) {
      return '';
    }

    const current = Number(currentValue);
    const previous = Number(previousValue);

    if (!Number.isFinite(current) || !Number.isFinite(previous)) {
      return '';
    }

    if (current === previous) {
      return previousStagnationCount >= 3
        ? 'sport-value--same'
        : 'sport-value--better';
    }
    if (current > previous) return 'sport-value--better';
    return 'sport-value--worse';
  };

return (<><span className="field-label sport-tracker__name">
                      <Dumbbell size={18}/>{tracker.name}
                    </span>
                      {tracker.trainingsgewichtAktiv === true ||
              tracker.trainingsgewicht !== undefined ? (
                <label className="sport-weight-row">
                  <span className="sport-weight-row__label">
                    Trainingsgewicht
                  </span>
                  <div className="sport-weight-row__input-wrap">
                    <input
                      className={`field-input sport-weight-row__input ${comparisonClass(
                        values[`${tracker.id}::gewicht`],
                        previousValues[`${tracker.id}::gewicht`],
                      )}`}
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      value={values[`${tracker.id}::gewicht`] ?? ""}
                      onChange={(event) =>
                        change(`${tracker.id}::gewicht`,event.target.value)
                      }
                      placeholder="kg"
                    />
                    <span className="sport-weight-row__unit">kg</span>
                  </div>
                </label>
              ) : null}


                    <div className="sport-tracker__sets">
                        <div className="sport-set-row sport-set-row--head"><span>Satz</span><span>{tracker.einheit || "Wert"}</span><span>Zuletzt</span></div>
                        {Array.from({length:99},(_,index)=>{
    if(index>=setCount&&!String(values[tracker.id+'::satz-'+(index+1)]??'').trim())return null;
                          const setNumber = index + 1;
                          const setKey = `${tracker.id}::satz-${setNumber}`;

                          return (
                            <div key={setKey} className="sport-set-row">
                              <span className="sport-set-row__label">
                                {setNumber}. Satz
                              </span>

                              <input
                                className={`field-input sport-set-row__input ${comparisonClass(
                          values[setKey],
                          previousValues[setKey],stagnation[setKey],
                        )}`}
                                type="number"
                                inputMode="decimal" step="any"
                                aria-label={tracker.name+" Satz "+setNumber}
                                value={values[setKey] ?? ''}
                                placeholder={
                                  tracker.einheit
                                    ? `Wert in ${tracker.einheit}`
                                    : 'Wert'
                                }
                                onChange={(event) =>
                                  change(setKey,event.target.value)
                                }
                              />
                      {previousValues[setKey] !== undefined ? (
                        <span className="sport-previous-value">
                          {previousValues[setKey]}
                        </span>
                      ) : <span className="sport-previous-value">–</span>}
                    </div>
                          );
                        })}
                        <Plus id={tracker.id} days={days} date={date}
                          update={change}/>
                      </div></>);
}
