// Abschnitte der Restaurant-Website: Reihenfolge und Sichtbarkeit stellt der Wirt unter „Seite“ ein.
export const SECTIONS = [
  { key: 'lunch', label: 'Tagesmenü „Heute Mittag“', hint: 'Einträge unter Heute → Tagesmenü' },
  { key: 'info', label: 'Infoleiste', hint: 'Öffnungszeit heute, Adresse, Telefon' },
  { key: 'menu', label: 'Speisekarte', hint: '' },
  { key: 'order', label: 'Online-Bestellung', hint: 'Aus = keine Bestellungen über die Website' },
  { key: 'about', label: 'Über uns', hint: 'Text unter „Mehr“' },
  { key: 'custom1', label: 'Eigener Abschnitt 1', hint: '' },
  { key: 'custom2', label: 'Eigener Abschnitt 2', hint: '' },
  { key: 'gallery', label: 'Fotos', hint: '' },
  { key: 'reserve', label: 'Tischreservierung', hint: 'Aus = keine Reservierungen über die Website' },
  { key: 'map', label: 'Anfahrt und Öffnungszeiten', hint: '' },
] as const;

export type SectionKey = (typeof SECTIONS)[number]['key'];
export const isSectionKey = (k: string): k is SectionKey => SECTIONS.some((s) => s.key === k);

export type CustomSection = {
  title?: string; title_en?: string; text?: string; text_en?: string; image?: string;
  button_label?: string; button_label_en?: string; button_url?: string; until?: string;
};

/** Gespeicherte Reihenfolge, neue Abschnitte hinten angehängt. */
export function sectionOrder(saved?: string[]): SectionKey[] {
  const keep = (saved ?? []).filter(isSectionKey);
  // Das Tagesmenü kam später dazu: ohne eigene Einstellung steht es ganz oben.
  const front: SectionKey[] = keep.includes('lunch') ? [] : ['lunch'];
  return [...new Set([...front, ...keep, ...SECTIONS.map((s) => s.key)])] as SectionKey[];
}

/** Gestaltung der Website: A Bildstark, B Hell und klar, C Elegant. */
export const LAYOUTS = ['bild', 'klar', 'elegant'] as const;
export type Layout = (typeof LAYOUTS)[number];
