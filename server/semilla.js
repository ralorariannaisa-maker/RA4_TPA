// Datos de prueba que el servidor crea la primera vez que se genera bodeguita.db
import { hashear } from './auth.js';
import { crearProducto } from './servicios/productos.js';

// Usuario de prueba: admin / Admin123
export const usuarioPrueba = {
  id: 1,
  nombres: 'Administrador',
  correo: 'admin@bodeguita.pe',
  usuario: 'admin',
  contrasena: 'Admin123',
};

// Precios en soles. "Leche Gloria" nace con stock bajo para la demo del asistente.
export const productosIniciales = [
  { id: 1, nombre: 'Arroz Costeño 1 kg', categoria: 'Abarrotes', precioCompra: 4.2, precioVenta: 5.5, stock: 40, stockMin: 10 },
  { id: 2, nombre: 'Aceite Primor 1 L', categoria: 'Abarrotes', precioCompra: 8.5, precioVenta: 10.9, stock: 25, stockMin: 8 },
  { id: 3, nombre: 'Agua San Mateo 600 ml', categoria: 'Bebidas', precioCompra: 1.2, precioVenta: 2.0, stock: 50, stockMin: 12 },
  { id: 4, nombre: 'Inca Kola 500 ml', categoria: 'Bebidas', precioCompra: 2.0, precioVenta: 3.0, stock: 30, stockMin: 10 },
  { id: 5, nombre: 'Galleta Soda Field', categoria: 'Snacks', precioCompra: 0.6, precioVenta: 1.0, stock: 60, stockMin: 15 },
  { id: 6, nombre: 'Leche Gloria 400 g', categoria: 'Lácteos', precioCompra: 3.9, precioVenta: 4.8, stock: 6, stockMin: 8 },
  { id: 7, nombre: 'Detergente Bolívar 500 g', categoria: 'Limpieza', precioCompra: 4.5, precioVenta: 6.0, stock: 15, stockMin: 5 },
];

/** Crea el usuario admin y los 7 productos iniciales (cada uno con su "Alta" en el historial). */
export function sembrarDatos(db) {
  db.guardar('usuarios', { ...usuarioPrueba, contrasena: hashear(usuarioPrueba.contrasena) });
  productosIniciales.forEach((p) => crearProducto(db, p, 'sistema'));
}
