import {useState} from 'react'
import {RoutineEditor} from './Routine'
import {Palette,type Meta} from './Palette'
import {RepeatEditor} from './RepeatEditor'
import {validRepeat} from '../schedule'
import {template,validPlan,type SavedPlan} from '../routines'
import {ExtraEditor} from './TrackerFields';
import type {Extra} from '../types';
import { Check, Trash2, X } from "lucide-react";

import type {
  ModalState,
  Eingabetyp,
  Struktur,
  TrackerDatentyp,
  TrackerTyp,
} from "../types";

export function Modal({
  showPalette,costEditor,draft,setDraft,modal,
  structure,
  name,
  parentId,
  inputType,
  dataType,
  trackerTyp,
  erfassungsart,
  gewichtAktiv,
  trainingsgewicht,
  selbsteinschaetzungAktiv,
  selbsteinschaetzungName,
  setName,
  setParentId,
  setInputType,
  setDataType,
  setTrackerTyp,
  setErfassungsart,
  setGewichtAktiv,
  setTrainingsgewicht,
  setSelbsteinschaetzungAktiv,
  setSelbsteinschaetzungName,
  onClose,
  onSubmit,
}: {
  showPalette:boolean; costEditor:import('react').ReactNode;
  draft:Extra;setDraft:(d:Extra)=>void;modal: Exclude<ModalState, null>;
  structure: Struktur;
  name: string;
  parentId: string;
  inputType: Eingabetyp;
  dataType: TrackerDatentyp;
  trackerTyp: TrackerTyp;
  erfassungsart: "einzelwert" | "saetze";
  gewichtAktiv: boolean;
  trainingsgewicht: string;
  selbsteinschaetzungAktiv: boolean;
  selbsteinschaetzungName: string;
  setName: (value: string) => void;
  setParentId: (value: string) => void;
  setInputType: (value: Eingabetyp) => void;
  setDataType: (value: TrackerDatentyp) => void;
  setTrackerTyp: (value: TrackerTyp) => void;
  setErfassungsart: (value: "einzelwert" | "saetze") => void;
  setGewichtAktiv: (value: boolean) => void;
  setTrainingsgewicht: (value: string) => void;
  setSelbsteinschaetzungAktiv: (value: boolean) => void;
  setSelbsteinschaetzungName: (value: string) => void;
  onClose: () => void;
  onSubmit: (meta:Meta,templates?:SavedPlan[]) => void;
}) {
  const item=modal.mode==='create'?undefined:
 (modal.type==='tracker'?structure.tracker:modal.type==='bereich'?structure.bereiche:structure.kategorien).find(x=>x.id===modal.id)
 const [meta,setMeta]=useState<Meta>({icon:item?.icon||(modal.type==='tracker'?'Activity':'FolderOpen'),info:item?.info??'',iconColor:item?.iconColor??''})
 const [saved,setSaved]=useState(structure.routineTemplates??[])
 const [plan,setPlan]=useState(()=>item&&'routine' in item&&item.routine?item.routine:template())
 const isTracker = modal.type === "tracker" && (modal.mode==="create"||modal.mode==="edit");
  const isRename = modal.mode === "rename";
  const extra=isTracker&&!isRename;
  const choices=['Auswahlliste','Mehrfachauswahl'].includes(inputType);
  const isMove = modal.mode === "move";
  const categories = structure.kategorien.filter(item=>item.aktiv&&!item.archive);
  const areas = structure.bereiche.filter(item=>item.aktiv&&!item.archive);
  const title = isMove
    ? "Bereich verschieben"
    : isRename
      ? "Element umbenennen"
      : modal.mode === "edit"
        ? modal.type === "kategorie"
          ? "Kategorie bearbeiten"
          : modal.type === "bereich"
            ? "Bereich bearbeiten"
            : "Tracker bearbeiten"
        : modal.type === "kategorie"
          ? "Kategorie anlegen"
          : modal.type === "bereich"
            ? "Bereich anlegen"
            : "Tracker anlegen";
  const needsParent =
    isMove ||
    (!isRename && modal.type !== "kategorie");
  const parentOptions = isMove
    ? categories
        .filter((category) => !category.bereichIds.includes(modal.id))
        .map((item) => ({ id: item.id, name: item.name }))
    : modal.type === "bereich"
      ? categories.map((item) => ({ id: item.id, name: item.name }))
      : areas.map((item) => ({ id: item.id, name: item.name }));
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div className="modal__header">
          <div>
            <h2 className="modal__title" id="modal-title">
              {title}
            </h2>
            <p className="modal__description">
              {isMove
                ? "Der Bereich bleibt erhalten und wird einer anderen Kategorie zugeordnet."
                : isTracker
                  ? "Tracker werden direkt dem gewählten Bereich zugeordnet."
                  : "Änderungen werden direkt auf diesem Gerät gespeichert."}
            </p>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label="Dialog schließen"
          >
            <X size={17} />
          </button>
        </div>
        <form
          className="modal__form"
          onSubmit={(event) => {
            event.preventDefault();
            if(isTracker&&dataType==='Häkchen'&&!validRepeat(draft.repeat)){alert('Bitte Intervall und Wochentage prüfen.');return}
            if(isTracker&&trackerTyp==='routine'){
 if(!validPlan(plan)){window.alert('Bitte mindestens einen Wochentag und eine Aufgabe mit Namen festlegen. Bitte auch die Wochentage der Aufgaben prüfen.');return}
 onSubmit({...meta,info:meta.info.trim(),routine:plan},saved)
 }else onSubmit({...meta,info:meta.info.trim()});
          }}
        >
          {!isMove ? (
            <label className="field">
              <span className="field__label">Name</span>
              <input
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Name des Elements"
              />
            </label>
          ) : null}
          {!isMove&&<Palette value={meta} set={setMeta} expanded={showPalette}/> }
          {modal.type === "kategorie" &&
          !isRename &&
          !isMove ? (
            <>
              <label className="field">
                <span className="field__label">
                  Selbsteinschätzungs-Notizblock
                </span>
                <select
                  value={selbsteinschaetzungAktiv ? "ja" : "nein"}
                  onChange={(event) =>
                    setSelbsteinschaetzungAktiv(
                      event.target.value === "ja",
                    )
                  }
                >
                  <option value="nein">Nein</option>
                  <option value="ja">Ja</option>
                </select>
              </label>

              {selbsteinschaetzungAktiv ? (
                <label className="field">
                  <span className="field__label">
                    Name des Selbsteinschätzungsblocks
                  </span>
                  <input
                    value={selbsteinschaetzungName}
                    onChange={(event) =>
                      setSelbsteinschaetzungName(
                        event.target.value,
                      )
                    }
                    placeholder="Selbsteinschätzung"
                  />
                </label>
              ) : null}
            </>
          ) : null}

          {needsParent ? (
            <label className="field">
              <span className="field__label">
                {isMove
                  ? "Neue Kategorie"
                  : modal.type === "bereich"
                    ? "Kategorie"
                    : "Bereich"}
              </span>
              <select
                value={parentId}
                onChange={(event) => setParentId(event.target.value)}
              >
                {parentOptions.map((option) => (
                  <option value={option.id} key={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {isTracker ? (
            <>
              <label className="field">
                <span className="field__label">Trackertyp</span>
                <select
                  value={trackerTyp}
                  onChange={(event) => {
                    const typ = event.target.value as TrackerTyp;
                    setTrackerTyp(typ);
    if(typ!=='training')setGewichtAktiv(false);
    if(typ==='notiz'){
      setDataType('Notiz');
      setInputType('Mehrzeiliger Text')
    }
    if(typ==='routine'||typ==='schnellzaehler'||typ==='kosten'){
      setInputType('Zahl');
      setDataType('Messwert')
    }

                    if (typ === "training") {
                      setDataType("Messwert");
                      setInputType("Zahl");
                      setErfassungsart("saetze");
                    } else {
                      setErfassungsart("einzelwert");
                    }
                  }}
                >
                  <option value="routine">Routine</option><option value="kosten">Kostentracker</option>
                  <option value="notiz">Notiztracker</option><option value="standard">Standard-Tracker</option>
                  <option value="erinnerung">Erinnerungstracker</option>
                  <option value="training">Trainingstracker</option>
                  <option value="schnellzaehler">Schnellzähler</option>
                </select>
              </label>

              {trackerTyp==='routine'?<RoutineEditor saved={saved} store={setSaved} plan={plan} set={setPlan}/>:trackerTyp==='kosten'||trackerTyp==='notiz'||trackerTyp==='schnellzaehler'?null:trackerTyp==='training'?(
                <>
                  <p className="field__hint">
                    Für Übungen und andere Trainingswerte. Du kannst Werte
                    entweder als Trainingssätze oder als einzelnen Wert erfassen
                    und optional ein Trainingsgewicht hinterlegen.
                  </p>

                  <label className="field">
                    <span className="field__label">Mit Trainingssätzen?</span>
                    <select
                      value={erfassungsart === "saetze" ? "ja" : "nein"}
                      onChange={(event) =>
                        setErfassungsart(
                          event.target.value === "ja"
                            ? "saetze"
                            : "einzelwert",
                        )
                      }
                    >
                      <option value="ja">Ja</option>
                      <option value="nein">Nein</option>
                    </select>
                  </label>
                </>
              ) : (
                <>
                  <label className="field">
                    <span className="field__label">Datentyp</span>
                    <select
                      value={dataType}
                      onChange={(event) =>
                        {
 const type=event.target.value as TrackerDatentyp
 setDataType(type)
 if(type==='Häkchen')setInputType('Ja/Nein')
 else if(dataType==='Häkchen')setInputType('Text')
 }
                      }
                    >
                      <option>Messwert</option><option>Häkchen</option>
                      <option>Ereignis</option>
                      <option>Notiz</option>
                    </select>
                  </label>

                  <label className="field">
                    <span className="field__label">Eingabetyp</span>
                    <select
                      disabled={dataType==='Häkchen'} value={inputType}
                      onChange={(event) =>
                        setInputType(event.target.value as Eingabetyp)
                      }
                    >
                      {[
                        "Zahl",
                        "Dezimalzahl",
                        "Text",
                        "Mehrzeiliger Text",
                        "Ja/Nein",
                        "Bewertung 0 bis 10",
                        "Auswahlliste",
                        "Datum",
                        "Uhrzeit",
                        "Dauer",
                        "Mehrfachauswahl",
                      ].map((option) => (
                        <option key={option} value={option}>
  {option==='Ja/Nein'&&dataType==='Häkchen'?'Kontrollkästchen':option==='Bewertung 0 bis 10'?'Bewertung':option}
</option>
                      ))}
                    </select>
                  </label>
                </>
              )}
            </>
          ) : null}
          {isTracker && trackerTyp === "training" ? (
            <>
              <label className="field">
                <span className="field__label">Trainingsgewicht erfassen?</span>
                <select
                  value={gewichtAktiv ? "ja" : "nein"}
                  onChange={(event) => {
                    const aktiv = event.target.value === "ja";
                    setGewichtAktiv(aktiv);

                    if (!aktiv) {
                      setTrainingsgewicht("");
                    }
                  }}
                >
                  <option value="nein">Nein</option>
                  <option value="ja">Ja</option>
                </select>
              </label>
            </>
          ) : null}

          
  {extra&&inputType==='Bewertung 0 bis 10'&&
    <div className="ht-fields">
      <fieldset>
        <legend>Bewertungsskala</legend>

        <div className="tracker-actions">
          <label>Minimum
            <input type="number" step="1" required
              defaultValue={draft.scaleMin??0}
              onChange={e=>setDraft({...draft,
                scaleMin:e.target.value===''?undefined:e.target.valueAsNumber})}/>
          </label>

          <label>Maximum
            <input type="number" step="1" required
              min={(draft.scaleMin??0)+1}
              defaultValue={draft.scaleMax??10}
              onChange={e=>setDraft({...draft,
                scaleMax:e.target.value===''?undefined:e.target.valueAsNumber})}/>
          </label>
        </div>

        <small>Ganze Zahlen · Maximum größer als Minimum</small>
      </fieldset>
    </div>}
  {extra&&dataType==='Häkchen'&&<RepeatEditor value={draft.repeat} set={repeat=>setDraft({...draft,repeat})}/>}
  {extra&&trackerTyp==='kosten'&&costEditor}
  {extra&&trackerTyp!=='routine'&&trackerTyp!=='kosten'&&<ExtraEditor draft={draft} set={setDraft}
            hideUnit={dataType==='Häkchen'} notes={trackerTyp==='notiz'} choices={choices}/>}
          <div className="modal__actions">
            <button
              className="button button--quiet"
              type="button"
              onClick={onClose}
            >
              Abbrechen
            </button>
            <button
              className="button button--primary"
              type="submit"
              disabled={(extra&&trackerTyp!=='routine'&&trackerTyp!=='kosten'&&choices&&!draft.optionen?.some(x=>x.trim()))||(!isMove && !name.trim()) || (needsParent && !parentId)}
            >
              <Check size={15} />
              Speichern
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export function DeleteModal({
  name,
  onClose,
  onConfirm,
}: {
  name: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="modal-backdrop" role="presentation">
      <section
        className="modal modal--confirm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-title"
      >
        <div className="modal__header">
          <div>
            <h2 className="modal__title" id="delete-title">
              Element löschen?
            </h2>
            <p className="modal__description">
              „{name}“ wird aus der lokalen Struktur entfernt. Die Daten des
              globalen Trackers bleiben erhalten, bis der Tracker selbst
              gelöscht wird.
            </p>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label="Dialog schließen"
          >
            <X size={17} />
          </button>
        </div>
        <div className="modal__actions">
          <button
            className="button button--quiet"
            type="button"
            onClick={onClose}
          >
            Abbrechen
          </button>
          <button
            className="button button--danger"
            type="button"
            onClick={onConfirm}
          >
            <Trash2 size={15} />
            Löschen
          </button>
        </div>
      </section>
    </div>
  );
}
