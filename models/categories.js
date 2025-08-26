const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const categories = sequelize.define("categories", {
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
  parentCategoryId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  position: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  refId: {
    type: Sequelize.STRING(50),
    allowNull: true,
  },
  imageUrl: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  title: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  slug: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  url: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  description: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  image: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  includeInHome: {
    type: Sequelize.ENUM("yes", "no"),
    allowNull: true,
    defaultValue: "no",
  },
  includeInMenu: {
    type: Sequelize.ENUM("yes", "no"),
    allowNull: true,
    defaultValue: "no",
  },
  includeInFooter: {
    type: Sequelize.ENUM("yes", "no"),
    allowNull: true,
    defaultValue: "no",
  },
  metaTitle: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  metaKey: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  metaDescription: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  couponDescription: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  metaImage: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  status: {
    type: Sequelize.ENUM("Yes", "No", "Archive"),
    allowNull: true,
    defaultValue: "Yes",
  },
  featured: {
    type: Sequelize.ENUM("yes", "no"),
    allowNull: true,
    defaultValue: "yes",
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
    tableName: "categories",
    comment: "Categories Table",
  }
);

stores.hasMany(categories)

stores.hasMany(categories, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

categories.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});


module.exports = categories;