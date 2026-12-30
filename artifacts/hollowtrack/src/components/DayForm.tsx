import {localDate} from '../utils'
import { Mark } from './Palette'
import {useClock} from './Routine'
import {due} from '../schedule'
import {scheduled,dailyTasks,weekday,sessionFor,summary as progressOf} from '../routines'
import { BoundCost } from './CostTracker';
import './CostTracker.css';
import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Folder,
  FolderOpen, Moon, HeartPulse, BookOpen,
  RotateCcw,
  Save,
} from 'lucide-react';

import type {
  Tracker,
  Formularwert,
  Struktur,
  Tagesdatensatz,
} from '../types';
import { getAllTrackers, recordValue } from '../records';
import { valueExists } from '../utils';
import { browserDialogs } from '../platform';
import {TrackerFields} from './TrackerFields';

type DayFormProps = {
  updateDay: (apply:(next:Tagesdatensatz)=>void)=>void;
  structure: Struktur;
  date: string;
  days: Tagesdatensatz[];
  legacyCategory?:string; onField: (key:string,value:Formularwert,note?:boolean) => void;
  success: string;
};

export function DayForm({
  updateDay,
  structure,
  date,
  days,
  onField,
  legacyCategory,success,
}: DayFormProps) {
  const record = days.find((item) => item.datum === date);

  const [values, setValues] = useState<Record<string, Formularwert>>({});
  const [categoryNotes, setCategoryNotes] = useState<
    Record<string, string>
  >({});
  const folderTreeRef = useRef<HTMLDivElement>(null);

  const setAllFoldersOpen = (open: boolean) => {
    if (open) {
      folderTreeRef.current
        ?.querySelectorAll<HTMLDetailsElement>('details')
        .forEach((folder) => {
          folder.open = true;
        });

      return;
    }

    folderTreeRef.current
      ?.querySelectorAll<HTMLDetailsElement>('details.today-area')
      .forEach((area) => {
        area.open = false;
      });

    folderTreeRef.current
      ?.querySelectorAll<HTMLDetailsElement>('details.today-category')
      .forEach((category) => {
        category.open = true;
      });
  };

  const time=useClock();
  const planned=(t:Tracker)=>t.datentyp==='Häkchen'?due(t.repeat,date)||recordValue(record,t)!==undefined:
    t.trackerTyp!=='routine'||(t.routine&&scheduled(t.routine,date))||!!sessionFor(t,record)
  const categories = [...structure.kategorien].sort((a,b)=>a.position-b.position)
    .filter((category) => category.aktiv&&!category.archive)
    .map((category) => {
      const areas = category.bereichIds
        .map((areaId) =>
          structure.bereiche.find((area) => area.id === areaId),
        )
        .filter(
          (area): area is NonNullable<typeof area> =>
            Boolean(area?.aktiv&&!area?.archive),
        )
        .sort((a,b)=>a.position-b.position)
        .map((area) => {
          const trackerIds = new Set(area.trackerIds);

          const trackers = [...structure.tracker].sort((a,b)=>a.position-b.position).filter(
            (tracker) => tracker.aktiv&&!tracker.archive && trackerIds.has(tracker.id),
          );

          return {
            area,
            trackers,
          };
        })
        .filter(group=>!group.trackers.length||group.trackers.some(planned));

      return {
        category,
        areas,
      };
    })
    .filter((group) => group.areas.length > 0);

  useEffect(() => {
    const next: Record<string, Formularwert> = {};

    getAllTrackers(structure).forEach((tracker) => {
      const value = recordValue(record, tracker);

      if (valueExists(value)) {
        next[tracker.id] = value;
      }
    });

    setValues(next);
    setCategoryNotes(

      Object.keys(record?.kategorieNotizen??{}).length
        ?record!.kategorieNotizen!
        :record?.notizen&&legacyCategory?{[legacyCategory]:record.notizen}:{},

    );
  }, [date]);

  const reminders=categories.flatMap(g=>g.areas.flatMap(a=>a.trackers)).filter(t=>{
    if(t.trackerTyp!=='routine'||!planned(t)||date!==localDate()||!t.routine?.alarm||time<t.routine.alarm)return false
    const current=sessionFor(t,record)??{level:2,free:[0,6].includes(weekday(date)),tasks:dailyTasks(t.routine,date),done:[]}
    return (progressOf(current).percent??100)<100
  })
 const renderTracker = (tracker: Tracker) => !planned(tracker)?null:(
                      <div
                        className="field today-tracker-field"
                        key={tracker.id}
                      >
                        {tracker.name==='Schlafdauer' && tracker.trackerTyp!=='routine'&&tracker.datentyp!=='Häkchen' && <div className="sleep-plot" aria-label="Schlafdauer der letzten 14 Tage">{Array.from({length:14},(_,i)=>{
 const d=new Date(date+'T12:00:00');
 d.setDate(d.getDate()-13+i);
 const raw=recordValue(days.find(day=>day.datum===d.toLocaleDateString('sv-SE')),tracker);
 const actual = i===13 ? values[tracker.id] : raw;
 return <i key={i} data-missing={actual===undefined || actual==='' ? 'true':'false'} title={d.toLocaleDateString('de-DE')+' · '+(actual??'–')} style={{height:Math.min(100,Number(actual||0)*8)+'%'}}/>;
})}</div>}

  {tracker.trackerTyp==='kosten' ? (
    <BoundCost t={tracker} days={days} date={date} updateDay={updateDay}/>
  ) : (
    <TrackerFields t={tracker} days={days} date={date} save={(k,v)=>{
      onField(k,v);
      setValues(a=>({...a,[k]:v}));
    }}/>
  )}
                      </div>
  );

  return (
    <div className="day-form">
 {reminders.length>0&&<div className="ht-reminder" role="status">Erinnerung · {reminders.map(t=>t.name).join(' · ')}</div>}

      {!categories.length&&<p>Noch keine aktiven Tracker. Öffne die Einstellungen, um einen Tracker anzulegen.</p>}
      <div className="today-folder-tree" ref={folderTreeRef}>
        {categories.map(({ category, areas }) => (
          <details
            className="form-group today-category"
            key={category.id}
            open
          >
            <summary className="form-group__summary">
              <Mark item={category}/>
              <span>{category.name}</span>
              <ChevronDown size={15} />
            </summary>

            <div className="today-category__content">{category.info&&<small className="ht-info">{category.info}</small>}
              {areas.map(({ area, trackers }) => (
                <details
                  className="form-group today-area"
                  key={area.id}
                  open={["Schlaf","Wohlbefinden"].includes(area.name)}
                >
                  <summary className="form-group__summary">
                    {area.icon?<Mark item={area}/>:area.name==='Schlaf'?<Moon/>:area.name==='Wohlbefinden'?<HeartPulse/>:<FolderOpen size={16}/>}
                    <span>{area.name}</span>
                    <ChevronDown size={15} />
                  </summary>

                  <div className="today-area__trackers">
 {area.info&&<small className="ht-info">{area.info}</small>}
 {!trackers.length&&<small className="ht-info">Noch keine aktiven Tracker eingerichtet.</small>}
 {trackers.some(t=>t.datentyp==='Häkchen')&&<Checks trackers={trackers.filter(planned)} record={record}/>}
                    {area.name==='Schlaf' && trackers.some(t=>t.name==='Schlafdauer') ? <>
                      {trackers.filter(t=>t.name==='Schlafdauer').map(renderTracker)}
                      {trackers.some(t=>t.name!=='Schlafdauer') && <details className="sleep-details"><summary>Weitere Schlafwerte</summary><div className="today-area__trackers">{trackers.filter(t=>t.name!=='Schlafdauer').map(renderTracker)}</div></details>}
                    </> : trackers.map(renderTracker)}
                  </div>
                </details>
              ))}

              {(category.selbsteinschaetzungAktiv ?? category.id==='kategorie-korper-gesundheit') ? (
                <label className="category-self-assessment">
                  <span className="category-self-assessment__label"><BookOpen size={18}/>
                    {category.selbsteinschaetzungName?.trim() ||
                      'Tagebuch'}
                  </span>

                  <textarea
                    value={categoryNotes[category.id] ?? ''}
                    onChange={(event) => {
                      const text = event.target.value;
                      setCategoryNotes(current => ({...current,[category.id]:text}));
                      onField(category.id,text,true);
                    }}
                    rows={3}
                    placeholder={`Persönlicher Eintrag zu ${category.name}`}
                  />
                </label>
              ) : null}
            </div>
          </details>
        ))}
      </div>



      <div className="form-actions form-actions--top">
        <span className="form-status">
          {record ? 'Vorhandener Tagesdatensatz' : 'Neuer Tagesdatensatz'}
        </span>

        {success ? (
          <span className="save-success" role="status">
            <Check size={14} />
            {success}
          </span>
        ) : null}

        <span>Automatische Speicherung aktiv</span>
      </div>

      <div className="today-folder-actions">
        <button
          className="button button--quiet"
          type="button"
          onClick={() => setAllFoldersOpen(true)}
        >
          Alle öffnen
        </button>

        <button
          className="button button--quiet"
          type="button"
          onClick={() => setAllFoldersOpen(false)}
        >
          Alle schließen
        </button>
      </div>

    </div>
  );
}

function Checks({trackers,record}:{trackers:Tracker[];record?:Tagesdatensatz}){
 const checks=trackers.filter(t=>t.datentyp==='Häkchen'&&t.repeat?.unit!=='optional')
 if(!checks.length)return null
 const done=checks.filter(t=>recordValue(record,t)===true).length
 return <small className="ht-info">Häkchen · {done} von {checks.length} erledigt · {Math.round(100*done/checks.length)} %</small>
}
