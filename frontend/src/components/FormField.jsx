export default function FormField({ label, error, children }) {
  return (
    <label className="form-field">
      <span className="form-field-label">{label}</span>
      {children}
      {error ? <span className="field-error">{error}</span> : null}
    </label>
  );
}
