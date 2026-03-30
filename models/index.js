const fs = require('fs/promises');
const path = require('path');

const sequelize = require('../config/database');
const initProduct = require('./Product');
const initSale = require('./Sale');
const initSaleItem = require('./SaleItem');

const Product = initProduct(sequelize);
const Sale = initSale(sequelize);
const SaleItem = initSaleItem(sequelize);

Sale.hasMany(SaleItem, {
  foreignKey: 'saleId',
  as: 'items',
  onDelete: 'CASCADE'
});
SaleItem.belongsTo(Sale, {
  foreignKey: 'saleId',
  as: 'sale'
});

Product.hasMany(SaleItem, {
  foreignKey: 'productId',
  as: 'saleItems'
});
SaleItem.belongsTo(Product, {
  foreignKey: 'productId',
  as: 'product'
});

async function loadSeedProducts() {
  const filePath = path.join(__dirname, '..', 'data', 'productos.json');

  try {
    const content = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

async function alignProductSequence() {
  await sequelize.query(`
    SELECT setval(
      pg_get_serial_sequence('products', 'id'),
      COALESCE((SELECT MAX(id) FROM products), 1),
      (SELECT COUNT(*) > 0 FROM products)
    );
  `);
}

async function initializeDatabase() {
  await sequelize.authenticate();
  await sequelize.sync();

  const totalProducts = await Product.count();
  if (totalProducts === 0) {
    const products = await loadSeedProducts();
    if (products.length > 0) {
      await Product.bulkCreate(products.map(({ id, ...product }) => product));
    }
  }

  await alignProductSequence();
}

module.exports = {
  sequelize,
  Product,
  Sale,
  SaleItem,
  initializeDatabase
};