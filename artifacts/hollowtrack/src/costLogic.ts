import type { KostenBuchung, KostenFavorit } from './types';

export function euroZuCent(value:string):number|null {
  const text=value.trim().replace(',','.');
  if(!/^\d+(\.\d{1,2})?$/.test(text))return null;

  const [euro,cent='']=text.split('.');
  const result=Number(euro)*100+Number(cent.padEnd(2,'0'));

  return Number.isSafeInteger(result)&&result>=0
    ? result : null;
}

export function formatKosten(cent:number):string {
  return new Intl.NumberFormat('de-DE',{
    style:'currency',
    currency:'EUR'
  }).format(cent/100);
}

export function kostenSumme(
  buchungen:KostenBuchung[]
):number {
  return buchungen.reduce((sum,b)=>{
    const total=sum+b.betragCent;
    if(!Number.isSafeInteger(total)){
      throw new Error('Ungültiger Gesamtbetrag');
    }
    return total;
  },0);
}

export function neueBuchung(
  bezeichnung:string,
  betragCent:number,
  notiz?:string,
  favoritId?:string
):KostenBuchung {
  if(!Number.isSafeInteger(betragCent)||betragCent<=0){
    throw new Error('Ungültiger Betrag');
  }

  return {
    id:'kosten-'+Date.now()+'-'+Math.random().toString(36).slice(2),
    bezeichnung:bezeichnung.trim()||'Ausgabe',
    betragCent,
    zeitpunkt:new Date().toISOString(),
    ...(favoritId?{favoritId}:{}),
    ...(notiz?.trim()?{notiz:notiz.trim()}:{})
  };
}

export function favoritBuchen(
  favorit:KostenFavorit,
  sonderpreisCent?:number
):KostenBuchung {
  return neueBuchung(
    favorit.name,
    sonderpreisCent??favorit.preisCent,
    undefined,
    favorit.id
  );
}

export function kostenVergleich(
  aktuell:number,
  vorher:number
){
  const differenz=vorher-aktuell;
  return {
    differenz,
    prozent:vorher>0
      ? Math.round(differenz/vorher*1000)/10
      : null,
    gespart:differenz>0,
    mehrAusgegeben:differenz<0
  };
}
