'use client';

import { useEffect, useState } from 'react';
import { alertsOn, audioReady, chime, keepAwake, letSleep, setAlerts, unlockAudio } from './alerts';

/** Schalter „Ton bei neuen Bestellungen“ auf der Startseite der Verwaltung. */
export default function AlertsToggle() {
  const [on, setOn] = useState<boolean | null>(null);
  const [needTap, setNeedTap] = useState(false);
  const [perm, setPerm] = useState<string>('default');
  useEffect(() => {
    setOn(alertsOn());
    setPerm('Notification' in window ? Notification.permission : 'unsupported');
    const t = setInterval(() => setNeedTap(alertsOn() && !audioReady()), 1000);
    return () => clearInterval(t);
  }, []);
  if (on === null) return null;

  const enable = async () => {
    unlockAudio(); setAlerts(true); setOn(true);
    if ('Notification' in window && Notification.permission === 'default') setPerm(await Notification.requestPermission());
    setTimeout(chime, 150);
    void keepAwake();
  };
  const disable = () => { setAlerts(false); setOn(false); void letSleep(); };

  if (!on) {
    return (
      <button type="button" className="a-alerts" onClick={enable}>
        <span aria-hidden="true">🔔</span>
        <span><strong>Ton bei neuen Bestellungen einschalten</strong><small>Mit Hinweis am Bildschirm, damit nichts übersehen wird.</small></span>
      </button>
    );
  }
  return (
    <div className="a-alerts a-alerts--on" role="status">
      <span aria-hidden="true">🔔</span>
      <span>
        <strong>{needTap ? 'Einmal hier tippen, damit der Ton spielt' : 'Ton ist an'}</strong>
        <small>
          {needTap ? 'Der Browser gibt den Ton erst nach einer Berührung frei.' : 'Diese Seite offen lassen, der Bildschirm bleibt an.'}
          {perm === 'denied' && ' Hinweise am Bildschirm sind im Browser blockiert.'}
        </small>
      </span>
      {needTap
        ? <button type="button" className="a-small" onClick={() => { unlockAudio(); setTimeout(chime, 100); }}>Ton testen</button>
        : <button type="button" className="a-small" onClick={disable}>Aus</button>}
    </div>
  );
}
