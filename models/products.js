const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const products = sequelize.define("products", {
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
  storeRefId: {
    type: Sequelize.STRING(50),
    allowNull: true
  },
  refId: {
    type: Sequelize.STRING(100),
    allowNull: true,
  },
  merchantRefId: {
    type: Sequelize.STRING(100),
    allowNull: true,
  },
  foodType: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  categoryRefId: {
    type: Sequelize.STRING(50),
    allowNull: true,
  },
  canonicalId: {
    type: Sequelize.STRING(50),
    allowNull: true,
  },
  imageUrl: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  upImageUrl: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  subCategoryRefId: {
    type: Sequelize.INTEGER(50),
    allowNull: true,
  },
  inStock: {
    type: Sequelize.BOOLEAN(1),
    allowNull: true,
  },
  sku: {
    type: Sequelize.STRING(64),
    allowNull: true,
  },
  title: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  headerTitle: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  slug: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  shortDescription: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  description: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  taxIds: {
    type: Sequelize.STRING(100),
    allowNull: true,
  },
  chargeIds: {
    type: Sequelize.STRING(100),
    allowNull: true,
  },
  price: {
    type: Sequelize.DECIMAL(10, 2),
    allowNull: true,
  },
  specialPrice: {
    type: Sequelize.DECIMAL(10, 2),
    allowNull: true,
  },
  specialPriceFrom: {
    type: Sequelize.DATE(),
    allowNull: true,
  },
  specialPriceTo: {
    type: Sequelize.DATE(),
    allowNull: true,
  },
  specialPriceFor: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  bestSellers: {
    type: Sequelize.ENUM("yes", "no"),
    allowNull: true,
    defaultValue: "no",
  },
  newArrivals: {
    type: Sequelize.ENUM("yes", "no"),
    allowNull: true,
    defaultValue: "no",
  },
  spicey: {
    type: Sequelize.ENUM("yes", "no"),
    allowNull: true,
    defaultValue: "no",
  },
  trending: {
    type: Sequelize.ENUM("yes", "no"),
    allowNull: true,
    defaultValue: "no",
  },
  featured: {
    type: Sequelize.ENUM("yes", "no"),
    allowNull: true,
    defaultValue: "no",
  },
  onSale: {
    type: Sequelize.ENUM("yes", "no"),
    allowNull: true,
    defaultValue: "no",
  },
  weight: {
    type: Sequelize.STRING(20),
    allowNull: true,
  },
  calories: {
    type: Sequelize.DECIMAL(10, 2),
    allowNull: true,
  },
  isConfigurable: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
    defaultValue: 0,
  },
  isAddon: {
    type: Sequelize.ENUM("yes", "no"),
    allowNull: true,
    defaultValue: "no",
  },
  type: {
    type: Sequelize.STRING(50),
    allowNull: true,
  },
  visibility: {
    type: Sequelize.ENUM("Not Visible Individually", "Catalog"),
    allowNull: true,
    defaultValue: "Catalog",
  },
  status: {
    type: Sequelize.ENUM("active", "inactive"),
    allowNull: true,
    defaultValue: "active",
  },
  inventory: {
    type: Sequelize.ENUM("alwaysInStock", "manageStock"),
    allowNull: true,
    defaultValue: "alwaysInStock",
  },
  sequence: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  vegOnly: {
    type: Sequelize.ENUM("yes", "no"),
    allowNull: true,
    defaultValue: "no",
  },
  couponDescription: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  tagOnMenu: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  tagChannels: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  tagOnMenuOfferBasedOn: {
    type: Sequelize.ENUM('dateWise', 'daysWise'),
    allowNull: true,
  },
  tagOnMenuOfferFrom: {
    type: Sequelize.DATE(),
    allowNull: true,
  },
  tagOnMenuOfferTo: {
    type: Sequelize.DATE(),
    allowNull: true,
  },
  tagOnMenuDays: {
    type: Sequelize.JSON,
    defaultValue: {
      sunday: false,
      monday: false,
      tuesday: false,
      wednesday: false,
      thursday: false,
      friday: false,
      saturday: false,
    },
    allowNull: true,
  },
  tagOnMenuStartTime: {
    type: Sequelize.TIME(),
    allowNull: true,
  },
  tagOnMenuEndTime: {
    type: Sequelize.TIME(),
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
    tableName: "products",
    comment: "Products Table",
  }
);


stores.hasMany(products, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

products.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});


module.exports = products;