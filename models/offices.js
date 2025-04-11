const { Sequelize, DataTypes, Model } = require("sequelize");
const {sequelize} = require("../config/db.js");

class Office extends Model {}



Office.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    currentHolder: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: "Office",
  },
);

module.exports = Office;
