import type {Levels} from '../types';
import {MAX_PAUSE_SECONDS} from '../trainingPause';

const defaults:Levels={base:2,low:-1,high:1,rest1:0,rest3:0};

export function plan(value:Levels|undefined,level:number){
  const n=(key:keyof Levels)=>{
    const v=value?.[key];
    return typeof v==='number'&&Number.isInteger(v)?v:defaults[key];
  };
  const sets=n('base')+(level===1?n('low'):level===3?n('high'):0);
  const rest=level===1?n('rest1'):level===3?n('rest3'):0;
  return {sets:Math.min(99,Math.max(1,sets)),rest};
}

export function pauseFor(base:number,offset:number){
  return base>0?Math.min(MAX_PAUSE_SECONDS,Math.max(1,base+offset)):0;
}

export function LevelSettings({value,save}:{
  value?:Levels;save:(v:Levels)=>void
}){
  const c={...defaults,...value};

  function field(key:keyof Levels,label:string,step=1){
    const v=c[key];
    const min=key==='base'?1:step===1?-98:-5999;
    const max=key==='base'?99:step===1?98:5999;
    const change=(n:number)=>save({...c,[key]:Math.max(min,Math.min(max,n))});

    return <div>
      <span>{label}</span>
      <div className="tracker-actions">
        <button type="button" aria-label={label+' verringern'}
          disabled={v<=min} onClick={()=>change(v-step)}>−</button>
        <strong style={{flex:1,textAlign:'center'}}>
          {key!=='base'&&v>0?'+':''}{v}
        </strong>
        <button type="button" aria-label={label+' erhöhen'}
          disabled={v>=max} onClick={()=>change(v+step)}>+</button>
      </div>
    </div>;
  }

  return <details className="ht-block">
    <summary>Stufeneinstellungen</summary>
    <div className="ht-fields">
      <fieldset><legend>Stufe 2 · Standard</legend>
        {field('base','Sätze je Übung')}
        <small>Pause unverändert · automatisch oder manuell</small>
      </fieldset>

      {[1,3].map(i=><fieldset key={i}>
        <legend>Stufe {i} · {i===1?'Leicht':'Intensiv'}</legend>
        {field(i===1?'low':'high','Sätze gegenüber Stufe 2')}
        {field(i===1?'rest1':'rest3','Pausenänderung in Sekunden',5)}
        <small>Ergebnis pro Übung · {plan(c,i).sets} ×</small>
      </fieldset>)}
    </div>
  </details>;
}
