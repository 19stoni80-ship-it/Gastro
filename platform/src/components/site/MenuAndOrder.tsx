'use client';

import { createContext, useActionState, useContext, useEffect, useMemo, useState } from 'react';
import { placeOrder } from '@/app/site-actions';
import { formatPrice } from '@/lib/format';
import { ALLERGEN_LIST } from '@/lib/allergens';
import type { Category, Dish, Texts } from '@/lib/site';

type LunchDay = { id: string; day: string; starter: string; dessert: string; price_cents: number; mains: { id: string; name: string }[] };
export type LunchView = { today: LunchDay; week: LunchDay[]; from: string; to: string; orderableNow: boolean; showWeek: boolean; reserve: boolean };

export type Ordering = { enabled: boolean; openNow: boolean; slots: string[]; delivery: boolean; feeCents: number; minCents: number; card: boolean; area: string } | null;

type Props = { lang: 'de' | 'en'; t: Texts; categories: Category[]; ordering: Ordering; storageKey: string; lunch?: LunchView | null };

function useCartState({ categories, ordering, storageKey, lunch, t }: Props) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [mode, setMode] = useState<'pickup' | 'delivery'>('pickup');
  // Warenkorb im Browser merken, damit nichts verloren geht.
  useEffect(() => {
    try { setCart(JSON.parse(localStorage.getItem(storageKey) || '{}')); } catch { /* leer */ }
  }, [storageKey]);
  const update = (id: string, delta: number) => setCart((c) => {
    const next = { ...c, [id]: Math.max(0, Math.min(50, (c[id] || 0) + delta)) };
    if (!next[id]) delete next[id];
    localStorage.setItem(storageKey, JSON.stringify(next));
    return next;
  });
  const clear = () => { setCart({}); localStorage.removeItem(storageKey); };
  // Das Tagesmenü kommt als eigene Positionen dazu: „Tagesmenü: Hauptspeise“.
  const allDishes = useMemo(() => {
    const extra: Dish[] = lunch?.orderableNow ? lunch.today.mains.map((m) => ({
      id: m.id, name: `${t.lunchMenu}: ${m.name}`, description: '', price_cents: lunch.today.price_cents, allergens: '',
      vegetarian: false, vegan: false, spicy: false, number: null, image_path: null,
    })) : [];
    return [...categories.flatMap((c) => c.dishes), ...extra];
  }, [categories, lunch, t]);
  const lines = allDishes.filter((d) => cart[d.id]).map((d) => ({ ...d, qty: cart[d.id] }));
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = lines.reduce((s, l) => s + l.qty * l.price_cents, 0);
  const fee = mode === 'delivery' ? ordering?.feeCents ?? 0 : 0;
  const belowMin = mode === 'delivery' && subtotal < (ordering?.minCents ?? 0);
  const canOrder = !!ordering?.enabled && (ordering.openNow || ordering.slots.length > 0);
  return { cart, update, clear, mode, setMode, lines, count, subtotal, fee, belowMin, canOrder };
}

const Ctx = createContext<(Props & ReturnType<typeof useCartState>) | null>(null);
const useCart = () => useContext(Ctx)!;

/** Hält den Warenkorb für Speisekarte, Bestellung und Leiste unten, egal in welcher Reihenfolge die Abschnitte stehen. */
export function CartProvider(props: Props & { children: React.ReactNode }) {
  const state = useCartState(props);
  return <Ctx.Provider value={{ ...props, ...state }}>{props.children}</Ctx.Provider>;
}

export function MenuSection() {
  const { t, lang, categories, cart, update, canOrder } = useCart();
  const [active, setActive] = useState(categories[0]?.id);
  const usedAllergens = useMemo(() => new Set(categories.flatMap((c) => c.dishes.flatMap((d) => (d.allergens || '').toUpperCase().split(/[^A-Z]+/).filter(Boolean)))), [categories]);
  const price = (c: number) => formatPrice(c, lang);
  return (
      <section id="speisekarte" className="gv-section">
        <div className="gv-wrap">
          <h2 className="gv-h2">{t.menu}</h2>
          {categories.length > 1 && (
            <div className="gv-tabs" role="tablist" aria-label={t.menu}>
              {categories.map((c) => (
                <button key={c.id} type="button" role="tab" className="gv-tab" id={`tab-${c.id}`} aria-controls={`cat-${c.id}`}
                  aria-selected={active === c.id} onClick={() => setActive(c.id)}>{c.name}</button>
              ))}
            </div>
          )}
          {categories.map((c) => (
            <div key={c.id} id={`cat-${c.id}`} role={categories.length > 1 ? 'tabpanel' : undefined} aria-labelledby={categories.length > 1 ? `tab-${c.id}` : undefined}
              hidden={categories.length > 1 && active !== c.id} className="gv-menu-cat">
              <ul className="gv-dishes">
                {c.dishes.map((d) => (
                  <li key={d.id} className="gv-dish">
                    {d.image_path && <img className="gv-dish__img" src={d.image_path} alt="" loading="lazy" width={88} height={88} />}
                    <div className="gv-dish__body">
                      <p className="gv-dish__name">
                        {d.number && <span className="gv-dish__num">{d.number}</span>}{d.name}
                        {d.vegan ? <span className="gv-badge gv-badge--veg"><span aria-hidden="true">🌱 </span>{t.vegan}</span> : d.vegetarian && <span className="gv-badge gv-badge--veg"><span aria-hidden="true">🌿 </span>{t.vegetarian}</span>}
                        {d.spicy && <span className="gv-badge gv-badge--hot"><span aria-hidden="true">🌶️ </span>{t.spicy}</span>}
                      </p>
                      {d.description && <p className="gv-dish__desc">{d.description}</p>}
                      {d.allergens && <p className="gv-dish__allergens">{t.allergens}: {d.allergens}</p>}
                    </div>
                    <div className="gv-dish__side">
                      <p className="gv-dish__price">{price(d.price_cents)}</p>
                      {canOrder && (
                        cart[d.id] ? (
                          <span className="gv-qty">
                            <button type="button" onClick={() => update(d.id, -1)} aria-label={`${t.less}: ${d.name}`}>−</button>
                            <span aria-live="polite">{cart[d.id]}</span>
                            <button type="button" onClick={() => update(d.id, 1)} aria-label={`${t.more}: ${d.name}`}>+</button>
                          </span>
                        ) : (
                          <button type="button" className="gv-add" onClick={() => update(d.id, 1)} aria-label={`${t.add}: ${d.name}`}>+</button>
                        )
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <details className="gv-legend">
            <summary>{t.allergenLegend}</summary>
            <dl className="gv-legend__list">
              {ALLERGEN_LIST.filter(([k]) => usedAllergens.has(k)).map(([k, de, en]) => (
                <div key={k}><dt>{k}</dt><dd>{lang === 'en' ? en : de}</dd></div>
              ))}
            </dl>
            <p className="gv-legend__sym"><span>🌿 {t.vegetarian}</span><span>🌱 {t.vegan}</span><span>🌶️ {t.spicy}</span></p>
            <p className="gv-allergen-note">{t.allergenNote}</p>
          </details>
        </div>
      </section>
  );
}

export function OrderSection() {
  const { t, lang, ordering, update, clear, mode, setMode, lines, subtotal, fee, belowMin, canOrder } = useCart();
  const [state, action, pending] = useActionState(placeOrder, {});
  useEffect(() => { if (state.ok) clear(); }, [state.ok]); // eslint-disable-line react-hooks/exhaustive-deps
  const price = (c: number) => formatPrice(c, lang);
  const v = state.values ?? {};
  if (!ordering?.enabled) return null;
  return (
        <section id="bestellen" className="gv-section gv-band">
          <div className="gv-wrap gv-split">
            <div className="gv-split__side">
              <h2 className="gv-h2">{t.order}</h2>
              <p className="gv-muted">{canOrder ? t.orderIntro : t.orderClosed}</p>
              {ordering.delivery && ordering.area && <p className="gv-muted">{ordering.area}</p>}
            </div>
            <div className="gv-split__main">
              {state.ok ? (
                <div className="gv-card gv-success" role="status">
                  <h3 className="gv-h3" style={{ marginTop: 0 }}>{state.ok}</h3>
                  <p>{t.orderNumber}: <strong>{(state as { number?: number }).number}</strong></p>
                </div>
              ) : canOrder && (
                <form action={action} className="gv-card gv-form">
                  <input type="hidden" name="lang" value={lang} />
                  <input type="hidden" name="items" value={JSON.stringify(lines.map((l) => ({ id: l.id, qty: l.qty })))} />
                  <div className="gv-hp" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
                  <h3 className="gv-h3" style={{ marginTop: 0 }}>{t.cart}</h3>
                  {lines.length === 0 ? <p className="gv-muted">{t.cartEmpty}</p> : (
                    <ul className="gv-cart">
                      {lines.map((l) => (
                        <li key={l.id}>
                          <span className="gv-qty">
                            <button type="button" onClick={() => update(l.id, -1)} aria-label={`${t.less}: ${l.name}`}>−</button>
                            <span>{l.qty}</span>
                            <button type="button" onClick={() => update(l.id, 1)} aria-label={`${t.more}: ${l.name}`}>+</button>
                          </span>
                          <span className="gv-cart__name">{l.name}</span>
                          <span>{price(l.qty * l.price_cents)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {ordering.delivery && (
                    <fieldset className="gv-choice">
                      <legend className="sr-only">{t.pickup} / {t.delivery}</legend>
                      <label><input type="radio" name="mode" value="pickup" checked={mode === 'pickup'} onChange={() => setMode('pickup')} /> {t.pickup}</label>
                      <label><input type="radio" name="mode" value="delivery" checked={mode === 'delivery'} onChange={() => setMode('delivery')} /> {t.delivery}</label>
                    </fieldset>
                  )}
                  <dl className="gv-sums">
                    <div><dt>{t.subtotal}</dt><dd>{price(subtotal)}</dd></div>
                    {fee > 0 && <div><dt>{t.deliveryFee}</dt><dd>{price(fee)}</dd></div>}
                    <div className="gv-sums__total"><dt>{t.total}</dt><dd>{price(subtotal + fee)}</dd></div>
                  </dl>
                  {belowMin && <p className="gv-muted">{t.minOrder}: {price(ordering.minCents)}</p>}

                  <label className="gv-field">{t.when}
                    <select name="when" defaultValue={v.when || (ordering.openNow ? 'asap' : ordering.slots[0])}>
                      {ordering.openNow && <option value="asap">{t.asap}</option>}
                      {ordering.slots.map((s) => <option key={s} value={s}>{s}{t.clock && ` ${t.clock}`}</option>)}
                    </select>
                  </label>
                  <div className="gv-row">
                    <label className="gv-field">{t.name}<input name="name" required autoComplete="name" defaultValue={v.name} /></label>
                    <label className="gv-field">{t.phone}<input name="phone" type="tel" required autoComplete="tel" defaultValue={v.phone} /></label>
                  </div>
                  <label className="gv-field">{t.email}<input name="email" type="email" required autoComplete="email" defaultValue={v.email} /></label>
                  {mode === 'delivery' && (
                    <div className="gv-row">
                      <label className="gv-field">{t.street}<input name="street" required autoComplete="street-address" defaultValue={v.street} /></label>
                      <label className="gv-field">{t.zipCity}<input name="city" required autoComplete="address-level2" defaultValue={v.city} /></label>
                    </div>
                  )}
                  <label className="gv-field">{t.note}<textarea name="note" rows={2} defaultValue={v.note} /></label>
                  <fieldset className="gv-choice">
                    <legend>{t.payment}</legend>
                    <label><input type="radio" name="payment" value="cash" defaultChecked /> {t.cash}</label>
                    {ordering.card && <label><input type="radio" name="payment" value="card" /> {t.card}</label>}
                  </fieldset>
                  {state.error && <p className="gv-error" role="alert">{state.error}</p>}
                  <button className="gv-btn gv-btn--lg" disabled={pending || lines.length === 0 || belowMin}>
                    {t.placeOrder} · {price(subtotal + fee)}
                  </button>
                  <p className="gv-muted gv-small">{t.privacyHint}</p>
                </form>
              )}
            </div>
          </div>
        </section>
  );
}

export function CartBar() {
  const { t, lang, canOrder, count, subtotal } = useCart();
  const price = (c: number) => formatPrice(c, lang);
  if (!canOrder || count === 0) return null;
  return (
        <a className="gv-cartbar" href="#bestellen">
          <span>{count} {t.items} · {price(subtotal)}</span><strong>{t.toCart}</strong>
        </a>
  );
}

/** „Heute Mittag“: Tagesmenü mit Wahl der Hauptspeise, direkt bestellbar; darunter auf Wunsch die Woche. */
export function LunchSection() {
  const { t, lang, lunch, cart, update, canOrder } = useCart();
  if (!lunch) return null;
  const m = lunch.today;
  const price = formatPrice(m.price_cents, lang);
  const order = canOrder && lunch.orderableNow;
  const dayName = (d: string) => new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'de-AT', { weekday: 'long', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));
  const week = lunch.showWeek ? lunch.week : [];
  return (
    <section id="mittag" className="gv-section gv-lunch" aria-labelledby="mittag-h">
      <div className="gv-wrap">
        <div className="gv-lunch__card">
          <div className="gv-lunch__head">
            <div>
              <p className="gv-eyebrow">{t.lunchHours.replace('{from}', lunch.from).replace('{to}', lunch.to)}</p>
              <h2 id="mittag-h" className="gv-h2">{t.lunchTitle}</h2>
            </div>
            <p className="gv-lunch__price">{price}</p>
          </div>
          {m.starter && <p className="gv-lunch__course">{m.starter}</p>}
          {m.mains.length > 1 && <p className="gv-muted gv-small" style={{ margin: '4px 0 0' }}>{t.lunchChoose}</p>}
          <ul className="gv-lunch__mains">
            {m.mains.map((x) => (
              <li key={x.id}>
                <span className="gv-lunch__main">{x.name}</span>
                {order && (cart[x.id] ? (
                  <span className="gv-qty">
                    <button type="button" onClick={() => update(x.id, -1)} aria-label={`${t.less}: ${x.name}`}>−</button>
                    <span aria-live="polite">{cart[x.id]}</span>
                    <button type="button" onClick={() => update(x.id, 1)} aria-label={`${t.more}: ${x.name}`}>+</button>
                  </span>
                ) : (
                  <button type="button" className="gv-add" onClick={() => update(x.id, 1)} aria-label={`${t.add}: ${t.lunchMenu} ${x.name}`}>+</button>
                ))}
              </li>
            ))}
          </ul>
          {m.dessert && <p className="gv-lunch__course">{m.dessert}</p>}
          {order && <p className="gv-muted gv-small" style={{ margin: 0 }}>{t.lunchOrderHint.replace('{from}', lunch.from).replace('{to}', lunch.to)}</p>}
          {lunch.reserve && <a className="gv-btn gv-btn--ghost" href="#reservieren">{t.lunchReserve}</a>}
        </div>
        {week.length > 1 && (
          <div className="gv-lunch__week">
            <h3 className="gv-h3">{t.lunchWeek}</h3>
            <dl>
              {week.map((d) => (
                <div key={d.day} className={d.day === m.day ? 'is-today' : undefined}>
                  <dt>{dayName(d.day)}{d.day === m.day ? ` · ${t.lunchToday}` : ''}</dt>
                  <dd>{[d.starter, d.mains.map((x) => x.name).join(' / '), d.dessert].filter(Boolean).join(' · ')} <span className="gv-muted">{formatPrice(d.price_cents, lang)}</span></dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </section>
  );
}
