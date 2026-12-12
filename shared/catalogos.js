// Listas fijas compartidas por el cliente y el servidor.

export const CATEGORIAS = ['Abarrotes', 'Bebidas', 'Snacks', 'Lácteos', 'Limpieza', 'Otros'];

// Cada ajuste de stock necesita un motivo; las compras se registran en Compras.
export const MOTIVOS = {
  Entrada: ['Devolución de cliente', 'Conteo físico (sobrante)', 'Otro'],
  Salida: ['Producto vencido', 'Producto dañado', 'Merma o pérdida', 'Conteo físico (faltante)', 'Consumo propio', 'Otro'],
};

// Tipos de movimiento que se guardan en el historial de cada producto
export const TIPOS_MOVIMIENTO = ['Alta', 'Compra', 'Venta', 'Ajuste de entrada', 'Ajuste de salida', 'Edición'];
