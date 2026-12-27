import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { testerAccess } from './testerAccess';
import './TesterLogin.css';

const marker = 'hollowtrack-tester-login-v1';
const base = import.meta.env.BASE_URL;

export function TesterLogin({children}:{children:ReactNode}) {
  const [name,setName] = useState('');
  const [password,setPassword] = useState('');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const [ready,setReady] = useState(()=>{
    try {
      return localStorage.getItem(marker) === testerAccess.salt;
    } catch { return false; }
  });

  async function login(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(busy)return;
    setBusy(true);
    setError('');

    try {
      if(!window.crypto?.subtle){
        setError('Bitte HollowTrack über HTTPS öffnen.');
        return;
      }

      const salt = Uint8Array.from(
        testerAccess.salt.match(/../g)!,
        value=>parseInt(value,16)
      );

      const key = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(name.trim()+'\0'+password),
        'PBKDF2',false,['deriveBits']
      );

      const result = await crypto.subtle.deriveBits({
        name:'PBKDF2',
        salt,
        iterations:testerAccess.iterations,
        hash:'SHA-256'
      },key,256);

      const hash = Array.from(new Uint8Array(result))
        .map(n=>n.toString(16).padStart(2,'0')).join('');

      if(hash!==testerAccess.hash){
        setError('Benutzername oder Passwort ist falsch.');
        setPassword('');
        return;
      }

      localStorage.setItem(marker,testerAccess.salt);
      setPassword('');
      setReady(true);
    } catch {
      setError('Anmeldung fehlgeschlagen. Gerätespeicher prüfen.');
    } finally {
      setBusy(false);
    }
  }

  if(ready)return <>{children}</>;

  const hour=new Date().getHours();
  const mountain=hour>=10&&hour<20
    ? 'hollowtrack-day.png'
    : 'hollowtrack-mountains.png';

  return (
    <main className="ht-login">
      <div className="ht-login-art" aria-hidden="true">
        <img className="ht-login-mountain"
          src={base+mountain} alt="" />
        <img className="ht-login-man"
          src={base+'hollowtrack-man.gif'} alt="" />
      </div>

      <div className="ht-login-brand">
        <img src={base+'hollowtrack-icon.png'} alt="" />
        <strong>Hollow<span>Track</span></strong>
      </div>

      <form className="ht-login-card" onSubmit={login}>
        <h1>Willkommen</h1>
        <p>Dein persönliches Tagebuch.</p>

        <label>Benutzername
          <input required autoComplete="username"
            autoCapitalize="none" spellCheck={false}
            value={name}
            onChange={e=>setName(e.target.value)}/>
        </label>

        <label>Passwort
          <input required type="password"
            autoComplete="current-password"
            value={password}
            onChange={e=>setPassword(e.target.value)}/>
        </label>

        {error&&<div role="alert">{error}</div>}

        <button type="submit" disabled={busy}>
          {busy?'Anmeldung läuft …':'Anmelden'}
        </button>

        <small>Deine Einträge bleiben auf diesem Gerät.</small>
      </form>
    </main>
  );
}
