const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const country = sequelize.define("country", {
  id: {
    type: Sequelize.INTEGER(11),
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  storeId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  name: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  sequence: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  status: {
    type: Sequelize.ENUM("active", "inactive"),
    allowNull: true,
    defaultValue: "active",
  },
  createdBy: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  createdAt: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  updatedBy: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  updatedAt: {
    type: Sequelize.DATE,
    allowNull: true,
  },
},
  {
    tableName: "country",
    comment: "country Table",
  }
);

stores.hasMany(country)

stores.hasMany(country, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

country.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});


module.exports = country;