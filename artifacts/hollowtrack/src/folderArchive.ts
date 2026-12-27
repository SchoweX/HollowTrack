import type {Struktur,ArchiveInfo,Kategorie,Bereich,Tracker} from './types';
import {clone,localDate,newId} from './utils';

type Kind='kategorie'|'bereich';
type Entry=Kategorie|Bereich|Tracker;

export function archiveFolder(source:Struktur,kind:Kind,id:string,reason:string){
  const s=clone(source);

  const c=s.kategorien.find(x=>kind==='kategorie'?x.id===id:x.bereichIds.includes(id));

  if(!c||c.archive)return source;

  const areas=s.bereiche.filter(a=>c.bereichIds.includes(a.id)&&
    (kind==='kategorie'||a.id===id));

  if(kind==='bereich'&&(!areas.length||areas[0].archive))return source;

  const group=newId('archiv');
  const date=localDate();

  function mark(item:Entry,area?:Bereich){
    if(item.archive)return;

    const info:ArchiveInfo={
      group,date,reason:reason.trim(),previous:item.aktiv,
      category:c!.name,area:area?.name??'',areaId:area?.id??''
    };

    item.archive=info;
    item.aktiv=false;
  }

  if(kind==='kategorie')mark(c);

  for(const a of areas){
    if(a.archive)continue;

    mark(a,a);

    for(const t of s.tracker){
      if(a.trackerIds.includes(t.id))mark(t,a);
    }
  }

  return s;
}

export function restoreFolder(source:Struktur,kind:Kind,id:string){
  const s=clone(source);

  const c=s.kategorien.find(x=>kind==='kategorie'?x.id===id:x.bereichIds.includes(id));

  if(!c||(kind==='bereich'&&c.archive))return source;

  const root=kind==='kategorie'?c:s.bereiche.find(a=>a.id===id);

  const group=root?.archive?.group;

  if(!group)return source;

  for(const item of [...s.kategorien,...s.bereiche,...s.tracker]){
    if(item.archive?.group!==group)continue;

    item.aktiv=item.archive.previous??true;
    delete item.archive;
  }

  return s;
}
