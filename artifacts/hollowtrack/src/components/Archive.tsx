import {restoreFolder} from '../folderArchive';
import type {Kategorie,Bereich} from '../types';
import {useState} from 'react';
import type {Struktur,Tracker,Tagesdatensatz} from '../types';
import {formatDate,clone} from '../utils';
import {deleteStructureElement} from '../structureMutations';

export function belongs(key:string,id:string){
  return key===id||key.startsWith(id+'::');
}

export function Archive({structure,days,setStructure,setDays}:{
  structure:Struktur;days:Tagesdatensatz[];
  setStructure:(s:Struktur)=>void;setDays:(d:Tagesdatensatz[])=>void
}){
  const [targets,pick]=useState<Record<string,string>>({});
  const areas=structure.kategorien.filter(c=>c.aktiv).flatMap(c=>
    structure.bereiche.filter(a=>a.aktiv&&c.bereichIds.includes(a.id))
      .map(a=>({id:a.id,name:c.name+' › '+a.name})));
  const list=structure.tracker.filter(t=>t.archive);

  function restore(t:Tracker,id:string){
    const s=clone(structure);
    const area=s.bereiche.find(a=>a.id===id);
    const item=s.tracker.find(v=>v.id===t.id);
    if(!area||!item?.archive||!areas.some(a=>a.id===id))return;
    delete item.archive;
    item.aktiv=true;
    for(const a of s.bereiche){
      if(a.id!==id)a.trackerIds=a.trackerIds.filter(k=>k!==item.id);
    }
    if(!area.trackerIds.includes(item.id)){
      area.trackerIds.push(item.id);
      item.position=Math.max(0,...s.tracker.map(x=>x.position))+1;
    }
    pick({...targets,[t.id]:id});
    setStructure(s);
  }

  function erase(t:Tracker){
    if(!t.archive||!confirm('„'+t.name+'“ samt allen Werten, Sätzen und Notizen endgültig löschen? Das lässt sich nicht rückgängig machen.'))return;
    const clean=clone(days);
    for(const d of clean){
      for(const map of [d.ereignisse,d.messwerte]){
        for(const k of Object.keys(map)){
          if(belongs(k,t.id)){
            delete map[k];
            d.geaendertAm=new Date().toISOString();
          }
        }
      }
    }
    setDays(clean);
    setStructure(deleteStructureElement(structure,'tracker',t.id));
  }

  
  function card(t:Tracker){
    if(t.archive?.group)return <p key={t.id}>↳ {t.name}</p>;
    const a=t.archive!;
      const target=targets[t.id]??areas.find(v=>v.id===a.areaId)?.id??'';
      const count=days.filter(d=>[...Object.keys(d.messwerte),
        ...Object.keys(d.ereignisse)].some(k=>belongs(k,t.id))).length;

      return <article className="ht-fields" key={t.id}>
        <strong>{t.name}</strong>
        <small>{a.category} › {a.area} · {formatDate(a.date)} · {count} {count===1?'Tag':'Tage'}</small>
        {a.reason&&<p>{a.reason}</p>}
        <label>Reaktivieren in
          <select value={target} onChange={e=>pick({...targets,[t.id]:e.target.value})}>
            <option value="">Bereich wählen</option>
            {areas.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </label>
        <button className="button" disabled={!target}
          onClick={()=>restore(t,target)}>Reaktivieren</button>
        <button className="button" style={{color:'#ffadba'}}
          onClick={()=>erase(t)}>Endgültig löschen</button>
      </article>;
  }

  function info(item:Kategorie|Bereich,locked=false){
    const a=item.archive;
    if(!a)return null;

    const cat='bereichIds' in item;

    return <div className="ht-fields">
      <small>{formatDate(a.date)} · {a.reason||'Ohne Begründung'}</small>
      {!locked&&<button type="button" className="button" onClick={()=>
        setStructure(restoreFolder(structure,cat?'kategorie':'bereich',item.id))}>
        {cat?'Kategorie':'Bereich'} reaktivieren
      </button>}
    </div>;
  }

  const shown=new Set<string>();

  const tree=structure.kategorien.map(c=>{
    const folders=structure.bereiche.filter(b=>c.bereichIds.includes(b.id)&&
      (b.archive||list.some(t=>b.trackerIds.includes(t.id))));

    if(!c.archive&&!folders.length)return null;

    return <details className="ht-block" key={c.id}>
      <summary>{c.name}{c.archive?' · archiviert':''}</summary>
      {info(c)}

      {folders.map(b=>{
        const items=list.filter(t=>b.trackerIds.includes(t.id));

        items.forEach(t=>shown.add(t.id));

        return <details className="ht-block" key={b.id}>
          <summary>{b.name} · {items.length}
            {b.archive&&b.archive.group!==c.archive?.group?' · separat archiviert':''}
          </summary>
          {info(b,!!c.archive)}
          {items.map(card)}
        </details>
      })}
    </details>
  });

  return <div className="ht-fields">
    <strong>Archiv · {list.length} Tracker</strong>
    {!tree.some(Boolean)&&!list.length&&<p>Das Archiv ist leer.</p>}
    {tree}
    {list.filter(t=>!shown.has(t.id)).map(card)}
  </div>;
}
