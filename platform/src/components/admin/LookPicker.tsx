'use client';

import { useState } from 'react';
import { contrast, inkOn, paletteFromBg, readableAccent } from '@/lib/color';

type Preset = { key: string; label: string; bg: string; surface: string; ink: string; muted: string; accent: string; accentInk: string; font: string };

/** Stil, Hintergrund und Akzentfarbe wählen, mit Vorschau, wie die Website aussieht. */
const LAYOUT_INFO = [
  { key: 'bild', label: 'A · Bildstark', hint: 'Großes Titelfoto, runde Knöpfe' },
  { key: 'klar', label: 'B · Hell und klar', hint: 'Schlicht, große Kärtchen' },
  { key: 'elegant', label: 'C · Elegant', hint: 'Wie eine gedruckte Karte' },
];

export default function LookPicker({ presets, style, accent, bg, name, layout }: { presets: Preset[]; style: string; accent: string; bg: string; name: string; layout: string }) {
  const [sel, setSel] = useState(style);
  const [lay, setLay] = useState(layout || 'bild');
  const [own, setOwn] = useState(!!accent);
  const [ownBg, setOwnBg] = useState(!!bg);
  const base = presets.find((x) => x.key === sel) ?? presets[0];
  const [color, setColor] = useState(accent || base.accent);
  const [bgColor, setBgColor] = useState(bg || base.bg);
  const p = { ...base, ...(ownBg ? paletteFromBg(bgColor) : {}) };
  const ok = !own || contrast(color, p.bg) >= 3;
  let a = own && ok ? color : base.accent;
  if (contrast(a, p.bg) < 3) a = readableAccent(a, p.bg);
  const aInk = inkOn(a);
  const dark = contrast(p.bg, '#FFFFFF') > contrast(p.bg, '#000000');

  return (
    <>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend style={{ fontWeight: 600, fontSize: 15, marginBottom: 8 }}>Gestaltung</legend>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
          {LAYOUT_INFO.map((l) => (
            <label key={l.key} style={{ display: 'flex', flexDirection: 'column', gap: 6, cursor: 'pointer', padding: 6, borderRadius: 12, border: lay === l.key ? '2px solid var(--ink)' : '1px solid var(--line)', background: '#fff' }}>
              <img src={`/gestaltung/${l.key}.webp`} alt="" width={240} height={431} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
              <span style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 600, fontSize: 14 }}>
                <input type="radio" name="layout" value={l.key} checked={lay === l.key} onChange={() => setLay(l.key)} style={{ width: 18, height: 18 }} />{l.label}
              </span>
              <span className="muted" style={{ fontSize: 12 }}>{l.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <legend style={{ fontWeight: 600, fontSize: 15, marginBottom: 8 }}>Stil (Schrift und Grundfarben)</legend>
        {presets.map((x) => (
          <label key={x.key} className="a-item" style={{ cursor: 'pointer', background: x.bg, color: x.ink, borderColor: sel === x.key ? 'var(--ink)' : undefined, borderWidth: sel === x.key ? 2 : 1 }}>
            <input type="radio" name="style" value={x.key} checked={sel === x.key} onChange={() => setSel(x.key)} style={{ width: 22, height: 22 }} />
            <span style={{ flex: 1, fontWeight: 600, fontFamily: x.font }}>{x.label}</span>
            <span aria-hidden="true" style={{ width: 26, height: 26, borderRadius: '50%', background: x.accent, border: '2px solid #fff' }} />
          </label>
        ))}
      </fieldset>

      <label className="a-check"><input type="checkbox" name="own_bg" checked={ownBg} onChange={(e) => setOwnBg(e.target.checked)} /> Eigene Hintergrundfarbe</label>
      {ownBg && (
        <div className="a-row" style={{ justifyContent: 'flex-start' }}>
          <input type="color" name="bg" value={bgColor} onChange={(e) => setBgColor(e.target.value)} aria-label="Hintergrundfarbe wählen"
            style={{ width: 64, height: 48, border: '1px solid var(--field)', borderRadius: 10, padding: 2, background: '#fff' }} />
          <span className="muted small">Schrift, Kästen und Linien passen sich automatisch an.</span>
        </div>
      )}

      <label className="a-check"><input type="checkbox" name="own_color" checked={own} onChange={(e) => setOwn(e.target.checked)} /> Eigene Farbe für Knöpfe und Akzente</label>
      {own && (
        <div className="a-row" style={{ justifyContent: 'flex-start' }}>
          <input type="color" name="accent" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Eigene Farbe wählen"
            style={{ width: 64, height: 48, border: '1px solid var(--field)', borderRadius: 10, padding: 2, background: '#fff' }} />
          <span className="muted small">{color.toUpperCase()}</span>
        </div>
      )}
      {own && !ok && <p className="notice notice--error" role="alert">Diese Farbe ist auf dem Hintergrund schlecht zu sehen. Bitte eine {dark ? 'hellere' : 'dunklere'} Farbe wählen.</p>}

      <div aria-label="Vorschau" style={{ background: p.bg, color: p.ink, border: '1px solid var(--line)', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: p.muted }}>Vorschau</span>
        <strong style={{ fontFamily: base.font, fontSize: 24 }}>{name}</strong>
        <span style={{ color: p.muted, fontSize: 15 }}>Kurzer Text in der zweiten Schriftfarbe.</span>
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
