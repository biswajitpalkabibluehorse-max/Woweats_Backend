const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const products = require("./products");
const services = require("./service");
const customers = require("./customers");

const favouriteProduct = sequelize.define("favouriteProduct", {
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
  productId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  customerId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  serviceId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  status: {
    type: Sequelize.ENUM("executed", "deleted"),
    allowNull: false,
    defaultValue:"executed",
  },
  createdAt: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  updatedAt: {
    type: Sequelize.DATE,
    allowNull: true,
  },
},
  {
    tableName: "favouriteProduct",
    comment: "Favourite Products Table",
  }
);

stores.hasMany(favouriteProduct, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

favouriteProduct.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

products.hasMany(favouriteProduct, {
  foreignKey: "productId",
  onDelete: "cascade",
});

favouriteProduct.belongsTo(products, {
  foreignKey: "productId",
  onDelete: "cascade",
});

services.hasMany(favouriteProduct, {
    foreignKey: "serviceId",
    onDelete: "cascade",
  });
  
favouriteProduct.belongsTo(services, {
  foreignKey: "serviceId",
  onDelete: "cascade",
});

customers.hasMany(favouriteProduct, {
    foreignKey: "customerId",
    onDelete: "cascade",
  });
  
favouriteProduct.belongsTo(customers, {
  foreignKey: "customerId",
  onDelete: "cascade",
});

module.exports = favouriteProduct;