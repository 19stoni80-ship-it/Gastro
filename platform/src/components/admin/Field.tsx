/** Beschriftetes Eingabefeld für die Verwaltung. */
export default function F({ name, label, value, area, placeholder, type, hint }: { name: string; label: string; value?: string; area?: boolean; placeholder?: string; type?: string; hint?: string }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {area
        ? <textarea id={name} name={name} defaultValue={value ?? ''} placeholder={placeholder} rows={4} />
        : <input id={name} name={name} type={type} defaultValue={value ?? ''} placeholder={placeholder} />}
      {hint && <small className="a-hintline">{hint}</small>}
    </div>
  );
}
