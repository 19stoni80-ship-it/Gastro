'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';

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
  // Neue Bestellungen und Reservierungen erscheinen von selbst: alle 30 Sekunden neu laden.
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === 'visible') router.refresh(); }, 30000);
    return () => clearInterval(t);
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
