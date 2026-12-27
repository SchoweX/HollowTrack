import {useState} from 'react';
import {ResponsiveContainer,LineChart,Line,XAxis,YAxis,Tooltip,CartesianGrid,Legend} from 'recharts';
import {unit,metricKey} from '../trackerLogic';
import {recordValue} from '../records';
import {formatDate} from '../utils';
import type {Tracker,Tagesdatensatz,Metric} from '../types';

function time(n:number){
  const v=Math.round(n);
  return String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0');
}

function numberOf(m:Metric,v:unknown){
  if(m.kind==='Uhrzeit'&&typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d/.test(v))
    return +v.slice(0,2)*60 + +v.slice(3,5);
  return typeof v==='number'?v:null;
}

export function MetricStats({tracker:t,days}:{tracker:Tracker;days:Tagesdatensatz[]}){
  const rows=[...days].sort((a,b)=>a.datum.localeCompare(b.datum));

  const fields=(t.metrics??[]).filter(m=>!m.hidden||
    rows.some(d=>d.messwerte[metricKey(t,m)]!=null));

  const [off,toggle]=useState<string[]>([]);
  const groups=new Map<string,Metric[]>();

  for(const m of fields.filter(m=>!off.includes(m.id))){
    const k=m.kind+' '+unit(m);
    groups.set(k,[...(groups.get(k)??[]),m]);
  }

  const notes=rows.flatMap(d=>{
    const v=recordValue(d,t);
    const plus=d.messwerte[t.id+'::notiz'];
    const text=[Array.isArray(v)?v.join(', '):v,plus?'Notiz+: '+plus:'']
      .filter(x=>x!=null&&x!=='').join('\n');
    return text?[{date:d.datum,text}]:[];
  }).reverse();

  return <div className="ht-fields">
    {fields.map(m=><label className="ht-tick" key={m.id}>
      <input type="checkbox" checked={!off.includes(m.id)}
        onChange={e=>toggle(e.target.checked?off.filter(id=>id!==m.id):[...off,m.id])}/>
      {m.name} {unit(m)} {m.hidden?'· früheres Feld':''}
    </label>)}

    {[...groups].map(([key,ms])=>{
      const data=rows.map(d=>({
        tag:formatDate(d.datum),
        ...Object.fromEntries(ms.map((m,i)=>['v'+i,numberOf(m,d.messwerte[metricKey(t,m)])]))
      })).filter(d=>Object.values(d).some(v=>typeof v==='number'));

      const m=ms[0],clock=m.kind==='Uhrzeit';

      return <div key={key} style={{minWidth:0}}>
        <small>{key}</small>
        {data.length?<ResponsiveContainer width="100%" height={210}>
          <LineChart data={data}>
            <CartesianGrid vertical={false} stroke="#ffffff18"/>
            <XAxis dataKey="tag" minTickGap={20}/>
            <YAxis width={48} tickFormatter={clock?time:undefined}
              domain={m.kind==='Bewertung'?[m.min??1,m.max??10]:['auto','auto']}/>
            <Tooltip contentStyle={{background:'#102439'}}
              formatter={v=>clock?time(Number(v)):String(v)}/>
            <Legend/>
            {ms.map((f,i)=><Line key={f.id} name={f.name} dataKey={'v'+i}
              dot={{r:3.5}} strokeWidth={2}
              stroke={['#70dcff','#b099ff','#ffbf80','#6deac6'][i%4]}/>)}
          </LineChart>
        </ResponsiveContainer>:<p>Keine Werte im Zeitraum.</p>}
      </div>
    })}

    <details open={!fields.length}>
      <summary>{['Text','Mehrzeiliger Text'].includes(t.typ)?'Notizen':'Einträge'} · {notes.length}</summary>
      {notes.map(n=><p key={n.date} style={{whiteSpace:'pre-wrap'}}>
        <b>{formatDate(n.date)}</b><br/>{n.text}
      </p>)}
    </details>
  </div>;
}
