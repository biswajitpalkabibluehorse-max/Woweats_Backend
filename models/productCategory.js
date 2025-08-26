const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const products = require("./products");
const categories = require("./categories");

const productCategory = sequelize.define("productCategory", {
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
  categoryId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  productId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  parentCategoryId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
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
    tableName: "productCategory",
    comment: "Product Category Table",
  }
);

stores.hasMany(productCategory)

stores.hasMany(productCategory, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

productCategory.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

products.hasMany(productCategory)

products.hasMany(productCategory, {
  foreignKey: "productId",
  onDelete: "cascade",
});

productCategory.belongsTo(products, {
  foreignKey: "productId",
  onDelete: "cascade",
});

categories.hasMany(productCategory)

categories.hasMany(productCategory, {
  foreignKey: "categoryId",
  onDelete: "cascade",
});

productCategory.belongsTo(categories, {
  foreignKey: "categoryId",
  onDelete: "cascade",
});


module.exports = productCategory;