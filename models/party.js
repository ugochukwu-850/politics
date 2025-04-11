const { Sequelize, DataTypes, Model } = require('sequelize');
const { sequelize } = require("../config/db.js");

class Party extends Model {}

Party.init(
  {
    id: {
         type: DataTypes.INTEGER,
         autoIncrement: true,
         primaryKey: true,
       },
    partyName: {
      type: DataTypes.STRING,
      unique: true,
      allowNull: false,
            },
    acronym: {
      type: DataTypes.STRING,
      unique: true,
      allowNull: false
    },
    slogan: {
      type: DataTypes.STRING,
      allowNull: false,
    }
  },
  {
    sequelize,
    modelName: 'Party',
  },
);


module.exports = Party;