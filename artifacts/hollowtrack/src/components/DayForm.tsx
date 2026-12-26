import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Folder,
  FolderOpen,
  RotateCcw,
  Save,
} from 'lucide-react';

import type {
  Formularwert,
  Struktur,
  Tagesdatensatz,
} from '../types';
import { getAllTrackers, recordValue } from '../records';
import { valueExists } from '../utils';
import { browserDialogs } from '../platform';
import { InputField } from './InputField';

type DayFormProps = {
  structure: Struktur;
  date: string;
  days: Tagesdatensatz[];
  onField: (key:string,value:Formularwert,note?:boolean) => void;
  success: string;
};

export function DayForm({
  structure,
  date,
  days,
  onField,
  success,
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

  const categories = structure.kategorien
    .filter((category) => category.aktiv)
    .map((category) => {
      const areas = category.bereichIds
        .map((areaId) =>
          structure.bereiche.find((area) => area.id === areaId),
        )
        .filter(
          (area): area is NonNullable<typeof area> =>
            Boolean(area?.aktiv),
        )
        .map((area) => {
          const trackerIds = new Set(area.trackerIds);

          const trackers = structure.tracker.filter(
            (tracker) => tracker.aktiv && trackerIds.has(tracker.id),
          );

          return {
            area,
            trackers,
          };
        })
        .filter((group) => group.trackers.length > 0);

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
      record?.kategorieNotizen ??
        (record?.notizen && categories[0]
          ? { [categories[0].category.id]: record.notizen }
          : {}),
    );
  }, [date]);

  return (
    <div className="day-form">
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

      <div className="today-folder-tree" ref={folderTreeRef}>
        {categories.map(({ category, areas }) => (
          <details
            className="form-group today-category"
            key={category.id}
            open
          >
            <summary className="form-group__summary">
              <Folder size={17} />
              <span>{category.name}</span>
              <ChevronDown size={15} />
            </summary>

            <div className="today-category__content">
              {areas.map(({ area, trackers }) => (
                <details
                  className="form-group today-area"
                  key={area.id}
                  open
                >
                  <summary className="form-group__summary">
                    <FolderOpen size={16} />
                    <span>{area.name}</span>
                    <ChevronDown size={15} />
                  </summary>

                  <div className="today-area__trackers">
                    {trackers.map((tracker) => (
                      <div
                        className="field today-tracker-field"
                        key={tracker.id}
                      >
                        <InputField
                          item={tracker}
                          value={values[tracker.id]}
                          onChange={(value) => {
                            setValues(current => ({...current, [tracker.id]:value}));
                            onField(tracker.id,value);
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </details>
              ))}

              {category.selbsteinschaetzungAktiv ? (
                <label className="category-self-assessment">
                  <span className="category-self-assessment__label">
                    {category.selbsteinschaetzungName?.trim() ||
                      'Selbsteinschätzung'}
                  </span>

                  <textarea
                    value={categoryNotes[category.id] ?? ''}
                    onChange={(event) => {
                      const text = event.target.value;
                      setCategoryNotes(current => ({...current,[category.id]:text}));
                      onField(category.id,text,true);
                    }}
                    rows={6}
                    placeholder={`Persönlicher Eintrag zu ${category.name}`}
                  />
                </label>
              ) : null}
            </div>
          </details>
        ))}
      </div>



    </div>
  );
}
