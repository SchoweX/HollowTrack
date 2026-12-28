import { formatKosten, kostenSumme } from './costLogic';
import { parsePlusEntries } from './plusRecords';
import type {
  Formularwert,
  Struktur,
  Tagesdatensatz,
  Tracker,
} from './types';
import { formatNumber, newId, valueExists } from './utils';

export function emptyRecord(date: string): Tagesdatensatz { const now = new Date().toISOString(); return { id: newId('tag'), datum: date, messwerte: {}, ereignisse: {}, notizen: '', kategorieNotizen: {}, erstelltAm: now, geaendertAm: now }; }
export function getAllTrackers(structure: Struktur): Tracker[] { return structure.tracker; }
export function recordValue(record: Tagesdatensatz | undefined, item: Tracker): Formularwert {
  if (!record) return undefined;

  const sets = setNumbers(record,item.id)
    .map((setNumber) => {
      const value = record.messwerte[`${item.id}::satz-${setNumber}`];
      return valueExists(value) ? `Satz ${setNumber}: ${String(value)}` : null;
    })
    .filter((value): value is string => value !== null);

  if (sets.length > 0) {
    return sets;
  }

  if (item.datentyp === 'Ereignis') {
    return record.ereignisse?.[item.id] ?? record.messwerte[item.id];
  }

  return record.messwerte[item.id] ?? record.ereignisse?.[item.id];
}

export function summaryFor(record: Tagesdatensatz, structure: Struktur): string {
  const all = getAllTrackers(structure);
  const find = (part: string) => all.find((item) => item.name.toLowerCase().includes(part));

  const pieces: string[] = [];

  function scale(name:string){
    const t=find(name);
    if(!t||t.typ!=='Bewertung 0 bis 10')return '';
    const lo=t.scaleMin??0,hi=t.scaleMax??10;
    return lo===0?'/'+hi:' ('+lo+' bis '+hi+')';
  }
  const sleep = record.messwerte[find('schlafdauer')?.id || '']; const energy = record.messwerte[find('energie')?.id || '']; const mood = record.messwerte[find('stimmung')?.id || ''];
  const training = record.ereignisse[find('training durchgeführt')?.id || '']; const trainingType = record.ereignisse[find('trainingsart')?.id || '']; const level = record.ereignisse[find('trainingsstufe')?.id || '']; const bike = record.messwerte[find('fahrradkilometer')?.id || '']; const meal = record.ereignisse[find('hauptgericht')?.id || ''];
  if (valueExists(sleep)) pieces.push(`${formatNumber(sleep)} Stunden Schlaf`); if (valueExists(energy)) pieces.push(`Energie ${formatNumber(energy)}${scale('energie')}`); if (valueExists(mood)) pieces.push(`Stimmung ${formatNumber(mood)}${scale('stimmung')}`);
  const sportLevel = record.ereignisse['sport-trainingsstufe'];
  const sportKind = record.ereignisse['sport-trainingsart'];
  if (valueExists(sportLevel)) pieces.push(`${valueExists(sportKind) ? sportKind : 'Training'} · Stufe ${sportLevel}`);
  else if (training === true) pieces.push(`${valueExists(trainingType) ? trainingType : 'Training'}${valueExists(level) && level !== 'keine' ? ` ${level}` : ''}`); if (valueExists(bike)) pieces.push(`${formatNumber(bike)} km Fahrrad`); if (valueExists(meal) && meal !== 'keines') pieces.push(String(meal));

  const kosten = Object.values(record.kostenBuchungen ?? {}).flat();
  if(kosten.length){
    pieces.push(formatKosten(kostenSumme(kosten))+' Ausgaben');
  }
  return pieces.length ? `${pieces.join(', ')}.` : (
    Object.keys(record.messwerte).length||Object.keys(record.ereignisse).length||
    record.notizen||Object.values(record.kategorieNotizen??{}).some(Boolean)
    ?'Tagebucheintrag gespeichert.':'Für diesen Tag sind noch keine Werte eingetragen.');
}

function mergeKostenBuchungen(
  existing:Tagesdatensatz,
  incoming:Tagesdatensatz
){
  const a=existing.kostenBuchungen??{};
  const b=incoming.kostenBuchungen??{};
  const keys=new Set([...Object.keys(a),...Object.keys(b)]);

  return Object.fromEntries([...keys].map(id=>{
    const rows=[
      ...(Object.hasOwn(a,id)?a[id]:[]),
      ...(Object.hasOwn(b,id)?b[id]:[])
    ];
    const unique=new Map(rows.map(row=>[row.id,row]));
    return [id,[...unique.values()].sort(
      (x,y)=>x.zeitpunkt.localeCompare(y.zeitpunkt)
    )];
  }));
}

export function mergeRecords(existing: Tagesdatensatz, incoming: Tagesdatensatz): Tagesdatensatz {
  const ereignisse = { ...existing.ereignisse, ...incoming.ereignisse };
  // Preserve independently recorded additional sets when merging two backups.
  for (const key of Object.keys(incoming.ereignisse)) {
    if (!key.endsWith('::plus')) continue;
    const existingRows = parsePlusEntries(existing.ereignisse[key]);
    const incomingRows = parsePlusEntries(incoming.ereignisse[key]);
    if (existingRows.length || incomingRows.length) {
      const byId = new Map([...existingRows, ...incomingRows].map(row => [row.uid, row]));
      ereignisse[key] = JSON.stringify([...byId.values()]);
    }
  }
  return { ...existing, kostenBuchungen: mergeKostenBuchungen(existing,incoming), messwerte: { ...existing.messwerte, ...incoming.messwerte }, ereignisse, notizen: [existing.notizen, incoming.notizen].filter(Boolean).join('\n\n'), kategorieNotizen: { ...(existing.kategorieNotizen ?? {}), ...(incoming.kategorieNotizen ?? {}) }, geaendertAm: new Date().toISOString() };
}

export function setNumbers(day:Tagesdatensatz,id:string){
  const prefix=id+'::satz-';
  return Object.keys(day.messwerte).filter(k=>k.startsWith(prefix)&&
    /^[1-9][0-9]*$/.test(k.slice(prefix.length))&&valueExists(day.messwerte[k]))
    .map(k=>Number(k.slice(prefix.length))).sort((a,b)=>a-b);
}
