'use client';

import { useRef } from 'react';
import { useFormStatus } from 'react-dom';

/** Großer Knopf: Foto aufnehmen oder auswählen. Lädt sofort nach der Auswahl hoch. */
export default function UploadButton() {
  const input = useRef<HTMLInputElement>(null);
  const { pending } = useFormStatus();
  return (
    <>
      <input ref={input} type="file" name="photos" accept="image/*" multiple hidden aria-hidden="true"
        onChange={(e) => { if (e.target.files?.length) e.target.form?.requestSubmit(); }} />
      <button type="button" className="a-cam" disabled={pending} onClick={() => input.current?.click()}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h3l2-3h6l2 3h3v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" /></svg>
        {pending ? 'Wird hochgeladen …' : 'Foto aufnehmen oder auswählen'}
      </button>
    </>
  );
}
