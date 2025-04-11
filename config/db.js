const { Sequelize } = require("sequelize");
require("dotenv").config();

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_USER_PASSWORD,
  {
    host: process.env.DB_HOST,
    dialect: "postgres",
    storage: "./db.sqlite",
    logging: console.log,
  },
);

async function connect() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({force: true});
  } catch (err) {
    console.log(err);
  }
}

module.exports = {sequelize, connect};
