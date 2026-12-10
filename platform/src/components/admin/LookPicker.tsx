'use client';

import { useState } from 'react';
import { contrast, inkOn } from '@/lib/color';

type Preset = { key: string; label: string; bg: string; surface: string; ink: string; muted: string; accent: string; accentInk: string; font: string };

/** Stil und Akzentfarbe wählen, mit Vorschau, wie die Website aussieht. */
export default function LookPicker({ presets, style, accent, name }: { presets: Preset[]; style: string; accent: string; name: string }) {
  const [sel, setSel] = useState(style);
  const [own, setOwn] = useState(!!accent);
  const [color, setColor] = useState(accent || presets.find((p) => p.key === style)?.accent || '#B3261E');
  const p = presets.find((x) => x.key === sel) ?? presets[0];
  const ok = !own || contrast(color, p.bg) >= 3;
  const a = own && ok ? color : p.accent;
  const aInk = own && ok ? inkOn(color) : p.accentInk;

  return (
    <>
      <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <legend style={{ fontWeight: 600, fontSize: 15, marginBottom: 8 }}>Stil</legend>
        {presets.map((x) => (
          <label key={x.key} className="a-item" style={{ cursor: 'pointer', background: x.bg, color: x.ink, borderColor: sel === x.key ? 'var(--ink)' : undefined, borderWidth: sel === x.key ? 2 : 1 }}>
            <input type="radio" name="style" value={x.key} checked={sel === x.key} onChange={() => setSel(x.key)} style={{ width: 22, height: 22 }} />
            <span style={{ flex: 1, fontWeight: 600, fontFamily: x.font }}>{x.label}</span>
            <span aria-hidden="true" style={{ width: 26, height: 26, borderRadius: '50%', background: x.accent, border: '2px solid #fff' }} />
          </label>
        ))}
      </fieldset>

      <label className="a-check"><input type="checkbox" name="own_color" checked={own} onChange={(e) => setOwn(e.target.checked)} /> Eigene Farbe für Knöpfe und Akzente</label>
      {own && (
        <div className="a-row" style={{ justifyContent: 'flex-start' }}>
          <input type="color" name="accent" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Eigene Farbe wählen"
            style={{ width: 64, height: 48, border: '1px solid var(--field)', borderRadius: 10, padding: 2, background: '#fff' }} />
          <span className="muted small">{color.toUpperCase()}</span>
        </div>
      )}
      {own && !ok && <p className="notice notice--error" role="alert">Diese Farbe ist auf dem Hintergrund schlecht zu sehen. Bitte eine {p.key === 'asia' ? 'hellere' : 'dunklere'} Farbe wählen.</p>}

      <div aria-label="Vorschau" style={{ background: p.bg, color: p.ink, border: '1px solid var(--line)', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: p.muted }}>Vorschau</span>
        <strong style={{ fontFamily: p.font, fontSize: 24 }}>{name}</strong>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ background: a, color: aInk, borderRadius: 8, padding: '10px 16px', fontWeight: 700 }}>Tisch reservieren</span>
          <span style={{ border: `2px solid ${p.ink}`, borderRadius: 8, padding: '8px 14px', fontWeight: 600 }}>Speisekarte</span>
        </div>
        <span style={{ background: p.surface, borderRadius: 10, padding: '10px 12px', display: 'flex', justifyContent: 'space-between' }}>
          <span>Margherita</span><span style={{ color: a, fontWeight: 700 }}>+</span>
        </span>
      </div>
      <button className="btn btn--block" disabled={!ok}>Aussehen speichern</button>
    </>
  );
}
