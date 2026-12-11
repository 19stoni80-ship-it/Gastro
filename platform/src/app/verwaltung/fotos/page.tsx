import { adminContext } from '@/lib/admin';
import { query } from '@/lib/db';
import { mediaUrl } from '@/lib/site';
import AdminHeader from '@/components/admin/AdminHeader';
import UploadButton from '@/components/admin/UploadButton';
import { updatePhoto, uploadPhotos } from './actions';

export const metadata = { title: 'Fotos · Verwaltung' };

export default async function Photos({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { restaurant: r, rid } = await adminContext();
  const { rows } = await query<{ id: string; path: string; caption: string }>('SELECT id, path, caption FROM photos WHERE restaurant_id = $1 ORDER BY position, created_at', [rid]);
  return (
    <>
      <AdminHeader restaurant={r.name} title="Fotos" sub={`${rows.length} von 40 Fotos · erscheinen in der Galerie der Website`} />
      <main className="a-main a-main--wide">
        {sp.hochgeladen && Number(sp.hochgeladen) > 0 && <p className="notice notice--ok" role="status">{sp.hochgeladen === '1' ? 'Foto ist' : `${sp.hochgeladen} Fotos sind`} jetzt auf der Website.</p>}
        {sp.fehlgeschlagen && <p className="notice notice--error" role="alert">{sp.fehlgeschlagen} Datei(en) konnten nicht gelesen werden. Bitte als JPG oder PNG versuchen.</p>}
        {sp.fehler === 'viele' && <p className="notice notice--error" role="alert">Höchstens 40 Fotos. Bitte zuerst alte Fotos löschen.</p>}
        <form action={uploadPhotos} className="a-upload">
          <UploadButton />
          <p className="muted small">Mehrere auf einmal möglich. Fotos werden automatisch verkleinert. Das ★ Titelbild erscheint groß oben auf der Startseite.</p>
        </form>
        {rows.length === 0 ? <p className="a-empty">Noch keine Fotos.</p> : (
          <div className="a-gallery">
            {rows.map((p, i) => {
              const hero = r.settings.hero_photo === p.path;
              return (
                <figure key={p.id} className={'a-pic' + (hero ? ' is-hero' : '')}>
                  <div className="a-pic__img">
                    <img src={mediaUrl(p.path)} alt={p.caption} loading="lazy" />
                    {hero && <span className="a-pic__badge">★ Titelbild</span>}
                  </div>
                  <form action={updatePhoto} className="a-pic__cap">
                    <input type="hidden" name="id" value={p.id} />
                    <input name="caption" defaultValue={p.caption} placeholder="Beschreibung (optional)" aria-label="Beschreibung des Fotos" />
                    <button className="a-icon" name="act" value="caption" aria-label="Beschreibung speichern" title="Beschreibung speichern">✓</button>
                  </form>
                  <div className="a-pic__acts">
                    <form action={updatePhoto}>
                      <input type="hidden" name="id" value={p.id} />
                      <button className="a-icon" name="act" value="hero" title={hero ? 'Nicht mehr Titelbild' : 'Als Titelbild'} aria-label={hero ? 'Nicht mehr Titelbild' : 'Als Titelbild'}>{hero ? '☆' : '★'}</button>
                      {i > 0 && <button className="a-icon" name="act" value="first" title="Ganz nach vorne" aria-label="Ganz nach vorne">⤒</button>}
                    </form>
                    <details className="a-pic__del">
                      <summary className="a-icon" aria-label="Löschen" title="Löschen">🗑</summary>
                      <form action={updatePhoto}>
                        <input type="hidden" name="id" value={p.id} />
                        <button className="a-small a-small--danger" name="act" value="delete">Ja, löschen</button>
                      </form>
                    </details>
                  </div>
                </figure>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
