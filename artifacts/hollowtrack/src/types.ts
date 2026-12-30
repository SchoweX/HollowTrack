export type Eingabetyp =
  | 'Zahl'
  | 'Dezimalzahl'
  | 'Text'
  | 'Mehrzeiliger Text'
  | 'Ja/Nein'
  | 'Bewertung 0 bis 10'
  | 'Auswahlliste'
  | 'Datum'
  | 'Uhrzeit'
  | 'Dauer'
  | 'Mehrfachauswahl';
export type TrackerTyp = 'routine' | 'kosten' | 'notiz'
  | 'standard'
  | 'training'
  | 'erinnerung'
  | 'schnellzaehler';

export type TrackerDatentyp = 'Häkchen' | 'Messwert' | 'Ereignis' | 'Notiz';
export type Datenquelle = 'manuell' | 'import' | 'externe-app';
export type Feldwert = string | number | boolean | string[];
export type Formularwert = Feldwert | undefined;

export type Wertebereich = { min?: number; max?: number; einheit?: string };
export type Tracker = Extra & {
  archive?:ArchiveInfo;
  info?:string; iconColor?:string;
  id: string;
  name: string;
  icon: string;
  farbe: string;
  aktiv: boolean;
  schnellnotiz: boolean;
  position: number;
  trackerTyp?: TrackerTyp;
  kostenFavoriten?: KostenFavorit[];
  routine?:import('./routines').Plan;
  typ: Eingabetyp;
  datentyp: TrackerDatentyp;
  einheit?: string;
  untereinheit?: string;
  referenzbereich?: Wertebereich;
  zielbereich?: Wertebereich;
  benachrichtigung?: { aktiv: boolean; zeit?: string };
  schnelltracking: boolean;
  analyseAktiv: boolean;
  lueckenassistent: boolean;
  datenquelle: Datenquelle;
  optionen?: string[];
  erfassungsart?: 'einzelwert' | 'saetze';
  trainingsgewichtAktiv?: boolean;
  trainingsgewicht?: number;
};

export type Kategorie = {
  archive?:ArchiveInfo;
  info?:string; iconColor?:string;
  id: string;
  name: string;
  icon: string;
  aktiv: boolean;
  position: number;
  bereichIds: string[];
  zweck?: 'heute' | 'sport' | 'ernaehrung';
  selbsteinschaetzungAktiv?: boolean;
  selbsteinschaetzungName?: string;
};
export type Bereich = {
  icon?:string;
  archive?:ArchiveInfo;
  info?:string; iconColor?:string;
  id: string;
  name: string;
  aktiv: boolean;
  position: number;
  trackerIds: string[];
};
export type DiaetModus = {
  id: string;
  name: string;
  start?: string;
  ende?: string;
  ernaehrungsform?: string;
  sport: boolean;
  besondererVerzicht?: string;
  referenzwerte?: Record<string, number | string>;
};
export type ExterneAnbindung = {
  id: 'android-health-connect' | 'apple-health' | 'fitbit' | 'garmin';
  name: string;
  aktiv: boolean;
  zuletztSynchronisiert?: string;
};
export type Levels={
  base:number;low:number;high:number;rest1:number;rest3:number
};
export type Struktur = {
  routineTemplates?:import('./routines').SavedPlan[];
  levels?:Levels;
  version: 2;
  kategorien: Kategorie[];
  bereiche: Bereich[];
  tracker: Tracker[];
  diaetModi: DiaetModus[];
  externeAnbindungen: ExterneAnbindung[];
};

export type Tagesdatensatz = {
  id: string;
  datum: string;
  messwerte: Record<string, Feldwert>;
  ereignisse: Record<string, Feldwert>;
  notizen: string;
  kategorieNotizen?: Record<string, string>;
  kostenBuchungen?: Record<string, KostenBuchung[]>;
  erstelltAm: string;
  geaendertAm: string;
};
export type Sicherungsinfo = { letzteSicherung?: string; letzterImport?: string; };
export type ElementTyp = 'kategorie' | 'bereich' | 'tracker';
export type ModalState =
  | { mode: 'create'; type: ElementTyp }
  | { mode: 'rename'; type: 'kategorie' | 'bereich'; id: string }
  | { mode: 'move'; type: 'bereich'; id: string }
  | { mode: 'edit'; type: ElementTyp; id: string }
  | null;
export type PageId =
  | 'heute'
  | 'tracker'
  | 'verlauf'
  | 'statistik'
  | 'sport' | 'ernaehrung'
  | 'einstellungen';

export type ImportKonflikt = 'behalten' | 'uebernehmen' | 'zusammenfuehren';
export type ImportVorschau = { tage: Tagesdatensatz[]; struktur?: Struktur; konfliktTage: string[]; neueTage: string[] };

export type Metric = {
  id:string; name:string;
  kind:'Zahl'|'Dezimalzahl'|'Bewertung'|'Uhrzeit'|'Dauer';
  unit?:string; min?:number; max?:number; hidden?:boolean;
};
export type Extra = {
  repeat?:import('./schedule').Repeat;
  scaleMin?:number;scaleMax?:number;
  notePlus?:'kurz'|'lang'; metrics?:Metric[];
  einheit?:string; optionen?:string[];
};

export type ArchiveInfo={
  date:string;areaId:string;area:string;category:string;reason:string;
  group?:string;previous?:boolean;
};


export interface KostenFavorit {
  id: string;
  name: string;
  preisCent: number;
  icon?: string;
}

export interface KostenBuchung {
  id: string;
  bezeichnung: string;
  betragCent: number;
  zeitpunkt: string;
  favoritId?: string;
  notiz?: string;
}
