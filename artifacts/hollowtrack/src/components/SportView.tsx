import {BoundCost} from './CostTracker'
import {due} from '../schedule'
import {sessionFor,scheduled} from '../routines'
import {plan} from './LevelSettings';
import {TrackerFields,type Write} from './TrackerFields';
import {purpose} from '../trackerLogic';
import { Status } from './TrainingTools';
import { TrainingPauseTimer } from './TrainingPauseTimer';
import type { Tagesdatensatz } from '../types';
import { formatDate } from '../utils';
import { useMemo, useState } from 'react';
import { Dumbbell } from 'lucide-react';

import type { Struktur } from '../types';

const TRAININGSARTEN = [
  {
    name: 'Hypertrophie',
    ziel: 'Muskelaufbau',
    intensitaet: 'Moderat bis hoch',
    wiederholungen: 'ca. 6–15',
    pause: 'ca. 1–3 Minuten',
    versagen: 'meist 0–3 Wiederholungen im Tank',
  },
  {
    name: 'Maximalkraft',
    ziel: 'Maximale Kraftentwicklung',
    intensitaet: 'Sehr hoch',
    wiederholungen: 'ca. 1–5',
    pause: 'ca. 2–5 Minuten',
    versagen: 'meist 1–3 Wiederholungen im Tank',
  },
  {
    name: 'Kraftausdauer',
    ziel: 'Kraft über längere Belastungen halten',
    intensitaet: 'Leicht bis moderat',
    wiederholungen: 'ca. 15–30+',
    pause: 'ca. 30–90 Sekunden',
    versagen: 'meist 1–3 Wiederholungen im Tank',
  },
  {
    name: 'Techniktraining',
    ziel: 'Bewegungsqualität und Technik verbessern',
    intensitaet: 'Leicht bis moderat',
    wiederholungen: 'meist 3–8 saubere Wiederholungen',
    pause: 'ca. 1–3 Minuten',
    versagen: 'deutlich vor Muskelversagen stoppen',
  },
  {
    name: 'Deload',
    ziel: 'Erholung bei Erhalt der Bewegungsmuster',
    intensitaet: 'Deutlich reduziert',
    wiederholungen: 'individuell, mit reduziertem Volumen',
    pause: 'komfortabel',
    versagen: 'weit vom Muskelversagen entfernt',
  },
  {
    name: 'Reha',
    ziel: 'Kontrollierter Belastungsaufbau',
    intensitaet: 'Leicht und beschwerdeorientiert',
    wiederholungen: 'individuell nach Übung',
    pause: 'ausreichend für saubere Ausführung',
    versagen: 'kein erzwungenes Muskelversagen',
  },
  {
    name: 'Mobility',
    ziel: 'Beweglichkeit und kontrollierter Bewegungsumfang',
    intensitaet: 'Leicht bis moderat',
    wiederholungen: 'Wiederholungen oder Haltezeiten',
    pause: 'nach Bedarf',
    versagen: 'nicht relevant',
  },
  {
    name: 'Ausdauer',
    ziel: 'Herz-Kreislauf-Leistung und Belastbarkeit',
    intensitaet: 'Je nach Einheit',
    wiederholungen: 'Zeit, Strecke oder Intervalle',
    pause: 'abhängig von der Trainingsform',
    versagen: 'nicht als primäres Ziel',
  },
  {
    name: 'Zirkeltraining',
    ziel: 'Kraft und Kondition kombiniert trainieren',
    intensitaet: 'Moderat bis hoch',
    wiederholungen: 'ca. 8–20 oder zeitbasiert',
    pause: 'kurz zwischen Übungen',
    versagen: 'meist knapp vor Muskelversagen stoppen',
  },
  {
    name: 'HIIT',
    ziel: 'Hohe konditionelle Belastung in Intervallen',
    intensitaet: 'Sehr hoch',
    wiederholungen: 'kurze intensive Intervalle',
    pause: 'Intervallpausen',
    versagen: 'Leistungsabfall begrenzt die Einheit',
  },
 ] as const;

type SportViewProps = {save:Write; updateDay:(apply:(next:Tagesdatensatz)=>void)=>void;
  structure: Struktur;
  date: string;
  initialValues?: Record<string, string | number>;
  previousValues?: Record<string, string | number>;
  previousStagnationCounts?: Record<string, number>;
  initialLevel?: 1 | 2 | 3;
  initialTrainingsart?: string;
  days: Tagesdatensatz[];
  onSave: (level:number,kind:string,key?:string,value?:string,done?:boolean,weight?:string) => void;
};

export function SportView({
  structure,
  date,
  initialValues = {},
  previousValues = {},
  previousStagnationCounts = {},
  initialLevel = 2,
  initialTrainingsart = '',
  days, onSave, save, updateDay,
}: SportViewProps) {
  const [level, setLevel] = useState<1 | 2 | 3>(initialLevel);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.entries(initialValues).map(([trackerId, value]) => [
        trackerId,
        String(value),
      ]),
    ),
  );
  const [selectedAreaId, setSelectedAreaId] = useState('');
  const [trainingsart, setTrainingsart] = useState(initialTrainingsart);
  const day = days.find(d => d.datum === date);
  const completed = day?.ereignisse['sport-abgeschlossen'] === true ||
    (day?.ereignisse['sport-abgeschlossen'] === undefined && !!day?.ereignisse['sport-trainingsstufe']);

  const events=day?.ereignisse;

  const config=completed?{
    sets:Number(events?.['sport-plan-sets']??(level===3?3:2)),
    rest:Number(events?.['sport-plan-rest']??0)
  }:plan(structure.levels,level);

  const change = (key:string,value:string) => {
    setValues(current => ({...current,[key]:value}));
    const id = key.split('::')[0];
    const weight = values[id+'::gewicht'];
    onSave(level,trainingsart,key,value,undefined,weight);
  };
  const sportAreas = useMemo(() => {

    return structure.kategorien.filter(c=>c.aktiv&&purpose(c)==='sport')
      .flatMap(c=>c.bereichIds)
      .map((areaId) =>
        structure.bereiche.find(
          (area) => area.id === areaId && area.aktiv,
        ),
      )
      .filter(
        (
          area,
        ): area is NonNullable<typeof area> => Boolean(area),
      )
      .map((area) => {
        const trackerIds = new Set(area.trackerIds);

        const trackers = structure.tracker
          .filter(
            (tracker) =>
              tracker.aktiv && trackerIds.has(tracker.id),
          )
          .sort((first, second) => first.position - second.position);

        return {
          area,
          trackers,
        };
      });
  }, [structure]);

  const selectedSportArea =
    sportAreas.find(({ area }) => area.id === selectedAreaId) ?? sportAreas[0];

  const hasSportTrackers = sportAreas.length > 0;

  return (
    <section className="module module-wide">
      <div className="module-heading">
        <div className="module-eyebrow">
          <Dumbbell size={15} />
          Sport
        </div>

        <h1 className="module-title">Training erfassen · {formatDate(date)}</h1>
        {day && <Status day={day} />}

        <p className="module-description">
          Wähle deine Trainingsstufe und trage anschließend die Werte
          deiner eigenen Übungs-Tracker ein.
        </p>
      </div>

          <label className="field sport-area-selector">
            <span className="field-label">Trainingsbereich</span>
            <select
              className="field-input"
              value={selectedSportArea?.area.id ?? ''}
              onChange={(event) => setSelectedAreaId(event.target.value)}
            >
              {sportAreas.map(({ area }) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
            </select>
          </label>
      <label className="field sport-training-type-selector">
        <span className="field-label">Trainingsart</span>
        <select
          className="field-input"
          value={trainingsart}
          onChange={(event) => { setTrainingsart(event.target.value); onSave(level,event.target.value); }}
        >
          <option value="">Trainingsart wählen</option>
          {TRAININGSARTEN.map((item) => (
            <option key={item.name} value={item.name}>
              {item.name}
            </option>
          ))}
        </select>
      </label>

      {trainingsart ? (() => {
        const info = TRAININGSARTEN.find((item) => item.name === trainingsart);
        return info ? (
          <details className="sport-training-info">
            <summary>{info.name} · Trainingshinweise</summary>
            <div>Ziel: {info.ziel}</div>
            <div>Intensität: {info.intensitaet}</div>
            <div>Wiederholungen: {info.wiederholungen}</div>
            <div>Pause: {info.pause}</div>
            <div>Muskelversagen: {info.versagen}</div>
          </details>
        ) : null;
      })() : null}



      <TrainingPauseTimer trainingsart={trainingsart} offset={config.rest}/>

      <div className="sport-level-selector">
        <span className="form-status">Trainingsstufe</span>

        <div className="verwaltung-actions">
          {([1, 2, 3] as const).map((item) => (
            <button
              key={item}
              type="button"
              className={
                level === item
                  ? 'button button-primary'
                  : 'button'
              }
              disabled={completed} aria-pressed={level === item}
              onClick={() => {setLevel(item); onSave(item, trainingsart)}}
            >
              Stufe {item}
            </button>
          ))}
        </div>
        <p style={{color:'#80e5ff'}}>
          {config.sets} {config.sets===1?'Satz':'Sätze'} je Übung
          {completed?' · Abgeschlossen':''}
        </p>
        <p className="ht-level-info" style={{fontSize:13,lineHeight:1.5,color:'#bed1e4'}}>
          Was traust du dir heute zu? Stufe 2 ist dein Standard.
          Auch eine kurze Einheit zählt. Alle drei Stufen kannst du in den Sport-Einstellungen anpassen.
        </p>
      </div>

      {hasSportTrackers ? (
        <div className="tracker-view">
          {selectedSportArea ? (
            <div className="verwaltungsliste">
              <small className="ht-info">{structure.kategorien.find(c=>c.bereichIds.includes(selectedSportArea.area.id))?.info}</small>
              {selectedSportArea.area.info&&<small className="ht-info">{selectedSportArea.area.info}</small>}
              {selectedSportArea.trackers.map((tracker) => {
                if(tracker.datentyp==='Häkchen'&&!due(tracker.repeat,date)&&days.find(d=>d.datum===date)?.messwerte[tracker.id]===undefined)return null
                if(tracker.trackerTyp==='routine'&&(!tracker.routine||!scheduled(tracker.routine,date))&&!sessionFor(tracker,days.find(d=>d.datum===date)))return null
                if(tracker.trackerTyp==='kosten')return <div key={tracker.id} className="sport-tracker"><BoundCost t={tracker} days={days} date={date} updateDay={updateDay}/></div>

                return <div key={tracker.id} className="sport-tracker">
                  <TrackerFields t={tracker} days={days} date={date} save={save}
                    training={{values,previousValues,change,level,
                      sets:config.sets,stagnation:previousStagnationCounts}}/>
                </div>;
              })}
            </div>
          ) : null}

          <div className="sport-tracker ht-finish">
            <strong>Trainingsabschluss</strong>
            <span>{formatDate(date)} · {completed?'Abgeschlossen':'Offen'}</span>
            <button
              type="button"
              className="button button-primary"
              onClick={() => onSave(level,trainingsart,undefined,undefined,!completed)}
            >
              {completed ? 'Training wieder öffnen' : 'Training abschließen'}
            </button>
          </div>
        </div>
      ) : (
        <div className="empty-state">
          <Dumbbell size={30} />

          <p>
            Lege in den Einstellungen zuerst eine Kategorie
            „Sport“, eigene Bereiche und darin deine
            Übungs-Tracker an.
          </p>
        </div>
      )}

      
    </section>
  );
}
