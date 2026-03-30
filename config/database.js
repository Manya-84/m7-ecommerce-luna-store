require('dotenv').config();

const { Sequelize } = require('sequelize');

const databaseName = String(process.env.DB_NAME || 'luna_store_m7');
const databaseUser = String(process.env.DB_USER || 'postgres');
const databasePassword = process.env.DB_PASSWORD;
const databaseHost = String(process.env.DB_HOST || 'localhost');
const databasePort = Number(process.env.DB_PORT || 5432);

if (typeof databasePassword !== 'string' || databasePassword.length === 0) {
  throw new Error(
    'Falta la variable DB_PASSWORD. Crea un archivo .env basado en .env.example con tus credenciales locales de PostgreSQL.'
  );
}

const sequelize = new Sequelize(
  databaseName,
  databaseUser,
  databasePassword,
  {
    host: databaseHost,
    port: databasePort,
    dialect: 'postgres',
    logging: process.env.DB_LOG_SQL === 'true' ? console.log : false,
    define: {
      freezeTableName: true
    }
  }
);

module.exports = sequelize;