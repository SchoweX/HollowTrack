import {Mark} from './Palette'
import {useState} from 'react';
import type {
  Tracker,Tagesdatensatz,KostenBuchung,KostenFavorit
} from '../types';
import {
  favoritBuchen,formatKosten,kostenSumme,
  neueBuchung,euroZuCent
} from '../costLogic';

type Props={
  t:Tracker;
  days:Tagesdatensatz[];
  date:string;
  save:(update:(rows:KostenBuchung[])=>KostenBuchung[])=>void;
};

export function CostTracker({t,days,date,save}:Props){
  const [all,setAll]=useState(false);
  const [open,setOpen]=useState(false);
  const [manual,setManual]=useState(false);
  const [name,setName]=useState('');
  const [price,setPrice]=useState('');
  const [error,setError]=useState('');

  const rows=days.find(d=>d.datum===date)
    ?.kostenBuchungen?.[t.id]??[];

  const month=days
    .filter(d=>d.datum.slice(0,7)===date.slice(0,7))
    .flatMap(d=>d.kostenBuchungen?.[t.id]??[]);

  const favorites=t.kostenFavoriten??[];

  function add(f:KostenFavorit){
    const booking=favoritBuchen(f);
    save(old=>[...old,booking]);
  }

  function addManual(){
    const cents=euroZuCent(price);

    if(cents===null||cents<=0){
      setError('Bitte einen gültigen Betrag eingeben.');
      return;
    }

    const booking=neueBuchung(name,cents);
    save(old=>[...old,booking]);

    setName('');
    setPrice('');
    setError('');
    setManual(false);
  }

  function remove(id:string){
    save(old=>old.filter(row=>row.id!==id));
  }

  return (
    <section className="ht-cost">
      <div className="ht-cost-title">{t.icon!=='Activity'&&<Mark item={t}/>} {t.name}</div>
      {t.info&&<small className="ht-info">{t.info}</small>}

      <div className="ht-cost-grid">
        {(all?favorites:favorites.slice(0,6)).map(f=>(
          <button type="button" key={f.id}
            className="ht-cost-quick"
            onClick={()=>add(f)}>
            <span>{f.name}</span>
            <strong>{formatKosten(f.preisCent)}</strong>
            <span aria-hidden="true">＋</span>
          </button>
        ))}
      </div>

      {favorites.length>6&&<button type="button" className="ht-cost-undo" aria-expanded={all} onClick={()=>setAll(!all)}>{all?'Weniger anzeigen':'Alle '+favorites.length+' anzeigen'}</button>}
      <button type="button"
        className="ht-cost-manual"
        onClick={()=>setManual(!manual)}>
        {manual?'Schließen':'＋ Individuelle Ausgabe'}
      </button>

      {manual&&<div className="ht-cost-entry">
        <input placeholder="Bezeichnung (optional)"
          aria-label="Bezeichnung"
          value={name}
          onChange={e=>setName(e.target.value)}/>
        <input placeholder="0,00 €"
          aria-label="Betrag in Euro"
          inputMode="decimal"
          value={price}
          onChange={e=>setPrice(e.target.value)}/>
        {error&&<small role="alert">{error}</small>}
        <button type="button" onClick={addManual}>
          Ausgabe hinzufügen
        </button>
      </div>}

      <button type="button" className="ht-cost-total"
        aria-expanded={open}
        onClick={()=>setOpen(!open)}>
        <span>Tagessumme {open?'⌃':'⌄'}</span>
        <strong>{formatKosten(kostenSumme(rows))}</strong>
      </button>

      <div className="ht-cost-month">
        <span>Monatssumme</span>
        <strong>{formatKosten(kostenSumme(month))}</strong>
      </div>

      {open&&<div className="ht-cost-list">
        {rows.length===0&&<small>Keine Ausgaben</small>}
        {[...rows].reverse().map(row=>(
          <div key={row.id}>
            <span>{row.bezeichnung}</span>
            <strong>{formatKosten(row.betragCent)}</strong>
            <button type="button"
              aria-label={row.bezeichnung+' löschen'}
              onClick={()=>{
                if(window.confirm('Buchung löschen?'))
                  remove(row.id);
              }}>×</button>
          </div>
        ))}
      </div>}

      {rows.length>0&&
        <button type="button" className="ht-cost-undo"
          onClick={()=>remove(rows[rows.length-1].id)}>
          ↶ Letzte Buchung rückgängig machen
        </button>}
    </section>
  );
}

export function BoundCost({t,days,date,updateDay}:Omit<Props,'save'>&{
 updateDay:(apply:(next:Tagesdatensatz)=>void)=>void
}){
 return <CostTracker key={t.id+date} t={t} days={days} date={date}
 save={update=>updateDay(next=>{
   next.kostenBuchungen??={}
   const result=update(next.kostenBuchungen[t.id]??[])
   if(result.length)next.kostenBuchungen[t.id]=result
   else delete next.kostenBuchungen[t.id]
 })}/>
}
