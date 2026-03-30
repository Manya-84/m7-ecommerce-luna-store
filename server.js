const express = require('express');
const path = require('path');
const { ValidationError } = require('sequelize');

const { Product, Sale, SaleItem, sequelize, initializeDatabase } = require('./models');

const app = express();
const PORT = Number(process.env.PORT || 3000);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

app.use(express.json());
app.use(express.static(__dirname));

function sanitizeProductInput(input) {
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const image = typeof input.image === 'string' ? input.image.trim() : '';
  const description = typeof input.description === 'string' ? input.description.trim() : '';
  const category = typeof input.category === 'string' ? input.category.trim() : '';

  const price = Number(input.price);
  const stock = Number(input.stock);

  if (!title) throw new HttpError(400, 'El campo title es obligatorio.');
  if (!Number.isInteger(price) || price <= 0) {
    throw new HttpError(400, 'El campo price debe ser un entero mayor a 0.');
  }
  if (!Number.isInteger(stock) || stock < 0) {
    throw new HttpError(400, 'El campo stock debe ser un entero mayor o igual a 0.');
  }

  return {
    title,
    price,
    description,
    category: category || 'electronics',
    image,
    stock
  };
}

function parseSaleInput(req) {
  const rawItems = Array.isArray(req.body?.items) ? req.body.items : null;
  let parsedItems = rawItems;

  if (!parsedItems) {
    const itemsHeader = req.header('x-cart-items');

    if (!itemsHeader) {
      throw new HttpError(400, 'Debe enviar los productos de la venta en el body o en x-cart-items.');
    }

    try {
      parsedItems = JSON.parse(decodeURIComponent(itemsHeader));
    } catch (error) {
      throw new HttpError(400, 'El header x-cart-items no contiene un JSON valido.');
    }
  }

  if (!Array.isArray(parsedItems) || parsedItems.length === 0) {
    throw new HttpError(400, 'La venta debe incluir al menos un producto.');
  }

  const normalizedItems = parsedItems.map((item) => ({
    id: Number(item?.id),
    quantity: Number(item?.quantity)
  }));

  if (
    normalizedItems.some(
      (item) => !Number.isInteger(item.id) || item.id <= 0 || !Number.isInteger(item.quantity) || item.quantity <= 0
    )
  ) {
    throw new HttpError(400, 'Los productos enviados para la venta no son validos.');
  }

  return {
    items: normalizedItems.reduce((accumulator, item) => {
      const existingItem = accumulator.find((entry) => entry.id === item.id);

      if (existingItem) {
        existingItem.quantity += item.quantity;
      } else {
        accumulator.push({ ...item });
      }

      return accumulator;
    }, []),
    discountCode: (req.body?.discountCode || req.header('x-discount-code') || '').trim().toUpperCase()
  };
}

function calculateSaleTotals(subtotal, discountCode) {
  const shippingBase = 3990;
  let shipping = shippingBase;
  let discount = 0;

  if (discountCode === 'PROMO10' && subtotal >= 30000) {
    discount = Math.round(Math.min(subtotal * 0.1, 50000));
  }

  if (discountCode === 'ENVIOGRATIS' && subtotal >= 25000) {
    shipping = 0;
    discount = shippingBase;
  }

  return {
    subtotal,
    shipping,
    discount,
    total: subtotal + shipping - discount,
    discountCode: discountCode || null
  };
}

app.get('/productos', asyncHandler(async (req, res) => {
  const productos = await Product.findAll({ order: [['id', 'ASC']] });
  return res.status(200).json(productos);
}));

app.post(['/productos', '/producto'], asyncHandler(async (req, res) => {
  const nuevoProducto = sanitizeProductInput(req.body || {});
  const producto = await Product.create(nuevoProducto);
  return res.status(201).json({ message: 'Producto registrado correctamente.', product: producto });
}));

app.put('/producto', asyncHandler(async (req, res) => {
  const productId = Number(req.body?.id ?? req.query?.id);

  if (!Number.isInteger(productId) || productId <= 0) {
    throw new HttpError(400, 'Debe enviar un id de producto valido.');
  }

  const producto = await Product.findByPk(productId);

  if (!producto) {
    throw new HttpError(404, `No existe producto con id ${productId}.`);
  }

  const data = sanitizeProductInput({ ...producto.toJSON(), ...req.body, id: productId });
  await producto.update(data);

  return res.status(200).json({ message: 'Producto actualizado correctamente.', product: producto });
}));

app.delete('/producto', asyncHandler(async (req, res) => {
  const productId = Number(req.body?.id ?? req.query?.id);

  if (!Number.isInteger(productId) || productId <= 0) {
    throw new HttpError(400, 'Debe enviar un id de producto valido.');
  }

  const producto = await Product.findByPk(productId);

  if (!producto) {
    throw new HttpError(404, `No existe producto con id ${productId}.`);
  }

  const itemsCount = await SaleItem.count({ where: { productId } });
  if (itemsCount > 0) {
    throw new HttpError(409, 'No se puede eliminar un producto que ya posee ventas asociadas.');
  }

  await producto.destroy();
  return res.status(200).json({ message: 'Producto eliminado correctamente.', product: producto });
}));

app.post('/venta', asyncHandler(async (req, res) => {
  const saleInput = parseSaleInput(req);

  const sale = await sequelize.transaction(async (transaction) => {
    const productIds = saleInput.items.map((item) => item.id);
    const productos = await Product.findAll({
      where: { id: productIds },
      order: [['id', 'ASC']],
      transaction,
      lock: transaction.LOCK.UPDATE
    });

    if (productos.length !== productIds.length) {
      const encontrados = new Set(productos.map((producto) => producto.id));
      const faltante = productIds.find((id) => !encontrados.has(id));
      throw new HttpError(404, `No existe producto con id ${faltante}.`);
    }

    const saleItems = [];

    for (const cartItem of saleInput.items) {
      const producto = productos.find((item) => item.id === cartItem.id);

      if (!producto) {
        throw new HttpError(404, `No existe producto con id ${cartItem.id}.`);
      }

      if (producto.stock < cartItem.quantity) {
        throw new HttpError(409, `Stock insuficiente para ${producto.title}.`);
      }

      producto.stock -= cartItem.quantity;
      await producto.save({ transaction });

      saleItems.push({
        productId: producto.id,
        quantity: cartItem.quantity,
        unitPrice: producto.price,
        lineTotal: producto.price * cartItem.quantity,
        titleSnapshot: producto.title
      });
    }

    const subtotal = saleItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const totals = calculateSaleTotals(subtotal, saleInput.discountCode);

    const nuevaVenta = await Sale.create(totals, { transaction });

    await SaleItem.bulkCreate(
      saleItems.map((item) => ({
        ...item,
        saleId: nuevaVenta.id
      })),
      { transaction }
    );

    return Sale.findByPk(nuevaVenta.id, {
      include: [{ model: SaleItem, as: 'items' }],
      transaction
    });
  });

  return res.status(201).json({ message: 'Venta registrada correctamente.', sale });
}));

app.get('/ventas', asyncHandler(async (req, res) => {
  const ventas = await Sale.findAll({
    include: [{ model: SaleItem, as: 'items' }],
    order: [['createdAt', 'DESC']]
  });

  return res.status(200).json(ventas);
}));

app.get('/', (req, res) => {
  return res.status(200).sendFile(path.join(__dirname, 'index.html'));
});

app.use((req, res) => {
  return res.status(404).json({ error: 'Ruta no encontrada.' });
});

app.use((error, req, res, next) => {
  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ error: 'El cuerpo JSON de la solicitud es invalido.' });
  }

  if (error instanceof ValidationError) {
    return res.status(400).json({ error: error.errors[0]?.message || 'La solicitud contiene datos invalidos.' });
  }

  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }

  console.error('Error no controlado:', error);
  return res.status(500).json({ error: 'Ocurrio un error interno en el servidor.' });
});

async function startServer() {
  try {
    await initializeDatabase();
    app.listen(PORT, () => {
      console.log(`Servidor iniciado en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('No fue posible iniciar el servidor ni conectar con PostgreSQL.', error.message);
    process.exit(1);
  }
}

startServer();
