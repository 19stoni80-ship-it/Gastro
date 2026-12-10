'use client';

import { useState } from 'react';
import type { Texts } from '@/lib/site';

/** Karte erst nach Klick laden: vorher werden keine Daten an Google übertragen (DSGVO). */
export default function MapConsent({ address, t, lang }: { address: string; t: Texts; lang: 'de' | 'en' }) {
  const [show, setShow] = useState(false);
  const q = encodeURIComponent(address);
  if (show) {
    return <iframe className="gv-map__frame" title={t.directions} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
      src={`https://www.google.com/maps?q=${q}&hl=${lang}&output=embed`} />;
  }
  return (
    <div className="gv-map__consent">
      <p className="gv-muted">{t.mapNote}</p>
      <button type="button" className="gv-btn" onClick={() => setShow(true)}>{t.mapLoad}</button>
      <p className="gv-map__links">
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noopener noreferrer">{t.route}</a>
      </p>
    </div>
  );
}
