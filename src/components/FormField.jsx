// Campo de formulario: etiqueta + entrada (o lista desplegable) + mensaje de error
export default function FormField({
  id, label, value, onChange, onBlur, error,
  type = 'text', opciones, sinVacio = false, placeholder, autoFocus, inputMode, disabled = false, ayuda,
}) {
  const comun = {
    id,
    name: id,
    value,
    onChange,
    onBlur,
    autoFocus,
    disabled,
    'aria-invalid': error ? 'true' : 'false',
    'aria-describedby': error ? `${id}-error` : undefined,
  };
  return (
    <div className="campo">
      <label htmlFor={id}>{label}</label>
      {opciones ? (
        <select {...comun}>
          {!sinVacio && <option value="">Selecciona...</option>}
          {opciones.map((o) => {
            const valor = typeof o === 'object' ? o.valor : o;
            const texto = typeof o === 'object' ? o.texto : o;
            return <option key={valor} value={valor}>{texto}</option>;
          })}
        </select>
      ) : (
        <input {...comun} type={type} placeholder={placeholder} inputMode={inputMode} />
      )}
      {ayuda && !error && <small className="ayuda">{ayuda}</small>}
      {error && (
        <small className="error" id={`${id}-error`} role="alert">{error}</small>
      )}
    </div>
  );
}
