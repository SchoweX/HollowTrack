import './CostEditor.css';
import type { KostenFavorit } from '../types';
import { euroZuCent } from '../costLogic';

export type KostenEntwurf = {
  id:string;
  name:string;
  preis:string;
  icon?:string;
};

export function kostenEntwurf(
  favoriten:KostenFavorit[]=[]
):KostenEntwurf[]{
  return favoriten.map(f=>({
    id:f.id,
    name:f.name,
    preis:(f.preisCent/100).toFixed(2).replace('.',','),
    ...(f.icon?{icon:f.icon}:{})
  }));
}

export function kostenSpeichern(
  rows:KostenEntwurf[]
):KostenFavorit[]|null{
  const result:KostenFavorit[]=[];

  for(const row of rows){
    const preis=euroZuCent(row.preis);
    if(!row.name.trim()||preis===null||preis<=0)return null;

    result.push({
      id:row.id,
      name:row.name.trim(),
      preisCent:preis,
      ...(row.icon?{icon:row.icon}:{})
    });
  }

  return result;
}

export function CostEditor({
  rows,onChange
}:{
  rows:KostenEntwurf[];
  onChange:(rows:KostenEntwurf[])=>void;
}){
  function edit(index:number,change:Partial<KostenEntwurf>){
    onChange(rows.map((r,i)=>
      i===index?{...r,...change}:r
    ));
  }

  function move(index:number,direction:number){
    const next=[...rows];
    const target=index+direction;
    if(target<0||target>=next.length)return;

    [next[index],next[target]]=[next[target],next[index]];
    onChange(next);
  }

  function add(){
    onChange([...rows,{
      id:'favorit-'+Date.now()+'-'+Math.random().toString(36).slice(2),
      name:'',
      preis:''
    }]);
  }

  return (
    <section className="ht-cost-editor">
      <h3>Schnellwahltasten</h3>

      <p>Hinterlege häufige Ausgaben mit einem festen Preis.
      Du kannst auch ohne Favoriten starten.</p>

      {rows.map((row,index)=>(
        <div className="ht-cost-favorite" key={row.id}>
          <div className="ht-cost-inputs">
            <label>
              Bezeichnung
              <input
                type="text"
                placeholder="z. B. Kaffee"
                value={row.name}
                maxLength={60}
                onChange={e=>edit(index,{name:e.target.value})}
              />
            </label>

            <label>
              Preis (€)
              <input
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={row.preis}
                onChange={e=>edit(index,{preis:e.target.value})}
              />
            </label>
          </div>

          <div className="ht-cost-actions">
            <button type="button"
              disabled={index===0}
              onClick={()=>move(index,-1)}>
              ↑ Hoch
            </button>
            <button type="button"
              disabled={index===rows.length-1}
              onClick={()=>move(index,1)}>
              ↓ Runter
            </button>
            <button type="button"
              onClick={()=>onChange(rows.filter(
                (_,i)=>i!==index
              ))}>
              Entfernen
            </button>
          </div>

          {row.preis!==''&&
            (euroZuCent(row.preis)??0)<=0&&
            <small role="alert">
              Bitte einen gültigen Preis eingeben.
            </small>}
        </div>
      ))}

      <button type="button"
        className="ht-cost-add"
        onClick={add}>
        ＋ Favorit hinzufügen
      </button>

      {rows.length>0&&
        <p>Preisänderungen gelten nur für zukünftige Buchungen.</p>}
    </section>
  );
}
