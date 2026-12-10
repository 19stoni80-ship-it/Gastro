// Farbhelfer für die Akzentfarbe, die der Wirt selbst wählen kann.
const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
export const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
export function contrast(a: string, b: string) {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
/** Schrift auf der Akzentfarbe: Weiß oder Fast-Schwarz, was besser lesbar ist. */
export const inkOn = (accent: string) => (contrast(accent, '#FFFFFF') >= contrast(accent, '#16130F') ? '#FFFFFF' : '#16130F');

const hex2 = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0');
/** Mischt zwei Farben: t = 0 ergibt a, t = 1 ergibt b. */
export function mix(a: string, b: string, t: number) {
  return '#' + [1, 3, 5].map((i) => hex2(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)).join('').toUpperCase();
}

/** Aus einer frei gewählten Hintergrundfarbe passende, gut lesbare Farben für Schrift, Flächen und Linien ableiten. */
export function paletteFromBg(bg: string) {
  const dark = contrast(bg, '#000000') < contrast(bg, '#FFFFFF');
  const to = dark ? '#FFFFFF' : '#000000';
  const ink = mix(bg, to, dark ? 0.92 : 0.88);
  let muted = mix(bg, to, dark ? 0.68 : 0.62);
  if (contrast(muted, bg) < 4.5) muted = mix(bg, to, 0.78);
  return {
    bg, ink, muted,
    surface: dark ? mix(bg, '#FFFFFF', 0.06) : mix(bg, '#FFFFFF', 0.65),
    line: mix(bg, to, dark ? 0.18 : 0.12),
  };
}

/** Akzentfarbe so weit aufhellen bzw. abdunkeln, bis sie auf dem Hintergrund gut sichtbar ist. */
export function readableAccent(accent: string, bg: string) {
  const to = contrast(bg, '#000000') < contrast(bg, '#FFFFFF') ? '#FFFFFF' : '#000000';
  for (let t = 0; t <= 1; t += 0.05) {
    const c = mix(accent, to, t);
    if (contrast(c, bg) >= 3) return c;
  }
  return to;
}
