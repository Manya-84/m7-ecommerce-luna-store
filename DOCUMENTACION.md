# Documentacion tecnica - Luna Store (Modulo 7)

## 1) Backend

El backend esta implementado en `server.js` con Express, PostgreSQL y Sequelize.

### Persistencia

- Base de datos PostgreSQL: persistencia principal.
- `models/Product.js`: tabla `products`.
- `models/Sale.js`: tabla `sales`.
- `models/SaleItem.js`: tabla `sale_items`.
- `data/productos.json`: semilla inicial del catalogo cuando la BD esta vacia.

Se usa `pg` como driver y Sequelize como ORM.

## 2) Rutas REST

### GET /

Entrega la aplicación cliente principal.

**Respuesta**
- `200 OK` con `index.html`.

---

### GET /productos

Devuelve todos los productos registrados con su inventario.

**Respuesta**
- `200 OK` con arreglo JSON.
- `500 Internal Server Error` si falla la consulta.

---

### POST /producto
### POST /productos

Registra un nuevo producto.

**Body ejemplo**

```json
{
  "title": "Teclado Mecánico",
  "price": 32990,
  "description": "Switches red",
  "category": "electronics",
  "image": "https://...",
  "stock": 10
}
```

**Respuesta**
- `201 Created` con el producto creado.
- `400 Bad Request` si faltan datos o son inválidos.
- `500 Internal Server Error` en error inesperado.

---

### PUT /producto

Actualiza un producto existente.

**Body ejemplo**

```json
{
  "id": 1,
  "title": "Auriculares Inalámbricos LunaSound",
  "price": 39990,
  "description": "Actualizado",
  "category": "electronics",
  "image": "https://...",
  "stock": 8
}
```

**Respuesta**
- `200 OK` producto actualizado.
- `400 Bad Request` datos inválidos.
- `404 Not Found` producto no existe.
- `500 Internal Server Error` error no controlado.

---

### DELETE /producto

Elimina un producto por `id` (query o body).

**Ejemplo**
- `DELETE /producto?id=3`

**Respuesta**
- `200 OK` con producto eliminado.
- `400 Bad Request` id inválido.
- `404 Not Found` id no existente.
- `409 Conflict` si el producto ya tiene ventas asociadas.
- `500 Internal Server Error` error inesperado.

---

### POST /venta

Registra una venta en PostgreSQL usando una transaccion SQL.

- El frontend envia `items[]` y `discountCode` en JSON.
- Por compatibilidad, el backend tambien acepta `x-cart-items` y `x-discount-code`.
- El servidor valida stock disponible, recalcula subtotal, descuento, envio y total, actualiza inventario y registra la venta junto a sus items.
- Todo ocurre dentro de `sequelize.transaction`, por lo que si una parte falla se revierte la operacion completa.

**Respuesta**
- `201 Created` con venta registrada.
- `400 Bad Request` si el payload o el carrito son invalidos.
- `404 Not Found` si uno de los productos no existe.
- `409 Conflict` si el stock no alcanza.
- `500 Internal Server Error` si falla la transaccion.

---

### GET /ventas

Devuelve todas las ventas almacenadas.

**Respuesta**
- `200 OK` con arreglo de ventas.
- `500 Internal Server Error` si falla lectura.

## 3) Flujo frontend-backend

1. Frontend solicita `GET /productos` y renderiza catálogo.
2. Usuario agrega productos al carrito.
3. Al presionar `Comprar ahora`:
  - se envian items y descuento en JSON,
  - se ejecuta `POST /venta`,
  - el backend valida stock y descuenta inventario dentro de una transaccion,
  - se vacia carrito y se refrescan catalogo y ventas.

4. En la seccion de administracion se pueden crear, actualizar o eliminar productos mediante la API.

## 4) Manejo de errores

- Validaciones de campos (`price`, `stock`, `title`, `id`).
- Middleware de errores para `SyntaxError`, `ValidationError` de Sequelize y errores HTTP propios.
- Mensajes de error JSON consistentes.
- Códigos HTTP acordes al tipo de falla.

## 5) Estructura SQL

En `sql/schema.sql` se incluye la estructura de referencia de tablas:

- `products`
- `sales`
- `sale_items`

## 6) Evidencia de actualizacion de inventario

Despues de una compra:

- `products.stock` disminuye por cada producto vendido.
- `sales` agrega la cabecera de la venta.
- `sale_items` agrega el detalle transaccional.
