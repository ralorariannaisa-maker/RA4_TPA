![Logo USS](logo-uss.png)
<!-- Coloca el logotipo oficial y actual de la USS como logo-uss.png junto a este archivo -->

**FACULTAD DE INGENIERÍA, ARQUITECTURA Y URBANISMO**
**ESCUELA PROFESIONAL DE INGENIERÍA DE SISTEMAS E INFORMÁTICA**

**Curso:** TALLER DE PROGRAMACIÓN DE APLICACIONES

**Prototipo funcional de interfaz gráfica para Bodeguita**

**Integrantes (Grupo 7):**
- MUÑOZ CASTAÑEDA, VICTOR NICOLAS
- POMAR DIAZ, FERNANDO SAHID
- RODRIGUEZ PANTOJA, MARCO ANTONIO
- RUIZ ALOR, ARIANNA ISABEL

**Ciclo:** IV  **Sección:** A
**Docente:** JUAN CARLOS ARCILA DÍAZ
**Semestre:** [POR COMPLETAR]
Pimentel – Perú, 2026

---

## 1. Descripción del diseño UI

Bodeguita es una aplicación web para registrar el inventario, las compras y las ventas de una bodega. Es la evolución del RA1: se mantienen los productos y las ventas, y se agregan inicio de sesión, registro, compras con fecha de vencimiento, ajustes de inventario y un punto de venta con carrito y pago combinado. (Clientes, cola de atención e historial con pila del RA1 quedan como mejora futura.)

**Login y registro.** Una tarjeta blanca centrada sobre fondo verde, con el nombre "Bodeguita" arriba, etiquetas visibles sobre cada campo, un botón principal ancho y un enlace para cambiar de pantalla.

**Vista principal (Inicio).** Menú lateral verde con Inicio, Productos, Compras, Ventas y Cerrar sesión (en celular pasa a ser un menú superior); la opción activa se resalta en ámbar. En el contenido: saludo con el nombre del usuario, 4 tarjetas de resumen y una tabla con las últimas 5 ventas.

**Tipografía.** Inter, con títulos (h1, h2) más grandes y texto de 16 px. El total a pagar se muestra con mayor tamaño.

**Colores.** Verde (`#1F6F4A`) para la identidad, botones y acciones positivas; ámbar (`#F2A900`) para el elemento activo, alertas de stock bajo y acentos; rojo (`#B3261E`) para errores y acciones destructivas; fondo crema (`#F6F5F0`) con tarjetas blancas. Todo está definido como variables CSS.

**Jerarquía visual.** Botón principal sólido, acciones secundarias con contorno, acciones peligrosas en rojo. Tarjetas redondeadas y mismo estilo de botones y campos en todas las pantallas.

**Principios aplicados:** consistencia (mismos componentes en todas las pantallas), simplicidad (una tarea por tarjeta) y accesibilidad (etiquetas asociadas a cada campo, errores anunciados con `role="alert"`, foco visible, formularios enviables con Enter y Modal que se cierra con Escape).

## 2. Prototipos

[POR COMPLETAR] Inserta aquí las imágenes del prototipo en Figma o el enlace: `https://www.figma.com/...`

La aplicación en React ya funcionando es un prototipo de alta fidelidad; las capturas están en la sección 7 (anexos).

## 3. Explicación de funcionalidades

| Funcionalidad | Cómo funciona |
|---|---|
| Registro de usuario | Se ingresan nombres, correo, usuario, contraseña y confirmación. Si todo es válido, el usuario se guarda en localStorage y se pasa al login. |
| Inicio de sesión | Usuario y contraseña (con casilla "Mostrar contraseña"). Si son correctos se guarda la sesión y se entra a Inicio; si no, se muestra "Usuario o contraseña incorrectos". Sin sesión, todas las pantallas redirigen a /login. |
| Registro de productos | En Productos, "Nuevo" abre un Modal con nombre, categoría, precios, stock y stock mínimo. También se puede eliminar (con confirmación). El buscador filtra al escribir. Los productos ya no se editan: los precios se actualizan desde Compras y el stock se corrige con un ajuste. |
| Registro de compras | En Compras, "Nueva compra" pide producto, cantidad, precio de compra, precio de venta (se cargan los actuales y se pueden editar) y fecha de vencimiento. Al registrar, suma el stock y actualiza los precios del producto. El historial muestra fecha, producto, cantidad, precios, total, vencimiento y estado (Vigente, Por vencer o Vencido). |
| Ajuste de inventario | En Productos, "Ajustar stock" permite una entrada o salida con cantidad y motivo (conteo físico, merma, producto vencido, dañado u otro). Actualiza el stock y queda en el historial de ajustes con el stock anterior y el nuevo. |
| Registro de ventas | En Ventas se busca un producto y, con un clic, se agrega al carrito. Con + y − se cambia la cantidad; los totales se recalculan en vivo (subtotal, descuento, IGV incluido, total). El pago puede combinarse: se escribe un monto en efectivo y otro en Yape/Plin, y se calcula lo pagado y el vuelto en vivo. "Confirmar venta" descuenta el stock, guarda la venta, muestra un Toast y vacía el carrito. |
| Visualización de información | Inicio muestra ventas del día (S/), número de ventas, productos con stock bajo, ganancia estimada del día y las últimas 5 ventas. Productos marca con "Stock bajo" las filas con stock ≤ mínimo y muestra el margen (%). Ventas muestra el historial. |

**Principios matemáticos** (archivo `utils/calculos.js`, funciones puras redondeadas a 2 decimales):

- subtotal = suma(precio × cantidad)
- descuento = subtotal × (porcentaje ÷ 100)
- total = subtotal − descuento
- base = total ÷ 1.18; IGV incluido = total − base
- costo de la compra = cantidad × precio de compra
- pagado = efectivo + Yape/Plin
- vuelto = pagado − total (el pago con Yape/Plin no puede superar el total, así el vuelto sale solo del efectivo)
- ganancia = suma((precio de venta − precio de compra) × cantidad)
- margen (%) = (precio de venta − precio de compra) ÷ precio de compra × 100 (si el precio de compra es 0, se devuelve 0)
- stock bajo: stock ≤ stock mínimo

El botón "¿Cómo se calcula?" de Ventas muestra estas fórmulas en un Modal.

## 4. Validaciones implementadas

Los mensajes aparecen junto al campo, al salir de él y al enviar el formulario. Si hay errores, no se guarda.

| Pantalla | Campo | Regla | Mensaje |
|---|---|---|---|
| Todas | Cualquier campo obligatorio | No vacío | Campo obligatorio |
| Registro | Correo | Formato nombre@dominio.xx | Formato incorrecto |
| Registro | Usuario | No repetido | Ese usuario ya existe |
| Registro | Contraseña | Mínimo 8 caracteres, con letras y números | La contraseña debe tener 8 caracteres, letras y números |
| Registro | Confirmar contraseña | Igual a la contraseña | Las contraseñas no coinciden |
| Login | Usuario / contraseña | Deben coincidir con un usuario registrado | Usuario o contraseña incorrectos |
| Productos | Precio de compra y de venta | Número ≥ 0 | Formato incorrecto |
| Productos | Stock y stock mínimo | Entero ≥ 0 | Formato incorrecto |
| Productos (ajuste) | Cantidad | Entero > 0; en una salida, no mayor que el stock | Formato incorrecto / Stock insuficiente: quedan X unidades |
| Productos (ajuste) | Motivo | Obligatorio | Campo obligatorio |
| Compras | Producto | Obligatorio | Campo obligatorio |
| Compras | Cantidad | Entero > 0 | Formato incorrecto |
| Compras | Precio de compra y de venta | Número ≥ 0 | Formato incorrecto |
| Compras | Fecha de vencimiento | Obligatoria y no anterior a hoy | Campo obligatorio / La fecha de vencimiento no puede ser anterior a hoy |
| Ventas | Cantidad | Entero > 0 y ≤ stock | Formato incorrecto / Stock insuficiente: quedan X unidades |
| Ventas | Descuento | Número entre 0 y 100 | Formato incorrecto |
| Ventas | Efectivo y Yape/Plin | Cada monto es opcional; si se escribe, número ≥ 0 | Formato incorrecto |
| Ventas | Pago combinado | Efectivo + Yape/Plin ≥ total; Yape/Plin ≤ total | El monto pagado es menor que el total / El pago con Yape/Plin no puede ser mayor que el total |

## 5. Demo funcional

**Flujo de navegación:** /login ⇄ /registro → /inicio ⇄ /productos ⇄ /compras ⇄ /ventas → Cerrar sesión → /login.

**Guion de 5 minutos:**

1. (0:00) Mostrar que, sin sesión, cualquier ruta lleva a /login.
2. (0:25) Registro: enviar vacío (Campo obligatorio), probar contraseña débil y confirmación distinta, y registrarse bien (Toast de éxito).
3. (1:15) Iniciar sesión: probar una clave incorrecta, activar "Mostrar contraseña" e ingresar con admin / Admin123.
4. (1:35) Inicio: mostrar el saludo y las 4 tarjetas (1 producto con stock bajo).
5. (1:50) Productos: probar un precio inválido y agregar un producto nuevo.
6. (2:20) Compras: registrar una compra con una fecha anterior a hoy (error), luego con una fecha válida, cambiando el precio de compra y de venta. Ver el historial con la fecha de vencimiento.
7. (3:00) Productos: comprobar que subieron el stock y los precios. Hacer un ajuste de salida por "Merma" y ver el historial de ajustes.
8. (3:35) Ventas: agregar 2 productos, cambiar cantidades con + y −, aplicar 10 % de descuento y pagar en forma combinada (parte en Yape/Plin y parte en efectivo). Mostrar que un monto insuficiente no deja confirmar y que el vuelto se calcula en vivo. Abrir "¿Cómo se calcula?" y cerrarlo con Escape.
9. (4:25) Confirmar la venta: Toast, historial y stock descontado. Volver a Inicio para ver las tarjetas actualizadas.
10. (4:50) Cerrar sesión.

## 6. Pruebas funcionales

Completar la columna "Resultado obtenido" al ejecutar cada prueba en el navegador.

| Tipo | Prueba | Resultado esperado | Resultado obtenido |
|---|---|---|---|
| Navegación | Abrir /#/productos sin sesión | Redirige a /login | [completar] |
| Navegación | Iniciar sesión y pulsar cada opción del menú | Cambia de pantalla y resalta la opción activa | [completar] |
| Navegación | Cerrar sesión | Vuelve a /login y no se puede entrar a /inicio | [completar] |
| Validación | Enviar registro vacío | 5 mensajes "Campo obligatorio" | [completar] |
| Validación | Contraseña "abc123" | Mensaje de 8 caracteres, letras y números | [completar] |
| Validación | Correo "ana@" | Formato incorrecto | [completar] |
| Validación | Login con clave errónea | Usuario o contraseña incorrectos | [completar] |
| Validación | Precio "-1" y stock "2.5" | Formato incorrecto en ambos | [completar] |
| Validación | Vender más unidades que el stock | Stock insuficiente: quedan X unidades | [completar] |
| Validación | Compra con vencimiento de ayer | La fecha de vencimiento no puede ser anterior a hoy | [completar] |
| Validación | Ajuste de salida mayor al stock | Stock insuficiente: quedan X unidades | [completar] |
| Validación | Pago combinado menor al total | No permite confirmar y muestra el monto faltante | [completar] |
| Eventos | Escribir en el buscador de productos | La tabla se filtra al escribir | [completar] |
| Eventos | Clic en producto, + y − | Se agrega al carrito y cambia la cantidad; los totales se actualizan | [completar] |
| Eventos | Venta de 2 × S/ 2.00 con S/ 3.00 en Yape/Plin y S/ 5.00 en efectivo | Total S/ 4.00, pagado S/ 8.00, vuelto S/ 4.00 y método "Efectivo + Yape/Plin" | [completar] |
| Eventos | Registrar una compra de 10 unidades con nuevos precios | El stock sube 10, los precios del producto se actualizan y la compra aparece en el historial | [completar] |
| Eventos | Ajuste de entrada de 5 unidades por "Conteo físico" | El stock sube 5 y el ajuste aparece en el historial | [completar] |
| Eventos | Confirmar venta | Stock descontado, venta en historial, Toast y carrito vacío | [completar] |
| Eventos | Escape con el Modal abierto | El Modal se cierra | [completar] |

## 7. Conclusiones, recomendaciones y anexos

**Conclusiones**

- El prototipo cumple las cinco pantallas navegables, formularios con validación, eventos interactivos y cálculos del RA2.
- Separar los cálculos (`calculos.js`) y las validaciones (`validators.js`) de las pantallas hace el código fácil de explicar y de probar.
- Mostrar totales, vuelto y stock en tiempo real reduce errores al cobrar en caja.

**Recomendaciones para la bodega**

- Conectar la app a una base de datos real: ahora los datos viven en el navegador (localStorage) y se pierden si se borra.
- Guardar las contraseñas cifradas y usar un servidor de autenticación; en este prototipo se guardan en texto simple.
- Controlar el stock por lote (cada compra con su fecha de vencimiento) y avisar en Inicio los productos por vencer.
- Incorporar roles (cajero y administrador), el registro de clientes y la cola de atención planteados en el RA1.
- Agregar reportes por día y por producto, y alertas para reponer productos con stock bajo.

**Anexos**

- Anexo 1. Capturas: login, registro, inicio, productos (modal, errores y ajuste de stock), compras (formulario e historial), ventas (carrito, pago combinado y vuelto) y modal de fórmulas. [POR COMPLETAR]
- Anexo 2. Repositorio GitHub del RA2: [POR COMPLETAR]
- Anexo 3. Repositorio del RA1: https://github.com/3marquito/RA1-Bodeguita
- Anexo 4. Cómo ejecutar: `npm install` y `npm run dev`. Usuario de prueba: admin / Admin123.

## 4 pasos para subir el proyecto a GitHub

1. En la carpeta del proyecto: `git init`, luego `git add .` y `git commit -m "RA2 Bodeguita"`.
2. En github.com, crea un repositorio nuevo vacío llamado `RA2-Bodeguita` (sin README).
3. Conecta el repositorio: `git branch -M main` y `git remote add origin https://github.com/TU-USUARIO/RA2-Bodeguita.git`.
4. Sube el código con `git push -u origin main` y copia el enlace en el Anexo 2.
