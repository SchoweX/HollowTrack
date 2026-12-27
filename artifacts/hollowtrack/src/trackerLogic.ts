import type {Kategorie,Tracker,Tagesdatensatz,Formularwert,Metric} from './types';

export function purpose(c:Kategorie){
  const name=c.name.trim().toLowerCase();
  return c.zweck ?? (name==='sport'?'sport':['ernährung','ernaehrung'].includes(name)?'ernaehrung':'heute');
}

export const numeric=['Zahl','Dezimalzahl','Dauer','Bewertung 0 bis 10'];

export const unit=(m:Metric)=>m.kind==='Bewertung'?(m.min??1)+'–'+(m.max??10):m.kind==='Uhrzeit'?'HH:mm':m.unit||(m.kind==='Dauer'?'min':'');

export const metricKey=(t:Tracker,m:Metric)=>t.id+'::feld-'+m.id;

export function writeValue(day:Tagesdatensatz,t:Tracker,key:string,value:Formularwert){
  const field=t.metrics?.find(m=>metricKey(t,m)===key);
  const main=key===t.id;
  const event=main?t.datentyp==='Ereignis':key.endsWith('::plus');
  const number=main?numeric.includes(t.typ):field?field.kind!=='Uhrzeit':/::(satz-[1-9][0-9]*|gewicht)$/.test(key);
  const dst=event?day.ereignisse:day.messwerte;

  if(value==null||value===''||(Array.isArray(value)&&!value.length)){
    delete day.messwerte[key];
    delete day.ereignisse[key];
    return;
  }

  if(number&&!Number.isFinite(Number(value)))return;
  dst[key]=number?Number(value):value;
  delete (event?day.messwerte:day.ereignisse)[key];
}

export function extras(t:Tracker,d:Tagesdatensatz){
  const lines:string[]=[];
  for(const m of t.metrics??[]){
    const v=d.messwerte[metricKey(t,m)];
    if(v!=null)lines.push(m.name+': '+v+(unit(m)?' ('+unit(m)+')':''));
  }
  const weight=d.messwerte[t.id+'::gewicht'];
  if(weight!=null)lines.push('Gewicht: '+weight+' kg');
  const note=d.messwerte[t.id+'::notiz'];
  if(note)lines.push('Notiz+: '+note);
  return lines;
}
