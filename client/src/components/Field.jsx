// A labelled input box. Every input has a visible label (easier for everyone).
// Any extra props (value, onChange, type, inputMode...) go straight to the <input>.
//
// Usage: <Field label="Shop name" value={name} onChange={(e) => setName(e.target.value)} />

export default function Field({ label, ...inputProps }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input {...inputProps} />
    </label>
  );
}
