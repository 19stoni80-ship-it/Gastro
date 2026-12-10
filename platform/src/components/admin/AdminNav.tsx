'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { alertsOn, chime, keepAwake, notify, unlockAudio } from './alerts';

const I = (d: string) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const TABS = [
  { href: '/verwaltung', label: 'Heute', icon: I('M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z') },
  { href: '/verwaltung/speisekarte', label: 'Speisekarte', icon: I('M4 4h16v16H4zM8 8h8M8 12h8M8 16h5') },
  { href: '/verwaltung/zeiten', label: 'Zeiten', icon: I('M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z') },
  { href: '/verwaltung/fotos', label: 'Fotos', icon: I('M4 7h3l2-3h6l2 3h3v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z') },
  { href: '/verwaltung/einstellungen', label: 'Mehr', icon: I('M4 6h16M4 12h16M4 18h16') },
];

export default function AdminNav({ open }: { open: number }) {
  const path = usePathname();
  const router = useRouter();
  // Neue Bestellungen und Reservierungen erscheinen von selbst. Alle 15 Sekunden nachsehen, auch wenn der Tab
  // im Hintergrund ist, damit Ton und Hinweis kommen. Die Seite selbst wird nur neu geladen, wenn sie sichtbar ist.
  const last = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    const touch = () => { if (alertsOn()) unlockAudio(); };
    window.addEventListener('pointerdown', touch);
    const onVis = () => { if (document.visibilityState === 'visible' && alertsOn()) void keepAwake(); };
    document.addEventListener('visibilitychange', onVis); onVis();
    let stop = false;
    const tick = async () => {
      try {
        const res = await fetch('/verwaltung/neu', { cache: 'no-store' });
        if (!res.ok || !res.headers.get('content-type')?.includes('json')) return;
        const d: { open: number; last: string | null; kind: string | null; label: string | null } = await res.json();
        if (stop) return;
        const base = document.title.replace(/^\(\d+\) /, '');
        document.title = d.open > 0 ? `(${d.open}) ${base}` : base;
        if (last.current !== undefined && d.last && d.last !== last.current) {
          if (alertsOn()) {
            chime();
            notify(d.kind === 'order' ? 'Neue Bestellung' : 'Neue Reservierung', d.label ?? '');
          }
          if (document.visibilityState === 'visible') router.refresh();
        } else if (document.visibilityState === 'visible') {
          router.refresh();
        }
        last.current = d.last;
      } catch { /* offline: beim nächsten Mal */ }
    };
    void tick();
    const t = setInterval(tick, 15000);
    return () => { stop = true; clearInterval(t); window.removeEventListener('pointerdown', touch); document.removeEventListener('visibilitychange', onVis); };
  }, [router]);
  return (
    <nav className="a-nav" aria-label="Bereiche">
      <div className="a-nav__in">
        {TABS.map((t) => {
          const active = t.href === '/verwaltung' ? path === t.href : path.startsWith(t.href);
          return (
            <Link key={t.href} href={t.href} aria-current={active ? 'page' : undefined}>
              <span className="a-nav__ic">{t.icon}{t.href === '/verwaltung' && open > 0 && <span className="a-badge" aria-label={`${open} offen`}>{open}</span>}</span>
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
