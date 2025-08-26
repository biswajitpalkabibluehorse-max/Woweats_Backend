const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const masterCategories = require("./masterCategories");
const masterProducts = require("./masterProducts");
const client = require("./client");

const masterProductCategory = sequelize.define("masterProductCategory", {
  id: {
    type: Sequelize.INTEGER(11),
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  clientId: {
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
    tableName: "masterProductCategory",
    comment: "Product Category Table",
  }
);

masterProducts.hasMany(masterProductCategory)

masterProducts.hasMany(masterProductCategory, {
  foreignKey: "productId",
  onDelete: "cascade",
});

masterProductCategory.belongsTo(masterProducts, {
  foreignKey: "productId",
  onDelete: "cascade",
});

masterCategories.hasMany(masterProductCategory)

masterCategories.hasMany(masterProductCategory, {
  foreignKey: "categoryId",
  onDelete: "cascade",
});

masterProductCategory.belongsTo(masterCategories, {
  foreignKey: "categoryId",
  onDelete: "cascade",
});

client.hasMany(masterProductCategory, {
  foreignKey: "clientId",
  onDelete: "cascade",
});

masterProductCategory.belongsTo(client, {
  foreignKey: "clientId",
  onDelete: "cascade",
});


module.exports = masterProductCategory;