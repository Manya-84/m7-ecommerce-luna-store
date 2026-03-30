const { DataTypes, Model } = require('sequelize');

class Product extends Model {}

function initProduct(sequelize) {
  Product.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
      },
      title: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          notEmpty: true,
          len: [2, 255]
        }
      },
      price: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
          min: 1,
          isInt: true
        }
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
        defaultValue: ''
      },
      category: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'electronics'
      },
      image: {
        type: DataTypes.TEXT,
        allowNull: false,
        defaultValue: ''
      },
      stock: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
          min: 0,
          isInt: true
        }
      }
    },
    {
      sequelize,
      modelName: 'Product',
      tableName: 'products',
      timestamps: false
    }
  );

  return Product;
}

module.exports = initProduct;