# Manual de usuario – Bodeguita

Bodeguita es una aplicación web para llevar el inventario, las compras y las ventas de una bodega. Se usa desde el navegador (computadora o celular). Los montos están en soles (S/).

## 1. Cómo ingresar

1. Abre la dirección de la aplicación: `[URL de la aplicación desplegada]`.
2. Escribe tu **usuario** y **contraseña** y pulsa **Ingresar**.
   - Usuario de prueba: `admin` / `Admin123`.
3. Si no tienes cuenta, pulsa **Regístrate** (la contraseña necesita mínimo 8 caracteres con letras y números). *Si el administrador desactivó el registro, pídele que te cree el usuario.*
4. Tu sesión dura 8 horas. Si vence, la aplicación te lleva de nuevo al inicio de sesión.
5. Para salir pulsa **Cerrar sesión** en el menú.

**Si no entra:** revisa mayúsculas y minúsculas. Tras 5 intentos fallidos con el mismo usuario el acceso se bloquea 15 minutos.

## 2. Inicio

Muestra el resumen del día: ventas del día, número de ventas, productos con stock bajo y ganancia estimada, además de las últimas 5 ventas con su número de boleta.

## 3. Productos

### Ver el inventario
- Arriba hay un resumen: total de productos, con **stock bajo**, **agotados** y el valor del inventario (a costo y a precio de venta).
- Cada producto muestra su **estado de stock**: **Normal** (verde), **Stock bajo** (ámbar, cuando el stock es menor o igual al mínimo) o **Agotado** (rojo), con una barra de color.
- Usa **Buscar producto**, **Categoría** y **Estado del stock** para filtrar la tabla.

### Ver el historial de un producto
Pulsa **Historial** (o haz clic en el nombre del producto). Verás, del más reciente al más antiguo:

| Movimiento | Qué significa |
|---|---|
| **Alta** | Cuando se registró el producto, con su stock inicial |
| **Compra** | Entrada de mercadería (indica la boleta de compra y el proveedor) |
| **Venta** | Salida por una venta (indica la boleta de venta) |
| **Ajuste de entrada / salida** | Cambio manual de stock con su motivo |
| **Edición** | Cambio de nombre, categoría, precio de venta o stock mínimo (muestra el valor anterior y el nuevo) |

Cada fila muestra cuánto cambió el stock y el stock antes y después (por ejemplo `40 → 60`).

### Crear, editar y eliminar
- **Nuevo producto:** completa nombre, categoría, precios, stock inicial y stock mínimo.
- **Editar:** cambia nombre, categoría, precio de venta y stock mínimo. El **stock** y el **precio de compra** están bloqueados: cambian solo con una compra, una venta o un ajuste.
- **Ajustar stock:** elige *Entrada* o *Salida*, la cantidad y el **motivo** (por ejemplo: producto vencido, dañado, merma, conteo físico). Una salida no puede ser mayor que el stock actual.
- **Eliminar:** pide confirmación. El historial del producto se conserva.

## 4. Compras (reponer mercadería)

Una compra se registra como **una boleta con uno o varios productos** de un mismo proveedor.

1. Pulsa **Nueva compra**.
2. Escribe el **proveedor** (obligatorio) y, si lo tienes, su **RUC** (11 dígitos).
3. En **Producto 1** elige el producto, la cantidad, el precio de compra, el precio de venta y la fecha de vencimiento. Los precios aparecen con los valores actuales y puedes cambiarlos.
4. Pulsa **+ Agregar otro producto** para añadir más productos a la misma compra (no se puede repetir un producto). **Quitar producto** elimina una línea.
5. Revisa el **Total de la compra** y pulsa **Registrar compra**.
6. Se muestra la **boleta de compra** (`C001-000001`, `C001-000002`...). Puedes imprimirla.

La compra suma el stock de cada producto y actualiza sus precios.

### Buscar compras
En **Historial de compras** escribe en **Buscar compra** el número de boleta, el proveedor, el RUC o un producto. También puedes filtrar con **Desde** y **Hasta**. Debajo se ve cuántas compras coinciden y su total. **Limpiar** quita los filtros. **Ver boleta** abre la boleta de cualquier compra.

## 5. Ventas

1. Busca el producto y haz clic para agregarlo al carrito (cada clic suma 1; también puedes usar **+** y **−**).
2. Si corresponde, escribe un **descuento (%)**.
3. Registra el **pago**. Puedes **combinar** métodos:
   - **Efectivo:** el monto recibido. El vuelto sale del efectivo.
   - **Yape o Plin:** escribe el monto y elige **con cuál** (Yape o Plin).
   - **Tarjeta:** escribe el monto y elige la **marca** (Visa, Mastercard, American Express u Otra) y el **tipo** (Crédito o Débito).
4. Lo pagado debe cubrir el total. Yape/Plin y tarjeta, juntos, no pueden superar el total.
5. Pulsa **Confirmar venta**. Se descuenta el stock y se muestra la **boleta de venta** (`B001-000001`...) con la forma de pago, por ejemplo *Plin + Tarjeta Visa Crédito*.

En **Historial de ventas** puedes abrir la boleta de cualquier venta con **Ver boleta**.

## 6. Boletas

Las boletas de venta y de compra se abren en una ventana. Pulsa **Imprimir / Guardar PDF**: en el cuadro de impresión del navegador elige tu impresora o "Guardar como PDF".

> Son **comprobantes internos sin valor tributario**. No reemplazan a la boleta electrónica de SUNAT.
> Los datos del negocio (nombre, RUC, dirección) se cambian en `src/config/negocio.js`.

## 7. Asistente IA

- **Recomendaciones de reposición:** lista los productos con stock bajo y cuántas unidades comprar.
- **Chat:** pregunta, por ejemplo, "¿Qué debo reponer?", "¿Qué se vende más?" o "¿Cuánto stock hay de arroz?".

## 8. Mensajes frecuentes

| Mensaje | Qué hacer |
|---|---|
| *No se pudo conectar con el servidor* | Revisa tu conexión a internet y pulsa **Reintentar**. Si la aplicación estaba inactiva, el servicio gratuito puede tardar un minuto en despertar. |
| *Tu sesión venció* | Inicia sesión de nuevo. |
| *Stock insuficiente: quedan N unidades* | Baja la cantidad o repón el producto con una compra. |
| *Elige Yape o Plin* / *Elige la marca* / *Crédito o débito* | Completa el dato que falta del método de pago. |
| *El monto pagado es menor que el total* | Aumenta el monto recibido. |
| *Demasiados intentos fallidos* | Espera 15 minutos. |
