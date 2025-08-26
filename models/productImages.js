const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const products = require("./products");

const productImages = sequelize.define("productImages", {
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
  file: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  url: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  imageTitle: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  isPrimary: {
    type: Sequelize.ENUM("Yes", "No"),
    allowNull: true,
    defaultValue: "No",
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
    tableName: "productImages",
    comment: "Product Images Table",
  }
);


stores.hasMany(productImages, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

productImages.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});


products.hasMany(productImages, {
  foreignKey: "productId",
  onDelete: "cascade",
});

productImages.belongsTo(products, {
  foreignKey: "productId",
  onDelete: "cascade",
});


module.exports = productImages;