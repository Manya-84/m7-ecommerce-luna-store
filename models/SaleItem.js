const { DataTypes, Model } = require('sequelize');

class SaleItem extends Model {}

function initSaleItem(sequelize) {
  SaleItem.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
      },
      quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
          min: 1,
          isInt: true
        }
      },
      unitPrice: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
          min: 0,
          isInt: true
        }
      },
      lineTotal: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
          min: 0,
          isInt: true
        }
      },
      titleSnapshot: {
        type: DataTypes.STRING,
        allowNull: false
      }
    },
    {
      sequelize,
      modelName: 'SaleItem',
      tableName: 'sale_items',
      timestamps: false
    }
  );

  return SaleItem;
}

module.exports = initSaleItem;