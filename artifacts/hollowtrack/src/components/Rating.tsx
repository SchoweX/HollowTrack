export function Rating({name,min=0,max=10,value,save}:{
  name:string;min?:number;max?:number;value:unknown;
  save:(v:number|undefined)=>void
}){
  if(max<=min)max=min+1;

  const empty=value==null||value==='';
  const n=empty?min:Number(value);
  const old=!empty&&(n<min||n>max);
  const pos=Math.max(min,Math.min(max,n));
  const parts=Math.min(30,Math.max(1,max-min));
  const label=empty?'Keine Angabe':String(value);

  return <div className="ht-scale">
    <div><span>{name}</span><strong>{label}</strong></div>

    <div className="ht-track">
      {Array.from({length:parts},(_,i)=>
        <i key={i} style={{background:!empty&&i<parts*(pos-min)/(max-min)?
          '#70dcff':'#294462'}}/>)}

      {!empty&&!old&&<b style={{left:100*(pos-min)/(max-min)+'%'}}/>}

      <input type="range" min={min} max={max} step={1} value={pos}
        aria-label={name} aria-valuetext={label}
        onChange={e=>save(e.currentTarget.valueAsNumber)}
        onClick={e=>{if(empty)save(e.currentTarget.valueAsNumber)}}/>
    </div>

    <div>
      <button type="button" onClick={()=>save(min)}>{min}</button>

      <button type="button" disabled={empty} onClick={()=>save(undefined)}>
        Zurücksetzen
      </button>

      <button type="button" onClick={()=>save(max)}>{max}</button>
    </div>

    {old&&<small>Gespeicherter Wert außerhalb der aktuellen Skala</small>}
  </div>;
}
