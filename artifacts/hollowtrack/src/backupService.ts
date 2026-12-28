import type { Struktur, Tagesdatensatz } from './types';

export type HollowTrackBackup = {
  version: number;
  app: 'HollowTrack';
  exportiertAm: string;
  struktur: Struktur;
  tage: Tagesdatensatz[];
};

export function createBackup(
  struktur: Struktur,
  tage: Tagesdatensatz[],
  exportiertAm = new Date().toISOString(),
): HollowTrackBackup {
  return {
    version: 2,
    app: 'HollowTrack',
    exportiertAm,
    struktur,
    tage,
  };
}

export function serializeBackup(backup: HollowTrackBackup): string {
  return JSON.stringify(backup, null, 2);
}

export function parseBackup(text: string): unknown {
  const data:unknown=JSON.parse(text);
  validateKostenBackup(data);
  return data;
}

export type BackupImportPreview = {
  struktur: Struktur | undefined;
  tage: Tagesdatensatz[];
};

export function prepareBackupImport(data: unknown): BackupImportPreview {
  if (!data || typeof data !== 'object') {
    throw new Error('Ungültige Sicherungsdatei.');
  }

  const record = data as Record<string, unknown>;

  if (!Array.isArray(record.tage)) {
    throw new Error('Keine Tagesdaten gefunden.');
  }

  return {
    struktur: record.struktur as Struktur | undefined,
    tage: record.tage as Tagesdatensatz[],
  };
}


function validateKostenBackup(data:unknown){
  function obj(v:unknown):v is Record<string,unknown>{
    return typeof v==='object'&&v!==null&&!Array.isArray(v);
  }

  function betrag(v:unknown){
    return typeof v==='number'&&Number.isSafeInteger(v)&&v>0;
  }

  function text(v:unknown){
    return typeof v==='string'&&v.trim().length>0;
  }

  if(!obj(data))return;

  if(obj(data.struktur)&&Array.isArray(data.struktur.tracker)){
    for(const tracker of data.struktur.tracker){
      if(!obj(tracker)||tracker.kostenFavoriten===undefined)continue;

      if(!Array.isArray(tracker.kostenFavoriten))
        throw new Error('Ungültige Kostenfavoriten.');

      const ids=new Set<string>();

      for(const f of tracker.kostenFavoriten){
        if(!obj(f)||typeof f.id!=='string'||!text(f.id)||
           !text(f.name)||!betrag(f.preisCent)||
           (f.icon!==undefined&&typeof f.icon!=='string')||
           ids.has(f.id))
          throw new Error('Beschädigter Kostenfavorit.');

        ids.add(f.id);
      }
    }
  }

  if(!Array.isArray(data.tage))return;

  for(const tag of data.tage){
    if(!obj(tag)||tag.kostenBuchungen===undefined)continue;

    if(!obj(tag.kostenBuchungen))
      throw new Error('Ungültige Kostendaten.');

    let summe=0;

    for(const [key,rows] of Object.entries(tag.kostenBuchungen)){
      if(!key.trim()||!Array.isArray(rows))
        throw new Error('Ungültiger Kostentracker.');

      const ids=new Set<string>();

      for(const row of rows){
        if(!obj(row)||typeof row.id!=='string'||!text(row.id)||
           !text(row.bezeichnung)||!betrag(row.betragCent)||
           typeof row.zeitpunkt!=='string'||
           !Number.isFinite(Date.parse(row.zeitpunkt))||
           (row.notiz!==undefined&&typeof row.notiz!=='string')||
           (row.favoritId!==undefined&&!text(row.favoritId))||
           ids.has(row.id))
          throw new Error('Ungültige oder doppelte Kostenbuchung.');

        ids.add(row.id);
        summe+=Number(row.betragCent);

        if(!Number.isSafeInteger(summe))
          throw new Error('Kostensumme zu hoch.');
      }
    }
  }
}
