'use client';

import { useState, useTransition } from 'react';
import { setAvailable, setPrice } from '@/app/verwaltung/speisekarte/actions';

/** Ein Gericht in der Liste: Preis direkt ändern, Schalter für „heute verfügbar“. */
export default function DishRow({ id, name, sub, price, available, img }: { id: string; name: string; sub: string; price: string; available: boolean; img?: string | null }) {
  const [on, setOn] = useState(available);
  const [value, setValue] = useState(price);
  const [saved, setSaved] = useState(price);
  const [msg, setMsg] = useState('');
  const [, start] = useTransition();

  const savePrice = () => {
    if (value === saved) return;
    start(async () => {
      const r = await setPrice(id, value);
      if (r?.error) { setMsg(r.error); setValue(saved); } else { setSaved(value); setMsg('Preis gespeichert'); }
      setTimeout(() => setMsg(''), 2500);
    });
  };

  return (
    <div className={'a-item' + (on ? '' : ' is-off')}>
      <a className="a-item__thumb" href={`/verwaltung/speisekarte/${id}`} {...(img ? { 'aria-hidden': true, tabIndex: -1 } : { 'aria-label': `Foto zu ${name} hinzufügen` })}>
        {img ? <img src={img} alt="" /> : <span aria-hidden="true">+ Foto</span>}
      </a>
      <a className="a-item__t" href={`/verwaltung/speisekarte/${id}`}>
        <span className="a-item__n">{name}</span>
        <small>{msg || (on ? sub : 'Ausverkauft, auf der Website ausgeblendet')}</small>
      </a>
      <label className="a-price">
        <span className="sr-only">Preis für {name} in Euro</span>
        <input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} onBlur={savePrice}
          onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />€
      </label>
      <button type="button" className="a-sw" role="switch" aria-checked={on} aria-label={`${name} verfügbar`}
        onClick={() => { const v = !on; setOn(v); start(() => setAvailable(id, v)); }}>
        <span />
      </button>
    </div>
  );
}
