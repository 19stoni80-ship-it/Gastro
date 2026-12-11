'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { alertsOn, chime, keepAwake, notify, unlockAudio } from './alerts';

const I = (d: string) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const IC = {
  heute: I('M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'),
  plan: I('M4 5h16v15H4zM4 10h16M9 3v4M15 3v4'),
  karte: I('M4 4h16v16H4zM8 8h8M8 12h8M8 16h5'),
  lunch: I('M5 3v8a3 3 0 0 0 6 0V3M8 3v18M17 3c-2 2-2 6 0 8v10'),
  zeiten: I('M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z'),
  fotos: I('M4 7h3l2-3h6l2 3h3v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'),
  seite: I('M4 4h16v6H4zM4 14h7v6H4zM15 14h5v6h-5z'),
  tische: I('M3 9h18M5 9v10M19 9v10M8 5h8'),
  stats: I('M4 20V10M10 20V4M16 20v-7M22 20H2'),
  printer: I('M6 9V3h12v6M6 18H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-2M6 14h12v7H6z'),
  mehr: I('M4 6h16M4 12h16M4 18h16'),
  gear: I('M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'),
};
type L = { href: string; label: string; icon: React.ReactNode; also?: string[] };
// Handy: fünf Reiter unten. Alles Weitere unter „Mehr“.
const TABS: L[] = [
  { href: '/verwaltung', label: 'Heute', icon: IC.heute, also: ['/verwaltung/plan', '/verwaltung/reservierung'] },
  { href: '/verwaltung/speisekarte', label: 'Speisekarte', icon: IC.karte },
  { href: '/verwaltung/tagesmenue', label: 'Tagesmenü', icon: IC.lunch },
  { href: '/verwaltung/zeiten', label: 'Zeiten', icon: IC.zeiten },
  { href: '/verwaltung/einstellungen', label: 'Mehr', icon: IC.mehr, also: ['/verwaltung/fotos', '/verwaltung/seite', '/verwaltung/tische', '/verwaltung/statistik'] },
];
// Tablet/PC: alles links in Gruppen.
const GROUPS: [string, L[]][] = [
  ['Tagesgeschäft', [
    { href: '/verwaltung', label: 'Heute', icon: IC.heute, also: ['/verwaltung/reservierung'] },
    { href: '/verwaltung/plan', label: 'Tagesplan', icon: IC.plan },
    { href: '/verwaltung/speisekarte', label: 'Speisekarte', icon: IC.karte },
    { href: '/verwaltung/tagesmenue', label: 'Tagesmenü', icon: IC.lunch },
    { href: '/verwaltung/zeiten', label: 'Öffnungszeiten', icon: IC.zeiten },
  ]],
  ['Website', [
    { href: '/verwaltung/fotos', label: 'Fotos', icon: IC.fotos },
    { href: '/verwaltung/seite', label: 'Abschnitte', icon: IC.seite },
    { href: '/verwaltung/einstellungen/aussehen', label: 'Aussehen', icon: I('M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.6-.4-1 0-.8.7-1.5 1.5-1.5H16a5 5 0 0 0 5-5c0-4.4-4-8-9-8zM7.5 12.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM10.5 8.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM15 8.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2z') },
  ]],
  ['Betrieb', [
    { href: '/verwaltung/tische', label: 'Tische', icon: IC.tische },
    { href: '/verwaltung/drucker', label: 'Bondrucker', icon: IC.printer },
    { href: '/verwaltung/statistik', label: 'Statistik', icon: IC.stats },
    { href: '/verwaltung/einstellungen', label: 'Einstellungen', icon: IC.gear },
  ]],
];

export default function AdminNav({ open, restaurant }: { open: number; restaurant: string }) {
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
  const isActive = (l: L, exactGroup?: L[]) => {
    if (l.href === '/verwaltung') return path === l.href || !!l.also?.some((x) => path.startsWith(x));
    // In der Seitenleiste gewinnt der genaueste Treffer (Aussehen vor Einstellungen).
    if (exactGroup && exactGroup.some((o) => o !== l && o.href.startsWith(l.href) && path.startsWith(o.href))) return false;
    return path.startsWith(l.href) || !!l.also?.some((x) => path.startsWith(x));
  };
  const all = GROUPS.flatMap(([, ls]) => ls);
  const badge = (l: L) => l.href === '/verwaltung' && open > 0 && <span className="a-badge" aria-label={`${open} offen`}>{open}</span>;
  return (
    <>
      <nav className="a-nav" aria-label="Bereiche">
        <div className="a-nav__in">
          {TABS.map((t) => (
            <Link key={t.href} href={t.href} aria-current={isActive(t) ? 'page' : undefined}>
              <span className="a-nav__ic">{t.icon}{badge(t)}</span>
              {t.label}
            </Link>
          ))}
        </div>
      </nav>
      <aside className="a-side" aria-label="Verwaltung">
        <div className="a-side__brand">
          <span className="a-side__mark" aria-hidden="true">{restaurant.replace(/^(Pizzeria|Restaurant|Gasthaus|Taverne|Ristorante)\s+/i, '').charAt(0)}</span>
          <span><strong>{restaurant}</strong><a href="/" target="_blank">Website ansehen ↗</a></span>
        </div>
        {GROUPS.map(([title, links]) => (
          <div key={title} className="a-side__group">
            <p className="a-side__h">{title}</p>
            {links.map((l) => (
              <Link key={l.href} href={l.href} aria-current={isActive(l, all) ? 'page' : undefined}>
                <span className="a-nav__ic">{l.icon}{badge(l)}</span>{l.label}
              </Link>
            ))}
          </div>
        ))}
      </aside>
    </>
  );
}
