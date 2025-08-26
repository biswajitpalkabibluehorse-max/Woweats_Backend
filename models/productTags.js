const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const products = require("./products");
const tags = require("./tags");

const productTags = sequelize.define("productTags", {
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
  tagId: {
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
    tableName: "productTags",
    comment: "Products Tags Table",
  }
);

stores.hasMany(productTags, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

productTags.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

products.hasMany(productTags, {
  foreignKey: "productId",
  onDelete: "cascade",
});

productTags.belongsTo(products, {
  foreignKey: "productId",
  onDelete: "cascade",
});

tags.hasMany(productTags, {
  foreignKey: "tagId",
  onDelete: "cascade",
});

productTags.belongsTo(tags, {
  foreignKey: "tagId",
  onDelete: "cascade",
});


module.exports = productTags;