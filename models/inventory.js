const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const products = require("./products");

const inventory = sequelize.define("inventory", {
  productId: {
    type: Sequelize.INTEGER(11),
    allowNull: true
  },
  storeId: {
    type: Sequelize.INTEGER(11),
    allowNull: true
  },
  saleBuy: {
    type: Sequelize.STRING(255),
    allowNull: true
  },
  stock: {
    type: Sequelize.STRING(255),
    allowNull: true
  },
  status: {
    type: Sequelize.ENUM("Yes", "No"),
    allowNull: false,
    defaultValue: 'Yes'
  },
  remarks: {
    type: Sequelize.STRING(255),
    allowNull: true
  },
  createdBy: {
    type: Sequelize.INTEGER(11),
    allowNull: true
  },
  updatedBy: {
    type: Sequelize.INTEGER(11),
    allowNull: true
  },
  createdAt: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  updatedAt: {
    type: Sequelize.DATE,
    allowNull: true,
  }
}, {
  tableName: 'inventory'
});

stores.hasMany(inventory)

stores.hasMany(inventory, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

inventory.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

products.hasMany(inventory)

products.hasMany(inventory, {
  foreignKey: "productId",
  onDelete: "cascade",
});

inventory.belongsTo(products, {
  foreignKey: "productId",
  onDelete: "cascade",
});


module.exports = inventory;
