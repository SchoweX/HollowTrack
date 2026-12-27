import {useEffect,useState} from 'react';
import {Capacitor} from '@capacitor/core';

export function UpdateNotice(){
  const [update,setUpdate]=useState<ServiceWorker|null>(null);
  const [later,setLater]=useState(false);
  const [busy,setBusy]=useState(false);

  useEffect(()=>{
    if(!('serviceWorker' in navigator) ||
       Capacitor.isNativePlatform() ||
       !import.meta.env.PROD)return;

    let active=true;
    let registration:ServiceWorkerRegistration|undefined;

    function inspect(){
      if(active && registration?.waiting &&
         navigator.serviceWorker.controller){
        setUpdate(registration.waiting);
      }
    }

    function found(){
      const worker=registration?.installing;
      if(!worker)return;
      worker.addEventListener('statechange',()=>{
        if(worker.state==='installed'){
          setTimeout(inspect,100);
        }
      });
    }

    function check(){
      if(navigator.onLine && registration){
        registration.update().catch(()=>{});
        inspect();
      }
    }

    navigator.serviceWorker.ready.then(reg=>{
      if(!active)return;
      registration=reg;
      reg.addEventListener('updatefound',found);
      found();
      inspect();
      check();
    });

    window.addEventListener('online',check);
    const timer=window.setInterval(check,1800000);

    return ()=>{
      active=false;
      window.removeEventListener('online',check);
      window.clearInterval(timer);
      registration?.removeEventListener('updatefound',found);
    };
  },[]);

  function install(){
    if(!update||busy)return;
    setBusy(true);
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      ()=>window.location.reload(),
      {once:true}
    );
    update.postMessage('ACTIVATE_UPDATE');
    window.setTimeout(()=>setBusy(false),10000);
  }

  if(!update||later)return null;

  return (
    <aside className="ht-update" role="status">
      <strong>HollowTrack Update verfügbar</strong>
      <p>Eine neue Version wurde heruntergeladen.
      Schließe deine Eingaben vor dem Aktualisieren ab.</p>
      <div>
        <button disabled={busy} onClick={install}>
          {busy?'Aktualisiere …':'Jetzt aktualisieren'}
        </button>
        <button disabled={busy} onClick={()=>setLater(true)}>
          Später
        </button>
      </div>
    </aside>
  );
}
