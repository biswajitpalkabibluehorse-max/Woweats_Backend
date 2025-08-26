const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const products = require("./products");

const relatedProduct = sequelize.define("relatedProduct", {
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
  selectedProductId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  type: {
    type: Sequelize.STRING(128),
    allowNull: true,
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
    tableName: "relatedProduct",
    comment: "Related Products Table",
  }
);

stores.hasMany(relatedProduct, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

relatedProduct.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

products.hasMany(relatedProduct, {
  foreignKey: "productId",
  onDelete: "cascade",
});

relatedProduct.belongsTo(products, {
  foreignKey: "productId",
  onDelete: "cascade",
});


module.exports = relatedProduct;