// Funciones de validación: devuelven el mensaje de error o '' si el valor es correcto

const OBLIGATORIO = 'Campo obligatorio';
const FORMATO = 'Formato incorrecto';

export function obligatorio(valor) {
  return String(valor ?? '').trim() === '' ? OBLIGATORIO : '';
}

export function correo(valor) {
  const o = obligatorio(valor);
  if (o) return o;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor.trim()) ? '' : FORMATO;
}

// Mínimo 8 caracteres con letras y números
export function contrasena(valor) {
  const o = obligatorio(valor);
  if (o) return o;
  const ok = valor.length >= 8 && /[A-Za-z]/.test(valor) && /\d/.test(valor);
  return ok ? '' : 'La contraseña debe tener 8 caracteres, letras y números';
}

export function confirmarContrasena(valor, original) {
  const o = obligatorio(valor);
  if (o) return o;
  return valor === original ? '' : 'Las contraseñas no coinciden';
}

// Número decimal mayor o igual que 0 (precios)
export function decimalNoNegativo(valor) {
  const o = obligatorio(valor);
  if (o) return o;
  return /^\d+([.,]\d+)?$/.test(String(valor).trim()) ? '' : FORMATO;
}

// Entero mayor o igual que 0 (stock)
export function enteroNoNegativo(valor) {
  const o = obligatorio(valor);
  if (o) return o;
  return /^\d+$/.test(String(valor).trim()) ? '' : FORMATO;
}

// Convierte texto a número (acepta coma decimal)
export function aNumero(valor) {
  return Number(String(valor).trim().replace(',', '.')) || 0;
}

// Porcentaje de 0 a 100 (vacío se toma como 0)
export function porcentaje(valor) {
  if (String(valor).trim() === '') return '';
  if (!/^\d+([.,]\d+)?$/.test(String(valor).trim())) return FORMATO;
  return aNumero(valor) <= 100 ? '' : FORMATO;
}

// Cantidad vendida: entero > 0 y no mayor que el stock
export function cantidadVenta(cantidad, stock) {
  if (!Number.isInteger(cantidad) || cantidad <= 0) return FORMATO;
  if (cantidad > stock) return `Stock insuficiente: quedan ${stock} unidades`;
  return '';
}

// Entero mayor que 0 (cantidad comprada o ajustada)
export function enteroPositivo(valor) {
  const o = obligatorio(valor);
  if (o) return o;
  return /^\d+$/.test(String(valor).trim()) && Number(valor) > 0 ? '' : FORMATO;
}

// Monto opcional: vacío se toma como 0; si se escribe, debe ser número >= 0
export function montoOpcional(valor) {
  if (String(valor).trim() === '') return '';
  return decimalNoNegativo(valor);
}

// Fecha de vencimiento (AAAA-MM-DD): obligatoria y no anterior a hoy
export function fechaVencimiento(valor) {
  const o = obligatorio(valor);
  if (o) return o;
  const hoy = new Date().toLocaleDateString('en-CA');
  return valor >= hoy ? '' : 'La fecha de vencimiento no puede ser anterior a hoy';
}
