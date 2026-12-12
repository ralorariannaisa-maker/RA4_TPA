// Funciones de formato para mostrar datos

// 12.5 -> "S/ 12.50"
export function soles(numero) {
  return 'S/ ' + Number(numero || 0).toFixed(2);
}

// Fecha ISO -> "05/11/2026 14:30"
export function fechaHora(iso) {
  const f = new Date(iso);
  return f.toLocaleDateString('es-PE') + ' ' + f.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
}

// "2026-12-31" -> "31/12/2026"
export function fechaCorta(aaaaMmDd) {
  return new Date(aaaaMmDd + 'T00:00:00').toLocaleDateString('es-PE');
}

// Estado según la fecha de vencimiento: Vencido, Por vencer (30 días o menos) o Vigente
export function estadoVencimiento(aaaaMmDd) {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const dias = Math.ceil((new Date(aaaaMmDd + 'T00:00:00') - hoy) / 86400000);
  if (dias < 0) return 'Vencido';
  if (dias <= 30) return 'Por vencer';
  return 'Vigente';
}
