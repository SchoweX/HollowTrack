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

  return <details className="ht-block">
    <summary>Tracker-Archiv · {list.length}</summary>
    {!list.length&&<p>Noch keine archivierten Tracker.</p>}
    {list.map(t=>{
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
      </article>
    })}
  </details>;
}
