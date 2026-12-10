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
      <AdminHeader restaurant={r.name} title="Fotos" />
      <main className="a-main">
        {sp.hochgeladen && Number(sp.hochgeladen) > 0 && <p className="notice notice--ok" role="status">{sp.hochgeladen === '1' ? 'Foto ist' : `${sp.hochgeladen} Fotos sind`} jetzt auf der Website.</p>}
        {sp.fehlgeschlagen && <p className="notice notice--error" role="alert">{sp.fehlgeschlagen} Datei(en) konnten nicht gelesen werden. Bitte als JPG oder PNG versuchen.</p>}
        {sp.fehler === 'viele' && <p className="notice notice--error" role="alert">Höchstens 40 Fotos. Bitte zuerst alte Fotos löschen.</p>}
        <form action={uploadPhotos}>
          <UploadButton />
        </form>
        <p className="muted small">Fotos werden automatisch verkleinert. Das Titelbild erscheint oben auf der Startseite.</p>
        {rows.length === 0 ? <p className="a-empty">Noch keine Fotos.</p> : (
          <div className="a-grid">
            {rows.map((p) => {
              const hero = r.settings.hero_photo === p.path;
              return (
                <div key={p.id} className="a-photo">
                  <img src={mediaUrl(p.path)} alt={p.caption} loading="lazy" />
                  <div className="a-photo__bar">
                    {hero && <span><span className="a-tag">Titelbild</span></span>}
                    <form action={updatePhoto} className="a-form" style={{ gap: 6 }}>
                      <input type="hidden" name="id" value={p.id} />
                      <input name="caption" defaultValue={p.caption} placeholder="Beschreibung" aria-label="Beschreibung des Fotos"
                        style={{ minHeight: 40, padding: '0 8px', border: '1px solid #C9BCAE', borderRadius: 8, font: 'inherit', fontSize: 14, width: '100%' }} />
                      <button className="a-small" name="act" value="caption">Text speichern</button>
                      <button className="a-small" name="act" value="hero">{hero ? 'Kein Titelbild' : 'Als Titelbild'}</button>
                      <button className="a-small" name="act" value="first">Ganz nach vorne</button>
                    </form>
                    <details>
                      <summary className="small" style={{ minHeight: 36, display: 'flex', alignItems: 'center', cursor: 'pointer', color: '#8E1F18' }}>Löschen …</summary>
                      <form action={updatePhoto}>
                        <input type="hidden" name="id" value={p.id} />
                        <button className="a-small a-small--danger" name="act" value="delete">Ja, löschen</button>
                      </form>
                    </details>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
