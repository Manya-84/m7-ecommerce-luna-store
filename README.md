# Luna Store - Entrega Modulo 7

Entrega del Modulo 7 del proyecto e-commerce.

## Datos de la entrega

- Autor/a: Fabian Umaña
- Nombre del repositorio: m7-ecommerce-luna-store
- Rama principal: main
- Repositorio GitHub: https://github.com/Manya-84/m7-ecommerce-luna-store

## Objetivo del proyecto

Implementar un servidor que:

- gestione productos y ventas mediante API REST,
- use PostgreSQL como persistencia principal,
- utilice Sequelize como ORM sobre `pg`,
- registre ventas con transacciones SQL,
- actualice inventario luego de la compra,
- y devuelva códigos HTTP según cada caso.

## Estructura

```
m7_cierre_ecommerce/
├── .env.example
├── config/
│   └── database.js
├── index.html
├── producto.html
├── css/styles.css
├── js/app.js
├── models/
│   ├── index.js
│   ├── Product.js
│   ├── Sale.js
│   └── SaleItem.js
├── server.js
├── package.json
├── package-lock.json
├── data/
│   ├── productos.json
│   └── ventas.json
├── sql/
│   └── schema.sql
├── DOCUMENTACION.md
└── README.md
```

## Tecnologías

- Frontend: HTML5, CSS3, Bootstrap 5, JavaScript
- Backend: Node.js, Express
- Persistencia: PostgreSQL
- ORM: Sequelize
- Driver PostgreSQL: `pg`
- Archivos de datos auxiliares: `data/productos.json` se usa como semilla inicial del catalogo

## Instalación y ejecución

1. Crear una base de datos PostgreSQL, por ejemplo `luna_store_m7`.

2. Crear archivo `.env` a partir de `.env.example` y completar credenciales locales.

3. Instalar dependencias:

   ```bash
   npm install
   ```

4. Iniciar servidor:

   ```bash
   npm start
   ```

5. Abrir en navegador:

   ```
   http://localhost:3000
   ```

Al iniciar por primera vez, el servidor sincroniza las tablas con Sequelize y si la base está vacía carga como semilla el catálogo de `data/productos.json`.

## API REST implementada

### Cliente

- `GET /` → entrega la aplicación cliente (`index.html`).

### Productos

- `GET /productos` → lista productos con stock.
- `POST /producto` → crea producto nuevo en PostgreSQL.
- `POST /productos` → alias para crear producto.
- `PUT /producto` → modifica producto registrado.
- `DELETE /producto` → elimina producto por `id`.

### Ventas

- `POST /venta` → registra una venta nueva usando transaccion SQL y descuenta inventario.
- `GET /ventas` → devuelve ventas almacenadas con sus items.

## Flujo de compra implementado

1. Usuario agrega productos al carrito.
2. `Comprar ahora` ejecuta `POST /venta` con los items y el código de descuento.
3. El backend bloquea y valida productos dentro de una transaccion.
4. El servidor recalcula montos, descuenta stock y persiste venta e items en PostgreSQL.
5. Se refrescan catálogo y tabla de ventas en la vista principal.

## Códigos HTTP utilizados

- `200 OK`: lecturas y actualizaciones correctas.
- `201 Created`: creación de producto o venta.
- `400 Bad Request`: datos inválidos o venta sin ítems pendientes.
- `404 Not Found`: producto o ruta inexistente.
- `409 Conflict`: stock insuficiente o eliminación no permitida.
- `500 Internal Server Error`: error inesperado de servidor/archivo.

## Requerimientos de evaluación cubiertos

1. **Paquete `pg`**: conexión real a PostgreSQL a través de Sequelize.
2. **Transacciones SQL**: registro de ventas con `sequelize.transaction`.
3. **API RESTful**: rutas `GET`, `POST`, `PUT` y `DELETE` para productos y ventas.
4. **Manejo de errores**: validaciones, errores HTTP y captura de errores de Sequelize.
5. **Status HTTP**: respuestas correctas según validación, existencia, conflicto o error interno.
6. **ORM Sequelize**: modelos `Product`, `Sale` y `SaleItem`.
7. **Vistas**: catálogo, carrito, administración de productos y listado de ventas.

## Persistencia

- La persistencia vigente del proyecto ocurre en PostgreSQL.
- `data/productos.json` se utiliza como semilla inicial cuando la base de datos esta vacia.
