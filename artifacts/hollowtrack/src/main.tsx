import { UpdateNotice } from './UpdateNotice';
import './UpdateNotice.css';
import { TesterLogin } from './TesterLogin';
import { createRoot } from 'react-dom/client';
import { Capacitor, registerPlugin } from '@capacitor/core';

import App from './App';

import './index.css';
import './night.css';


import {useState} from 'react';
import {STORAGE_STRUKTUR,STORAGE_TAGE} from './dataStore';

const marker='hollowtrack-export-v130';
const plugin=registerPlugin<{save(data:{filename:string;content:string}):Promise<void>}>('HollowBackup');

function UpgradeBackup(){
  const [busy,setBusy]=useState(false);
  const [msg,setMsg]=useState('');
  const [saved,setSaved]=useState(false);
  const [start,openApp]=useState(false);

  if(start)return <App/>;

  try{
    if(localStorage.getItem(marker)==='ok')return <App/>;

    const raw=localStorage.getItem(STORAGE_TAGE);
    const structure=localStorage.getItem(STORAGE_STRUKTUR);

    if(!raw&&!structure)return <App/>;

    const days=JSON.parse(raw??'[]');

    if(!Array.isArray(days))throw Error();
    if(!days.length)return <App/>;

    async function save(){
      setBusy(true);
      try{
        const struktur=JSON.parse(structure??'null');
        if(!struktur)throw Error();

        const now=new Date().toISOString();
        const filename='HollowTrack-vor-1.3-'+now.slice(0,19).replace(/:/g,'-')+'Z.json';

        const content=JSON.stringify({
          app:'HollowTrack',
          version:2,
          exportiertAm:now,
          struktur,
          tage:days
        },null,2);

        await plugin.save({filename,content});

        setSaved(true);
        setMsg('Sicherung fertig. Ab Android 10 unter Download/HollowTrack, sonst im gewählten Ordner.');

      }catch{
        setMsg('Abgebrochen oder fehlgeschlagen. Du kannst es erneut versuchen.');
      }finally{setBusy(false)}
    }

    const last=days.map(d=>d.datum).sort().at(-1);

    return <main className="app-shell" style={{paddingTop:60}}>
      <section className="sport-tracker ht-fields">
        <h2>Vor dem Start von 1.3</h2>
        <p>{days.length} Tage · Letzter Eintrag {last}</p>
        <p>Speichere zuerst deine bisherigen Daten als JSON.</p>

        <button className="button button--primary" disabled={busy}
          onClick={save}>Sicherung speichern</button>

        <p role="status">{msg}</p>

        <button className="button" disabled={busy} onClick={()=>{
          if(!saved&&!window.confirm('Wirklich ohne neue Sicherung fortfahren?'))return;
          if(saved){try{localStorage.setItem(marker,'ok')}catch{}}
          openApp(true);
        }}>{saved?'HollowTrack öffnen':'Ohne Sicherung fortfahren'}</button>
      </section>
    </main>;

  }catch{
    return <p>Altdaten nicht lesbar. Bitte keine App-Daten löschen.</p>;
  }
}

createRoot(document.getElementById('root')!).render(
  Capacitor.getPlatform()==='android'?<UpgradeBackup/>:<TesterLogin><App/><UpdateNotice/></TesterLogin>
);



/* HOLLOWTRACK_SERVICE_WORKER */
if ("serviceWorker" in navigator && import.meta.env.PROD && !Capacitor.isNativePlatform()) {
  window.addEventListener("load", () => {
    const base = import.meta.env.BASE_URL;
    navigator.serviceWorker.register(`${base}service-worker.js`, {
      scope: base,
    });
  });
}
