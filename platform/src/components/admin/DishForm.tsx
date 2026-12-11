'use client';

import { useActionState, useState } from 'react';
import { saveDish } from '@/app/verwaltung/speisekarte/actions';
import { ALLERGEN_LIST } from '@/lib/allergens';

export const ALLERGENS: [string, string][] = ALLERGEN_LIST.map(([k, de]) => [k, de]);

type Dish = {
  id?: string; name?: string; name_en?: string | null; description?: string; description_en?: string | null; price?: string;
  allergens?: string; vegetarian?: boolean; vegan?: boolean; spicy?: boolean; available?: boolean; number?: string | null;
  category_id?: string; image_url?: string | null;
};

export default function DishForm({ dish, categories }: { dish: Dish; categories: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(saveDish, {});
  const [preview, setPreview] = useState<string | null>(null);
  const [remove, setRemove] = useState(false);
  const shown = preview ?? (remove ? null : dish.image_url ?? null);
  const has = (a: string) => (dish.allergens || '').split(/\s*,\s*/).includes(a);
  return (
    <form action={action} className="a-form">
      {dish.id && <input type="hidden" name="id" value={dish.id} />}
      <div className="a-split">
        <section className="a-panel">
          <h2 className="a-panel__h">Gericht</h2>
          <div className="field"><label htmlFor="name">Name</label><input id="name" name="name" required defaultValue={dish.name} /></div>
          <div className="grid2">
            <div className="field"><label htmlFor="price">Preis in Euro</label><input id="price" name="price" inputMode="decimal" required placeholder="9,50" defaultValue={dish.price} /></div>
            <div className="field"><label htmlFor="category_id">Kategorie</label>
              <select id="category_id" name="category_id" defaultValue={dish.category_id}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="field"><label htmlFor="description">Beschreibung (optional)</label><textarea id="description" name="description" rows={2} defaultValue={dish.description} /></div>
          <div className="field">
            <span className="a-label">Foto (optional, erscheint klein neben dem Namen)</span>
            <div className="a-dphoto">
              {shown ? <img src={shown} alt="" className="a-dphoto__img" /> : <span className="a-dphoto__img a-dphoto__empty" aria-hidden="true">📷</span>}
              <div className="a-dphoto__ctl">
                <label className="a-small a-dphoto__pick">
                  {shown ? 'Anderes Foto wählen' : 'Foto hinzufügen'}
                  <input type="file" name="image" accept="image/*" className="sr-only"
                    onChange={(e) => { const f = e.target.files?.[0]; setPreview(f ? URL.createObjectURL(f) : null); if (f) setRemove(false); }} />
                </label>
                {dish.image_url && !preview && (
                  <label className="a-check"><input type="checkbox" name="remove_image" checked={remove} onChange={(e) => setRemove(e.target.checked)} /> Foto entfernen</label>
                )}
              </div>
            </div>
          </div>
          <label className="a-toggle"><input type="checkbox" name="available" defaultChecked={dish.available ?? true} /><span>Verfügbar</span><small>auf der Website zu sehen</small></label>
        </section>

        <section className="a-panel">
          <h2 className="a-panel__h">Kennzeichnung</h2>
          <div className="a-pills" role="group" aria-label="Symbole">
            <label className="a-pill"><input type="checkbox" name="vegetarian" defaultChecked={dish.vegetarian} /><span>🌿 Vegetarisch</span></label>
            <label className="a-pill"><input type="checkbox" name="vegan" defaultChecked={dish.vegan} /><span>🌱 Vegan</span></label>
            <label className="a-pill"><input type="checkbox" name="spicy" defaultChecked={dish.spicy} /><span>🌶️ Scharf</span></label>
          </div>
          <p className="a-label" id="allergene-h">Allergene (A–R)</p>
          <div className="a-pills a-pills--grid" role="group" aria-labelledby="allergene-h">
            {ALLERGENS.map(([k, l]) => (
              <label key={k} className="a-pill"><input type="checkbox" name="allergens" value={k} defaultChecked={has(k)} /><span><b>{k}</b> {l}</span></label>
            ))}
          </div>
          <details className="a-more">
            <summary>Englisch und Nummer (optional)</summary>
            <div>
              <div className="field"><label htmlFor="name_en">Name auf Englisch</label><input id="name_en" name="name_en" defaultValue={dish.name_en ?? ''} /></div>
              <div className="field"><label htmlFor="description_en">Beschreibung auf Englisch</label><textarea id="description_en" name="description_en" rows={2} defaultValue={dish.description_en ?? ''} /></div>
              <div className="field"><label htmlFor="number">Nummer auf der Karte</label><input id="number" name="number" defaultValue={dish.number ?? ''} placeholder="z. B. 12" /></div>
            </div>
          </details>
        </section>
      </div>

      {state.error && <p className="notice notice--error" role="alert">{state.error}</p>}
      <div className="a-savebar"><button className="btn" disabled={pending}>{pending ? 'Wird gespeichert …' : 'Speichern'}</button></div>
    </form>
  );
}
