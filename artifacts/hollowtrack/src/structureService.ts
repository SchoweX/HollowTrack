import type {
  Bereich,
  Eingabetyp,
  ExterneAnbindung,
  Kategorie,
  Struktur,
  Tracker,
  TrackerDatentyp,
  TrackerTyp,
} from './types';


const externalDefaults: ExterneAnbindung[] = [
  { id: 'android-health-connect', name: 'Android Health Connect', aktiv: false },
  { id: 'apple-health', name: 'Apple Health', aktiv: false },
  { id: 'fitbit', name: 'Fitbit', aktiv: false },
  { id: 'garmin', name: 'Garmin', aktiv: false },
];

import {
  clone,
  formatDate,
  formatDateTime,
  formatNumber,
  localDate,
  newId,
  slug,
  sorted,
  valueExists,
} from './utils';
import { categoryIcon, categoryIconMap } from './categoryIcons';

export function makeTracker(
  id: string,
  name: string,
  typ: Eingabetyp,
  datentyp: TrackerDatentyp,
  position: number,
  einheit?: string,
  optionen?: string[],
  erfassungsart: 'einzelwert' | 'saetze' = 'einzelwert',
  trackerTyp: TrackerTyp = 'standard',
): Tracker {
  return {
    id: `tracker-${id}`, name, icon: 'Activity', farbe: '#1e6b65', aktiv: true, schnellnotiz: false, position, typ, datentyp,
    einheit, optionen, schnelltracking: false, analyseAktiv: true, lueckenassistent: false, datenquelle: 'manuell',
    benachrichtigung: { aktiv: false },
    erfassungsart,
    trackerTyp,
  };
}

type DefaultArea = { name: string; trackers: Tracker[] };
const defaultAreas: { category: string; areas: DefaultArea[] }[] = [
  {
    category: 'Körper & Gesundheit',
    areas: [
      { name: 'Schlaf', trackers: [makeTracker('schlafdauer', 'Schlafdauer', 'Dezimalzahl', 'Messwert', 1, 'Stunden'), makeTracker('bettzeit-beginn', 'Beginn der Bettzeit', 'Uhrzeit', 'Messwert', 2), makeTracker('bettzeit-ende', 'Ende der Bettzeit', 'Uhrzeit', 'Messwert', 3), makeTracker('schlafqualitaet', 'subjektive Schlafqualität', 'Bewertung 0 bis 10', 'Messwert', 4)] },
      { name: 'Wohlbefinden', trackers: [makeTracker('energie', 'Energie', 'Bewertung 0 bis 10', 'Messwert', 1), makeTracker('konzentration', 'Konzentration', 'Bewertung 0 bis 10', 'Messwert', 2), makeTracker('stimmung', 'Stimmung', 'Bewertung 0 bis 10', 'Messwert', 3)] },
      { name: 'Training & Aktivität', trackers: [makeTracker('training-durchgefuehrt', 'Training durchgeführt', 'Ja/Nein', 'Ereignis', 1), makeTracker('trainingsart', 'Trainingsart', 'Text', 'Ereignis', 2), makeTracker('trainingsstufe', 'Trainingsstufe', 'Auswahlliste', 'Ereignis', 3, undefined, ['keine', 'Stufe 1', 'Stufe 2', 'Stufe 3']), makeTracker('fahrradkilometer', 'Fahrradkilometer', 'Dezimalzahl', 'Messwert', 4, 'km')] },
      { name: 'Ernährung', trackers: [makeTracker('hauptgericht', 'Hauptgericht', 'Text', 'Ereignis', 1), makeTracker('anteil-hauptgericht', 'Anteil Hauptgericht', 'Dezimalzahl', 'Messwert', 4, 'Portionen'), makeTracker('zusaetzliche-lebensmittel', 'zusätzliche Lebensmittel', 'Mehrzeiliger Text', 'Ereignis', 5), makeTracker('zusaetzliche-kohlenhydrate', 'geschätzte zusätzliche Kohlenhydrate', 'Dezimalzahl', 'Messwert', 6, 'g')] },
      { name: 'Hunger & Sättigung', trackers: [makeTracker('hunger-nach-essen', 'körperlicher Hunger nach dem Essen', 'Bewertung 0 bis 10', 'Messwert', 1), makeTracker('suessappetit-nach-essen', 'Süßappetit nach dem Essen', 'Bewertung 0 bis 10', 'Messwert', 2), makeTracker('saettigung-direkt', 'Sättigung direkt nach dem Essen', 'Bewertung 0 bis 10', 'Messwert', 3), makeTracker('spaeterer-hunger', 'späterer Hunger', 'Bewertung 0 bis 10', 'Messwert', 4)] },
      { name: 'Körperwerte', trackers: [] },
    ],
  },
  { category: 'Garten', areas: [{ name: 'Wetter & Umwelt', trackers: [] }, { name: 'Pflanzen', trackers: [] }, { name: 'Pflege', trackers: [] }, { name: 'Arbeiten & Kosten', trackers: [] }] },
];

export function initialStructure(): Struktur {
  const kategorien: Kategorie[] = [];
  const bereiche: Bereich[] = [];
    const tracker: Tracker[] = [];
  defaultAreas.forEach((category, categoryIndex) => {
    const categoryId = `kategorie-${slug(category.category)}`;
    const categoryAreaIds: string[] = [];
    category.areas.forEach((area, areaIndex) => {
      const areaId = `bereich-${slug(area.name)}`;
      categoryAreaIds.push(areaId);
      bereiche.push({ id: areaId, name: area.name, aktiv: true, position: areaIndex + 1, trackerIds: area.trackers.map((item) => item.id) });
            tracker.push(...area.trackers);
    });
    kategorien.push({ id: categoryId, name: category.category, ...(categoryIndex ? {} : {selbsteinschaetzungAktiv:true,selbsteinschaetzungName:'Tagebuch'}), icon: categoryIndex ? 'Leaf' : 'ShieldCheck', aktiv: true, position: categoryIndex + 1, bereichIds: categoryAreaIds });
  });
  return { version: 2, kategorien, bereiche, tracker, diaetModi: [], externeAnbindungen: clone(externalDefaults) };
}

export function migrateLegacy(legacy: { oberordner?: Array<{ id: string; name: string; aktiv: boolean; position: number; unterordner?: Array<{ id: string; name: string; aktiv: boolean; position: number; tracker?: Tracker[] }> }> }): Struktur {
  const result: Struktur = {
    version: 2,
    kategorien: [],
    bereiche: [],
    tracker: [],
    diaetModi: [],
    externeAnbindungen: clone(externalDefaults),
  };

  (legacy.oberordner || []).forEach((folder, folderIndex) => {
    const categoryId = folder.id || newId('kategorie');
    const category: Kategorie = {
      id: categoryId,
      name: folder.name,
      icon: 'FolderOpen',
      aktiv: folder.aktiv !== false,
      position: folder.position || folderIndex + 1,
      bereichIds: [],
    };

    (folder.unterordner || []).forEach((subfolder, subIndex) => {
      const areaId = subfolder.id || newId('bereich');
      const trackerIds: string[] = [];

      (subfolder.tracker || []).forEach((oldItem, trackerIndex) => {
        const existing = result.tracker.find((item) => item.id === oldItem.id);

        if (existing) {
          trackerIds.push(existing.id);
          return;
        }

        result.tracker.push({
          ...makeTracker(
            oldItem.id.replace(/^tracker-/, ''),
            oldItem.name,
            oldItem.typ,
            oldItem.datentyp,
            oldItem.position || trackerIndex + 1,
            oldItem.einheit,
            oldItem.optionen,
          ),
          ...oldItem,
          icon: oldItem.icon || 'Activity',
          farbe: oldItem.farbe || '#1e6b65',
          schnellnotiz: oldItem.schnellnotiz || false,
          schnelltracking: oldItem.schnelltracking || false,
          analyseAktiv: oldItem.analyseAktiv !== false,
          lueckenassistent: oldItem.lueckenassistent || false,
          datenquelle: oldItem.datenquelle || 'manuell',
        });

        trackerIds.push(oldItem.id);
      });

      category.bereichIds.push(areaId);

      result.bereiche.push({
        id: areaId,
        name: subfolder.name,
        aktiv: subfolder.aktiv !== false,
        position: subfolder.position || subIndex + 1,
        trackerIds,
      });
    });

    result.kategorien.push(category);
  });

  return result;
}

export function mergeStructure(current: Struktur, incoming: Struktur): Struktur {
  const result = clone(current);

  incoming.kategorien.forEach((category) => {
    let targetCategory = result.kategorien.find(
      (item) => item.id === category.id,
    );

    if (!targetCategory) {
      result.kategorien.push(clone(category));
      return;
    }

    category.bereichIds.forEach((areaId) => {
      if (!targetCategory!.bereichIds.includes(areaId)) {
        targetCategory!.bereichIds.push(areaId);
      }
    });
  });

  incoming.bereiche.forEach((area) => {
    const target = result.bereiche.find((item) => item.id === area.id);

    if (!target) {
      result.bereiche.push(clone(area));
      return;
    }

    area.trackerIds.forEach((trackerId) => {
      if (!target.trackerIds.includes(trackerId)) {
        target.trackerIds.push(trackerId);
      }
    });
  });

  incoming.tracker.forEach((item) => {
    if (!result.tracker.some((currentItem) => currentItem.id === item.id)) {
      result.tracker.push(clone(item));
    }
  });

  result.diaetModi = result.diaetModi || [];
  result.externeAnbindungen =
    result.externeAnbindungen?.length
      ? result.externeAnbindungen
      : clone(externalDefaults);

  return result;
}


function organizePurposeCategories(structure: Struktur): Struktur {
  const result = clone(structure);

  const normalizeName = (value: string) =>
    value.trim().toLowerCase().replace(/ä/g, 'ae');

  const nutritionAreaIds = result.bereiche
    .filter((area) => {
      const name = normalizeName(area.name);
      return name === 'ernaehrung' || name === 'hunger & saettigung';
    })
    .map((area) => area.id);

  if (nutritionAreaIds.length === 0) return result;

  let nutritionCategory = result.kategorien.find(
    (category) =>
      category.zweck === 'ernaehrung' ||
      normalizeName(category.name) === 'ernaehrung',
  );

  if (!nutritionCategory) {
    nutritionCategory = {
      id: 'kategorie-ernaehrung',
      name: 'Ernährung',
      icon: 'Utensils',
      aktiv: true,
      position: result.kategorien.length + 1,
      bereichIds: [],
      zweck: 'ernaehrung',
    };

    result.kategorien.push(nutritionCategory);
  } else {
    nutritionCategory.zweck = 'ernaehrung';
  }

  result.kategorien.forEach((category) => {
    category.bereichIds = category.bereichIds.filter(
      (areaId) => !nutritionAreaIds.includes(areaId),
    );
  });

  nutritionCategory.bereichIds.push(...nutritionAreaIds);

  nutritionAreaIds.forEach((areaId, index) => {
    const area = result.bereiche.find((item) => item.id === areaId);
    if (area) area.position = index + 1;
  });

  return result;
}

export function normalizeStructure(saved: unknown): Struktur {
  const base = initialStructure();

  if (
    saved &&
    typeof saved === 'object' &&
    Array.isArray((saved as Struktur).kategorien)
  ) {
    const raw = clone(saved as any);

    const oldViews = Array.isArray(raw.ansichten)
      ? raw.ansichten
      : [];

    raw.bereiche = Array.isArray(raw.bereiche)
      ? raw.bereiche.map((area: any) => {
          if (Array.isArray(area.trackerIds)) {
            return area;
          }

          const trackerIds = Array.isArray(area.ansichtIds)
            ? area.ansichtIds.flatMap((viewId: string) => {
                const view = oldViews.find(
                  (item: any) => item.id === viewId,
                );

                return Array.isArray(view?.trackerIds)
                  ? view.trackerIds
                  : [];
              })
            : [];

          const {
            ansichtIds: _ansichtIds,
            ...cleanArea
          } = area;

          return {
            ...cleanArea,
            trackerIds: [...new Set(trackerIds)],
          };
        })
      : [];

    delete raw.ansichten;

    
    if(raw.kategorien.some((c:Kategorie)=>c.zweck==='ernaehrung'))return raw as Struktur;
    return organizePurposeCategories(raw as Struktur);
  }

  if (
    saved &&
    typeof saved === 'object' &&
    Array.isArray((saved as { oberordner?: unknown }).oberordner)
  ) {
    return organizePurposeCategories(
      mergeStructure(
        base,
        migrateLegacy(
          saved as {
            oberordner: Array<{
              id: string;
              name: string;
              aktiv: boolean;
              position: number;
              unterordner?: Array<{
                id: string;
                name: string;
                aktiv: boolean;
                position: number;
                tracker?: Tracker[];
              }>;
            }>;
          },
        ),
      ),
    );
  }

  // Only for first launch. Do not inject a second sport category into saved profiles.
  const sport = 'kategorie-sport';
  const area = 'bereich-grunduebungen';
  const exercises = [['liegestuetz', 'Liegestütze'], ['kniebeuge', 'Kniebeugen']].map(
    ([id, name], i) => makeTracker(id, name, 'Zahl', 'Messwert', i + 1, 'Wdh.', undefined, 'saetze', 'training'),
  );
  base.tracker.push(...exercises);
  base.bereiche.push({id: area, name:'Grundübungen', aktiv:true, position:1, trackerIds: exercises.map(t=>t.id)});
  base.kategorien.push({id:sport, name:'Sport', icon:'Dumbbell', aktiv:true, zweck:'sport', position:3, bereichIds:[area]});
  return organizePurposeCategories(base);
}
