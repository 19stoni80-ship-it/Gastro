'use client';

// Ton und Hinweis bei neuen Bestellungen/Reservierungen. Die Einstellung gilt pro Gerät.
const KEY = 'gv-alerts';
let ctx: AudioContext | null = null;
let wake: { release: () => Promise<void> } | null = null;

export const alertsOn = () => typeof window !== 'undefined' && localStorage.getItem(KEY) === '1';
export const setAlerts = (on: boolean) => (on ? localStorage.setItem(KEY, '1') : localStorage.removeItem(KEY));

/** Browser erlauben Ton erst nach einer Berührung: das hier bei jedem Tippen aufrufen. */
export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
}

export const audioReady = () => !!ctx && ctx.state === 'running';

/** Gut hörbarer Dreiklang, zweimal. */
export function chime() {
  if (!ctx || ctx.state !== 'running') return false;
  const t0 = ctx.currentTime;
  [0, 0.9].forEach((rep) => [880, 1109, 1319].forEach((f, i) => {
    const o = ctx!.createOscillator(); const g = ctx!.createGain();
    o.type = 'sine'; o.frequency.value = f;
    const s = t0 + rep + i * 0.16;
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.35, s + 0.02); g.gain.exponentialRampToValueAtTime(0.001, s + 0.6);
    o.connect(g).connect(ctx!.destination); o.start(s); o.stop(s + 0.65);
  }));
  return true;
}

export function notify(title: string, body: string) {
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      const n = new Notification(title, { body, tag: 'gv-neu', requireInteraction: true });
      n.onclick = () => { window.focus(); location.href = '/verwaltung'; };
    }
  } catch { /* manche Handys erlauben Hinweise nur aus einer installierten App */ }
}

/** Bildschirm anlassen, solange die Verwaltung offen ist (Tablet an der Theke). */
export async function keepAwake() {
  try {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    if (nav.wakeLock && !wake && document.visibilityState === 'visible') {
      wake = await nav.wakeLock.request('screen');
      (wake as unknown as EventTarget).addEventListener?.('release', () => { wake = null; });
    }
  } catch { /* nicht unterstützt */ }
}
export async function letSleep() { await wake?.release(); wake = null; }
