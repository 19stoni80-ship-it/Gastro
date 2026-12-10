// Hilfsfunktionen, die auch im Browser laufen.
export function formatPrice(cents: number, lang: 'de' | 'en') {
  return new Intl.NumberFormat(lang === 'en' ? 'en-IE' : 'de-AT', { style: 'currency', currency: 'EUR' }).format(cents / 100);
}
