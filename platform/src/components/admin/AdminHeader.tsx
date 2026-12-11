/** Kopfzeile jeder Verwaltungsseite: Restaurant, Titel, Link zur eigenen Website. */
export default function AdminHeader({ restaurant, title, back, sub }: { restaurant: string; title: string; back?: string; sub?: string }) {
  return (
    <header className="a-head">
      <div>
        {back ? <a className="a-back" href={back}>‹ Zurück</a> : <div className="a-rest">{restaurant}</div>}
        <h1>{title}</h1>
        {sub && <p className="a-sub">{sub}</p>}
      </div>
      <a className="a-round" href="/" target="_blank" aria-label="Eigene Website ansehen (neues Fenster)">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg>
      </a>
    </header>
  );
}
