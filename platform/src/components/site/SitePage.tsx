import { Fragment } from 'react';
import { maxOnlineSeats, tablesOf } from '@/lib/tables';
import { notFound } from 'next/navigation';
import { restaurantForRequest } from '@/lib/tenant';
import { TEXT, styleVars, groupedHours, isOpenAt, loadSite, mediaUrl, pick, viennaNow, windowsFor, type Lang } from '@/lib/site';
import { CartBar, CartProvider, LunchSection, MenuSection, OrderSection } from './MenuAndOrder';
import { lunchForSite } from '@/lib/lunch';
import { LAYOUTS, sectionOrder, type CustomSection, type SectionKey } from '@/lib/sections';
import ReservationForm from './ReservationForm';
import MapConsent from './MapConsent';
import NavToggle from './NavToggle';
import '@/app/site.css';

const Icon = ({ d }: { d: string }) => (
  <svg className="gv-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const CLOCK = 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z';
const PIN = 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z';
const PHONE = 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z';

/** Abholzeiten für die Bestellung: heute alle 15 Minuten, frühestens 30 Minuten ab jetzt. */
function orderSlots(windows: [number, number][], nowMin: number) {
  const slots: string[] = [];
  const start = Math.ceil((nowMin + 30) / 15) * 15;
  for (const [o, c] of windows) {
    for (let m = Math.max(o + 15, start); m <= c - 15; m += 15) {
      slots.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
    }
  }
  return slots;
}

export default async function SitePage({ lang }: { lang: Lang }) {
  const r = await restaurantForRequest();
  if (!r) notFound();
  const s = r.settings;
  if (lang === 'en' && s.english === false) notFound();
  const t = TEXT[lang];
  const [{ categories, hours, photos }, tables, lunchData] = await Promise.all([loadSite(r, lang), tablesOf(r.id), lunchForSite(r)]);
  const autoTables = tables.length > 0;
  const now = viennaNow();
  const closedToday = r.closed_on === now.date;
  const { rows: hourRows, todayText } = groupedHours(hours, lang, now.weekday);
  const openNow = !closedToday && isOpenAt(hours, now.weekday, now.minutes);
  const address = [s.street, s.city].filter(Boolean).join(', ');
  const base = lang === 'en' ? '/en' : '/';
  const hidden = new Set(s.hidden_sections ?? []);
  const reserve = s.reservations !== false && !hidden.has('reserve') && (!autoTables || maxOnlineSeats(tables) > 0);
  const ordering = s.ordering !== false && categories.length > 0 && !hidden.has('order');
  const max = new Date(); max.setDate(max.getDate() + 90);
  const about = pick(lang, s.about, s.about_en);
  const english = s.english !== false;
  const custom = (c?: CustomSection) => c && (c.title || c.text) && (!c.until || c.until >= now.date) ? c : null;

  // Welche Abschnitte gibt es überhaupt (Inhalt vorhanden, nicht ausgeblendet)?
  const has: Record<SectionKey, boolean> = {
    lunch: !!lunchData.today, info: true, menu: categories.length > 0, order: ordering, about: !!about,
    custom1: !!custom(s.custom1), custom2: !!custom(s.custom2), gallery: photos.length > 0, reserve, map: true,
  };
  const order = sectionOrder(s.section_order).filter((k) => has[k] && !hidden.has(k));
  const navFor: Partial<Record<SectionKey, [string, string]>> = {
    lunch: ['#mittag', t.lunchMenu], menu: ['#speisekarte', t.menu], order: ['#bestellen', t.order], reserve: ['#reservieren', t.reserve],
    gallery: ['#fotos', t.gallery], map: ['#anfahrt', t.directions],
  };
  const nav = order.map((k) => navFor[k]).filter(Boolean) as [string, string][];

  const blocks: Record<SectionKey, React.ReactNode> = {
    info: (
        <section className="gv-info gv-band" aria-label={t.hours}>
          <div className="gv-wrap gv-info__grid">
            <div className="gv-info__item">
              <Icon d={CLOCK} />
              <p style={{ margin: 0 }}>
                <span className="gv-info__label">{openNow ? t.openNow : closedToday || todayText === t.closed ? t.closedToday : t.closedNow}</span>
                {closedToday ? t.closed : todayText}
              </p>
            </div>
            {address && (
              <div className="gv-info__item">
                <Icon d={PIN} />
                <p style={{ margin: 0 }}><span className="gv-info__label">{t.address}</span>{order.includes('map') ? <a href="#anfahrt">{address}</a> : address}</p>
              </div>
            )}
            {s.phone && (
              <div className="gv-info__item">
                <Icon d={PHONE} />
                <p style={{ margin: 0 }}><span className="gv-info__label">{t.phone}</span><a href={`tel:${s.phone.replace(/[^\d+]/g, '')}`}>{s.phone}</a></p>
              </div>
            )}
          </div>
        </section>
    ),
    about: (
          <section id="ueber-uns" className="gv-section">
            <div className="gv-wrap gv-content">
              <h2 className="gv-h2">{t.about}</h2>
              {about.split(/\r?\n\s*\r?\n/).map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </section>
    ),
    gallery: (
          <section id="fotos" className="gv-section">
            <div className="gv-wrap">
              <h2 className="gv-h2">{t.gallery}</h2>
              <ul className="gv-gallery">
                {photos.map((p) => (
                  <li key={p.path}><img src={mediaUrl(p.path)} alt={p.caption} loading="lazy" /></li>
                ))}
              </ul>
            </div>
          </section>
    ),
    reserve: (
          <section id="reservieren" className="gv-section gv-band">
            <div className="gv-wrap gv-split">
              <div className="gv-split__side">
                <h2 className="gv-h2">{t.bookTable}</h2>
                <p className="gv-muted">{autoTables ? t.resIntroAuto : t.resIntro}</p>
                {s.phone && <p><a className="gv-btn gv-btn--ghost" href={`tel:${s.phone.replace(/[^\d+]/g, '')}`}>{t.call}: {s.phone}</a></p>}
              </div>
              <div className="gv-split__main">
                <ReservationForm lang={lang} t={t} minDate={now.date} maxDate={max.toISOString().slice(0, 10)} maxGuests={autoTables ? maxOnlineSeats(tables) : s.max_guests ?? 10} auto={autoTables} />
              </div>
            </div>
          </section>
    ),
    map: (
        <section id="anfahrt" className="gv-section">
          <div className="gv-wrap gv-split">
            <div className="gv-split__side">
              <h2 className="gv-h2">{t.directions}</h2>
              <address className="gv-address">
                {s.street && <>{s.street}<br /></>}
                {s.city && <>{s.city}<br /></>}
                {s.phone && <><a href={`tel:${s.phone.replace(/[^\d+]/g, '')}`}>{s.phone}</a><br /></>}
                {s.email && <a href={`mailto:${s.email}`}>{s.email}</a>}
              </address>
              <h3 className="gv-h3">{t.hours}</h3>
              <dl className="gv-hours">
                {hourRows.map((h) => (
                  <div key={h.label} className={'gv-hours__row' + (h.today ? ' is-today' : '')}>
                    <dt>{h.label}</dt><dd>{h.hours}</dd>
                  </div>
                ))}
              </dl>
              {pick(lang, s.hours_note, s.hours_note_en) && <p className="gv-muted">{pick(lang, s.hours_note, s.hours_note_en)}</p>}
            </div>
            <div className="gv-split__main">
              <div className={'gv-map' + (address ? '' : ' gv-map--empty')}>
                {address ? <MapConsent address={`${r.name}, ${address}`} t={t} lang={lang} /> : <p>{t.directions}</p>}
              </div>
            </div>
          </div>
        </section>
    ),
    lunch: <LunchSection />,
    menu: <MenuSection />,
    order: <OrderSection />,
    custom1: <CustomBlock id="abschnitt-1" c={custom(s.custom1)} lang={lang} band={false} />,
    custom2: <CustomBlock id="abschnitt-2" c={custom(s.custom2)} lang={lang} band />,
  };

  return (
    <div className={`gv-site gv-layout-${LAYOUTS.includes(s.layout as never) ? s.layout : 'bild'}`} lang={lang} style={styleVars(r.style, s.bg, s.accent)}>
      <a className="gv-skip" href="#inhalt">{lang === 'en' ? 'Skip to content' : 'Zum Inhalt springen'}</a>
      <header className="gv-header">
        <div className="gv-wrap gv-header__inner">
          <a className="gv-brand" href={base}>
            <span className="gv-brand__mark" aria-hidden="true">{r.name.replace(/^(Pizzeria|Restaurant|Gasthaus|Taverne|Ristorante)\s+/i, '').charAt(0)}</span>
            {r.name}
          </a>
          <NavToggle label={t.menuButton}>
            <ul className="gv-nav__list">
              {nav.map(([href, label]) => <li key={href}><a href={href}>{label}</a></li>)}
            </ul>
            {english && (
              <ul className="gv-lang" aria-label="Sprache / Language">
                <li><a href="/" hrefLang="de" lang="de" aria-current={lang === 'de' ? 'true' : undefined}>DE</a></li>
                <li><a href="/en" hrefLang="en" lang="en" aria-current={lang === 'en' ? 'true' : undefined}>EN</a></li>
              </ul>
            )}
          </NavToggle>
          {reserve && <a className="gv-btn gv-header__cta" href="#reservieren">{t.bookTable}</a>}
        </div>
      </header>

      <main id="inhalt">
        <section className={'gv-hero' + (s.hero_photo || photos[0] ? ' gv-hero--img' : '')}>
          <div className="gv-wrap gv-hero__inner">
            <div className="gv-hero__text">
              {pick(lang, s.kind, s.kind_en) && <p className="gv-eyebrow">{pick(lang, s.kind, s.kind_en)}</p>}
              <h1 className="gv-hero__title">{r.name}</h1>
              {pick(lang, s.tagline, s.tagline_en) && <p className="gv-hero__lead">{pick(lang, s.tagline, s.tagline_en)}</p>}
              <div className="gv-actions">
                {reserve && <a className="gv-btn gv-btn--lg" href="#reservieren">{t.bookTable}</a>}
                {order.includes('menu') && <a className="gv-btn gv-btn--lg gv-btn--ghost" href="#speisekarte">{t.viewMenu}</a>}
              </div>
            </div>
            <div className="gv-hero__media">
              {s.hero_photo
                ? <img className="gv-hero__img" src={mediaUrl(s.hero_photo)} alt="" fetchPriority="high" />
                : photos[0]
                  ? <img className="gv-hero__img" src={mediaUrl(photos[0].path)} alt={photos[0].caption} fetchPriority="high" />
                  : <div className="gv-placeholder" aria-hidden="true" />}
            </div>
          </div>
        </section>
        <CartProvider
            lang={lang} t={t} storageKey={`gv-cart-${r.slug}`}
            lunch={lunchData.today && !hidden.has('lunch') ? { ...lunchData, today: lunchData.today, showWeek: s.lunch_week !== false, reserve } : null}
            categories={categories.map((c) => ({ ...c, dishes: c.dishes.map((d) => ({ ...d, image_path: d.image_path ? mediaUrl(d.image_path) : null })) }))}
            ordering={ordering ? {
              enabled: true,
              openNow,
              slots: closedToday ? [] : orderSlots(windowsFor(hours, now.weekday), now.minutes),
              delivery: !!s.delivery, feeCents: s.delivery_fee_cents ?? 0, minCents: s.min_order_cents ?? 0,
              card: s.card_payment !== false, area: pick(lang, s.delivery_area, s.delivery_area_en),
            } : null}
          >
          {order.map((k) => <Fragment key={k}>{blocks[k]}</Fragment>)}
          <CartBar />
        </CartProvider>
      </main>

      <footer className="gv-footer">
        <div className="gv-wrap gv-footer__inner">
          <div>
            <p className="gv-footer__name">{r.name}</p>
            <p style={{ margin: 0 }}>{address}</p>
          </div>
          <ul>
            {s.phone && <li><a href={`tel:${s.phone.replace(/[^\d+]/g, '')}`}>{s.phone}</a></li>}
            {s.email && <li><a href={`mailto:${s.email}`}>{s.email}</a></li>}
          </ul>
          <ul>
            <li><a href={lang === 'en' ? '/en/impressum' : '/impressum'}>{t.imprint}</a></li>
            <li><a href={lang === 'en' ? '/en/datenschutz' : '/datenschutz'}>{t.privacy}</a></li>
          </ul>
        </div>
      </footer>
    </div>
  );
}

/** Eigener Abschnitt des Wirts: Überschrift, Text, Foto und Knopf. */
function CustomBlock({ id, c, lang, band }: { id: string; c: CustomSection | null; lang: Lang; band: boolean }) {
  if (!c) return null;
  const title = pick(lang, c.title, c.title_en);
  const text = pick(lang, c.text, c.text_en);
  const label = pick(lang, c.button_label, c.button_label_en);
  const url = c.button_url?.trim();
  const href = url && (/^(https?:|mailto:)/.test(url) ? url : /^[+\d][\d\s/()-]{5,}$/.test(url) ? `tel:${url.replace(/[^\d+]/g, '')}` : url.startsWith('#') ? url : `https://${url}`);
  return (
    <section id={id} className={'gv-section' + (band ? ' gv-band' : '')}>
      <div className={'gv-wrap' + (c.image ? ' gv-split' : '')}>
        <div className={c.image ? 'gv-split__main gv-content' : 'gv-content'}>
          {title && <h2 className="gv-h2">{title}</h2>}
          {text && text.split(/\r?\n\s*\r?\n/).map((p, i) => <p key={i} style={{ whiteSpace: 'pre-line' }}>{p}</p>)}
          {label && href && <div className="gv-actions"><a className="gv-btn gv-btn--lg" href={href} {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{label}</a></div>}
        </div>
        {c.image && <div className="gv-split__side"><img className="gv-hero__img" src={mediaUrl(c.image)} alt="" loading="lazy" /></div>}
      </div>
    </section>
  );
}
