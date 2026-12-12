![Logo USS](logo-uss.png)
<!-- Coloca el logotipo oficial y actual de la USS como logo-uss.png junto a este archivo -->

**FACULTAD DE INGENIERÍA, ARQUITECTURA Y URBANISMO**
**ESCUELA PROFESIONAL DE INGENIERÍA DE SISTEMAS E INFORMÁTICA**

**Curso:** TALLER DE PROGRAMACIÓN DE APLICACIONES

**Bodeguita – Versión final (RA4): optimización, documentación, pruebas y despliegue en la nube**

**Integrantes (Grupo 7):**
- MUÑOZ CASTAÑEDA, VICTOR NICOLAS
- POMAR DIAZ, FERNANDO SAHID
- RODRIGUEZ PANTOJA, MARCO ANTONIO
- RUIZ ALOR, ARIANNA ISABEL

**Ciclo:** IV  **Sección:** A
**Docente:** [CONFIRMAR: el RA3 dice Juan Carlos Arcila Díaz; las diapositivas del Tema 13 son de Enrique David Asenjo Carranza]
**Semestre:** [POR COMPLETAR]
Pimentel – Perú, 2026

---

## 0. Evolución desde el RA3

| | RA3 (beta) | RA4 (versión final) |
|---|---|---|
| Ejecución | Solo en la computadora del equipo | **Desplegada en la nube** (Render): `[URL de la aplicación]` |
| Ventas | Efectivo + "Yape/Plin" sin distinguir; sin boleta | Yape o Plin a elección; **tarjeta (marca y crédito/débito)**; **boleta de venta** numerada |
| Compras | Un producto por compra | **Varios productos y proveedor** en una boleta de compra; **búsqueda** por texto y fechas |
| Productos | Tabla simple | Resumen, filtros, **estado de stock** y **historial de cada producto** |
| Seguridad | Rutas abiertas | **Token de sesión**, bloqueo de intentos, registro configurable |
| Stock | El cliente enviaba los cambios de stock | El **servidor** lo descuenta en **transacciones** y calcula los precios |
| Código | `server.js` de 193 líneas en un solo bloque | Servidor modular (rutas, servicios, datos); cálculos compartidos |
| Pruebas | 16 (solo API) | **37** (API, lógica compartida, cliente, seguridad) |
| Documentación | Informe | Manual de usuario, documentación técnica, OpenAPI (`/api/docs`), JSDoc |

## 1. Optimización de la aplicación

*Rendimiento, eficiencia y tiempos de respuesta (Tema 13: tiempo de respuesta, uso de recursos, escalabilidad).*

### 1.1 Análisis y perfilado
Se revisó el código para detectar cuellos de botella (Tema 13: perfilado) y se midieron con `npm run bench` (`scripts/benchmark.js`) sobre una base de 20 000 usuarios y 20 000 ventas (mediana de 5 ejecuciones). Equipo de medición: `[completar: procesador, RAM, versión de Node]`.

| Problema en el RA3 | Mejora en el RA4 | Antes | Después |
|---|---|---|---|
| El login leía **todos** los usuarios y filtraba en JavaScript | Búsqueda con **índice** sobre el campo `usuario` | 27.7 ms | < 0.01 ms |
| Cada consulta compilaba de nuevo el SQL | **Sentencias preparadas reutilizadas** (1000 lecturas) | 4.15 ms | 1.65 ms (2.5×) |
| Las recomendaciones de IA traían **todas las ventas** a memoria | Suma de unidades vendidas **dentro de SQLite** (`json_each`) | 17.4 MB reservados | 0.0 MB |
| Respuestas JSON sin comprimir | **gzip** en la API y en los archivos estáticos | 476 KB (2000 ventas) | 22 KB (−95 %) |

*Resultado que no mejoró:* el **tiempo** de la suma de unidades vendidas es similar (≈42 ms antes y ≈50 ms después); la mejora de esa técnica es de **memoria**, no de velocidad.

### 1.2 Otras optimizaciones
- **Índices** en `usuarios.usuario`, `movimientos.productoId`, `ventas.fecha` y `compras.fecha`; modo **WAL** de SQLite.
- **Transacciones**: venta, compra y ajuste guardan stock, historial y boleta de forma atómica (integridad y menos viajes).
- **Carga bajo demanda** de las pantallas con `React.lazy`; los archivos con hash se sirven con caché de un año (`immutable`).
- **Carga de datos en paralelo** (`Promise.all`) al iniciar sesión, y recarga solo de las colecciones que cambiaron.
- Tamaño de la aplicación compilada (`npm run build`): `[completar: KB del bundle principal y de cada pantalla]`.

### 1.3 Refactorización (Tema 13: MVC, Clean Code)
- `server.js` (193 líneas) se separó en **rutas** (`rutas.js`), **servicios de negocio** (`servicios/`), **datos** (`db.js`), **autenticación** (`auth.js`), **configuración** y **archivos estáticos**; ningún archivo del servidor supera 115 líneas.
- Las fórmulas y reglas de pago pasaron a `shared/` y las usan el cliente y el servidor (una sola fuente de verdad).
- Las pantallas largas se dividieron en componentes: `Boleta`, `PanelPago`, `LineasCompra`, `HistorialProducto`, `ModalProducto`, `ModalAjuste`.
- Se eliminó la sincronización por diferencias del cliente; ahora cada acción llama a su operación en la API.
- **Corrección de comportamiento:** la ganancia de una venta ahora **descuenta el descuento aplicado** (antes lo ignoraba y la sobreestimaba).

```mermaid
flowchart TD
  A[Medir con benchmark.js] --> B[Detectar cuello de botella]
  B --> C[Optimizar: índice, caché, gzip, transacción]
  C --> D[Ejecutar pruebas: npm test]
  D --> E{¿Mejoró y no se rompió nada?}
  E -- Sí --> F[Documentar el resultado]
  E -- No --> B
```

## 2. Documentación de la aplicación

| Documento | Para quién | Dónde |
|---|---|---|
| **Manual de usuario** | Quien usa la bodega | `docs/MANUAL_USUARIO.md` |
| **Documentación técnica** (arquitectura, modelo de datos, reglas, instalación, variables, despliegue, solución de problemas) | Quien mantiene el sistema | `docs/DOCUMENTACION_TECNICA.md` |
| **Documentación de la API** (OpenAPI) | Quien integra o prueba la API | `/api/docs` y `/api/openapi.json` |
| **Colección de Postman** | Pruebas manuales de la API | `postman/Bodeguita-RA4.postman_collection.json` |
| **Comentarios JSDoc** en el código del servidor y `shared/` | Quien lee el código | `server/`, `shared/` |
| **README** | Primer contacto | `README.md` |

Pasos seguidos (Tema 14): guía de estilo (español, frases cortas, tablas), redacción del contenido, y revisión de legibilidad (imágenes de pantallas, lenguaje sencillo, enlaces internos).
Herramientas de IA usadas en la redacción del código y la documentación: `[confirmar y declarar según lo que indique el docente]`.

## 3. Pruebas de calidad

*Verifican el desempeño y que el sistema cumple los requisitos.* Se ejecutan con `npm test` (Node `--test`): **37 pruebas, 37 correctas**.

| Archivo | Tipo | Qué se verifica | Pruebas |
|---|---|---|---|
| `tests/api.test.js` | Funcionales e integración API + SQLite | Productos, ventas (Yape, Plin, tarjeta), compras de varios productos, ajustes, historial, transacción con reversión, errores, IA, documentación, token y bloqueo de login | 19 |
| `tests/calculos.test.js` | Unitarias | IGV, descuento, ganancia, margen, total de compra, reglas de pago | 8 |
| `tests/cliente.test.js` | Lógica del cliente | Validación de compra con varios productos, compras antiguas, montos | 6 |
| `tests/seguridad.test.js` | Seguridad | Token manipulado o vencido, hash de contraseña, archivos fuera de `dist/`, gzip, registro desactivado | 4 |
| `scripts/benchmark.js` | Rendimiento | Ver sección 1 (`npm run bench`) | — |

Requisitos del negocio comprobados: pagos Yape y Plin con elección, tarjeta con marca y tipo, compra con varios productos y proveedor, boletas numeradas, historial del producto, búsqueda de compras.

**Pruebas de aceptación sobre la aplicación desplegada** (completar al ejecutarlas):

| Prueba | Resultado esperado | Resultado obtenido |
|---|---|---|
| Abrir la URL pública | Aparece el inicio de sesión | [completar] |
| Venta con Plin + Visa crédito | Boleta B001-… con "Plin + Tarjeta Visa Crédito" | [completar] |
| Compra de 2 productos con proveedor | Boleta C001-…; el stock sube | [completar] |
| Historial de un producto | Muestra Alta, Compra y Venta con stock antes → después | [completar] |
| Buscar una compra por proveedor | Solo aparecen sus compras | [completar] |
| Abrir `/api/docs` | Se ve la documentación Swagger | [completar] |
| Celular (390 px) | Sin desplazamiento horizontal | [completar] |

*Limitación:* no hay pruebas automáticas de los componentes React; la interfaz se prueba manualmente.

## 4. Despliegue en la nube

*Alojar la aplicación en servidores remotos para acceder desde cualquier lugar (Tema 14).*

**Plataforma elegida: Render** (servicio web Node.js). Motivo: ejecuta el servidor tal como está y entrega el sitio y la API desde una sola URL. Comparación con las otras opciones del Tema 14:

| Plataforma | Encaje con Bodeguita | Cambio necesario |
|---|---|---|
| **Render** | Alto: servidor Node + SQLite | Ninguno (`render.yaml` incluido) |
| Firebase | Medio: hosting + Firestore + auth | Reescribir la capa de datos |
| Vercel | Medio: ideal para el front | Convertir la API en funciones serverless y cambiar de base de datos |

**Fases del despliegue moderno (Tema 14)**

```mermaid
flowchart LR
  A[git push a GitHub] --> B[CI: npm ci, npm test, npm run build]
  B --> C[Render: build y arranque]
  C --> D[Health check /api/salud]
  D --> E[Monitoreo: logs de Render]
```

**Pasos**
1. Subir el proyecto a GitHub: `[URL del repositorio]`.
2. Render → New → Blueprint → elegir el repositorio (usa `render.yaml`).
3. Variables: `NODE_VERSION=22`, `TOKEN_SECRET` (generado), `PERMITIR_REGISTRO=false`; opcional `OPENAI_API_KEY`.
4. Esperar el *health check* y abrir la URL pública: `[URL de la aplicación]`.
5. Cambiar la contraseña de `admin` y verificar con las pruebas de aceptación de la sección 3.

**Limitación importante:** en el plan gratuito el disco es temporal, así que la base `bodeguita.db` vuelve a los datos de prueba en cada reinicio o despliegue. Para producción real se necesita un disco persistente (plan de pago) o migrar la base a un servicio externo. El servicio gratuito también "se duerme" tras un tiempo sin uso y tarda en despertar. Condiciones de Render: `[verificar en su documentación vigente]`.

Capturas del panel de Render y de la aplicación en línea: Anexo 1 `[POR COMPLETAR]`.

## 5. Funcionalidad de la aplicación

| Módulo | Capacidades |
|---|---|
| **Acceso** | Registro (configurable), inicio de sesión con token, bloqueo tras 5 intentos fallidos |
| **Inicio** | Ventas del día, número de ventas, stock bajo, ganancia estimada, últimas ventas con boleta |
| **Productos** | Resumen e inventario valorizado, filtros por categoría y estado, barra y etiqueta de estado (Normal / Stock bajo / Agotado), alta, edición, eliminación, ajuste de stock con motivo, **historial por producto** |
| **Compras** | **Varios productos por compra**, proveedor y RUC, total en vivo, **boleta de compra** (C001-…), **búsqueda** por boleta/proveedor/RUC/producto y por fechas, estado de vencimiento |
| **Ventas** | Carrito, descuento, IGV incluido, pago combinado: efectivo, **Yape o Plin**, **tarjeta (Visa, Mastercard, American Express u otra; crédito o débito)**, vuelto, **boleta de venta** (B001-…), historial con "Ver boleta" |
| **Asistente IA** | Recomendaciones de reposición y chat (OpenAI opcional, con respaldo local) |
| **Boletas** | Vista imprimible / guardar PDF. Son comprobantes internos **sin valor tributario** |

Comportamiento ante acciones del usuario: los errores se muestran junto al campo y como aviso (por ejemplo, "Elige Yape o Plin", "Stock insuficiente: quedan 6 unidades"); si la sesión vence, vuelve al inicio de sesión.

## 6. Pruebas y depuración

*Identificar y corregir errores para garantizar el funcionamiento (Tema 13: perfilado y análisis).*

**Proceso:** reproducir → aislar con una prueba automática → corregir → volver a ejecutar `npm test` → registrar.

| N.º | Error encontrado | Cómo se detectó | Corrección |
|---|---|---|---|
| 1 | La consulta de unidades vendidas fallaba con `ambiguous column name: id` y las recomendaciones de IA respondían 500 | Falló la prueba "IA: recomendaciones y chat local" | Se renombró la columna agrupada (`producto`) |
| 2 | La ganancia de una venta ignoraba el descuento | Revisión de la fórmula al mover los cálculos a `shared/` | Se resta el descuento; se agregó prueba unitaria |
| 3 | `Date.now()` repetía ids al guardar varias líneas en el mismo milisegundo (compras con varios productos) | Análisis del diseño antes de implementar | Generador de ids creciente `nuevoId()` |
| 4 | El cliente enviaba el stock y los precios, que podían manipularse | Revisión de seguridad | El servidor lee los precios de la base y calcula los totales; el stock solo cambia en servicios transaccionales |
| 5 | Una compra con una línea inválida podía dejar el stock a medias | Prueba "si una línea falla no se guarda nada" | Operaciones dentro de `transaccion()` con `ROLLBACK` |

**Herramientas de depuración:** consola del navegador (F12), registros del servidor (`console.error`; en Render, la pestaña *Logs*), `/api/salud`, `/api/docs` y la colección de Postman.
**Errores encontrados en la prueba manual del equipo:** `[completar]`.

## 7. Conclusiones, limitaciones y anexos

**Conclusiones**
- La versión final cumple las evidencias del RA4: aplicación desplegada, manual de usuario y documentación técnica.
- Las mejoras de negocio (pagos Yape/Plin/tarjeta, compras de varios productos con proveedor, boletas e historial por producto) se apoyan en operaciones transaccionales del servidor.
- Las mediciones muestran mejoras claras en la búsqueda de usuarios y en el tamaño de las respuestas; la suma de ventas mejora la memoria, no el tiempo.

**Limitaciones conocidas**
- Persistencia en el plan gratuito de la nube (ver sección 4).
- No hay roles de usuario ni recuperación de contraseña.
- Las boletas no son comprobantes electrónicos de SUNAT.
- La llamada a OpenAI sigue sin probarse con una clave real.
- Sin pruebas automáticas de componentes React.

**Anexos**
- Anexo 1. Capturas de la aplicación desplegada, del panel de Render, de `/api/docs` y de las boletas. `[POR COMPLETAR]`
- Anexo 2. Repositorio GitHub del RA4: `[POR COMPLETAR]`
- Anexo 3. Organizador gráfico indicado por el docente. `[POR COMPLETAR]` (los diagramas de las secciones 1 y 4 pueden servir de base)
- Anexo 4. Cómo ejecutar: ver `docs/DOCUMENTACION_TECNICA.md`, sección 6.
