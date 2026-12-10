'use client';

import { useEffect, useState } from 'react';
import type { Texts } from '@/lib/site';

const KEY = 'gv-map-ok';

/**
 * Karte erst nach Zustimmung laden: vorher werden keine Daten an Google übertragen (DSGVO).
 * Wer „merken“ wählt, bekommt die Karte bei späteren Besuchen gleich (gespeichert nur im Browser, kein Cookie).
 */
export default function MapConsent({ address, t, lang }: { address: string; t: Texts; lang: 'de' | 'en' }) {
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  useEffect(() => { if (localStorage.getItem(KEY) === '1') setShow(true); }, []);
  const q = encodeURIComponent(address);
  if (show) {
    return (
      <>
        <iframe className="gv-map__frame" title={t.directions} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
          src={`https://www.google.com/maps?q=${q}&hl=${lang}&output=embed`} />
        {localStorage.getItem(KEY) === '1' && (
          <button type="button" className="gv-map__forget" onClick={() => { localStorage.removeItem(KEY); setShow(false); }}>{t.mapForget}</button>
        )}
      </>
    );
  }
  return (
    <div className="gv-map__consent">
      <p className="gv-muted">{t.mapNote}</p>
      <button type="button" className="gv-btn" onClick={() => { if (remember) localStorage.setItem(KEY, '1'); setShow(true); }}>{t.mapLoad}</button>
      <label className="gv-map__remember"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> {t.mapRemember}</label>
      <p className="gv-map__links">
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noopener noreferrer">{t.route}</a>
      </p>
    </div>
  );
}
