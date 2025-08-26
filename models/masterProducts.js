const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const client = require("./client")

const masterProducts = sequelize.define("masterProducts", {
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
  nextAvailableAt: {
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
  subCategoryRefId: {
    type: Sequelize.INTEGER(50),
    allowNull: true,
  },
  inStock: {
    type: Sequelize.BOOLEAN(1),
    allowNull: true,
  },
  sku: {
    type: Sequelize.STRING(255),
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
  gender: {
    type: Sequelize.ENUM("Women", "Men", "Kids", "Unisex"),
    allowNull: true,
    defaultValue: "Unisex",
  },
  fulfillmentModes: {
    type: Sequelize.STRING(150),
    allowNull: true,
  },
  countryOrigin: {
    type: Sequelize.INTEGER(11),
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
  searchKeywords: {
    type: Sequelize.STRING(255),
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
  storeRefId: {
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
  youtubeLink: {
    type: Sequelize.STRING(255),
    allowNull: true,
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
  metaImage: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  color: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  size: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  brandId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  type: {
    type: Sequelize.STRING(50),
    allowNull: true,
  },
  fromDate: {
    type: Sequelize.DATEONLY,
    allowNull: true,
  },
  fromTime: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  toDate: {
    type: Sequelize.DATEONLY,
    allowNull: true,
  },
  toTime: {
    type: Sequelize.STRING(128),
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
  noOfQtyForFreeShipping: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  shippingCost: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  productGst: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  hsnCode: {
    type: Sequelize.STRING(20),
    allowNull: true,
  },
  gtinNo: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  refundable: {
    type: Sequelize.ENUM("yes", "no"),
    allowNull: true,
    defaultValue: "yes",
  },
  refundPeriod: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  productUnit: {
    type: Sequelize.STRING(64),
    allowNull: true,
  },
  refundPolicy: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  catalogPrice: {
    type: Sequelize.DECIMAL(10, 2),
    allowNull: true,
  },
  catalogPriceFrom: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  catalogPriceTo: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  delivery: {
    type: Sequelize.STRING(255),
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
    tableName: "masterProducts",
    comment: "masterProducts Table",
  }
);

client.hasMany(masterProducts, {
  foreignKey: "clientId",
  onDelete: "cascade",
});

masterProducts.belongsTo(client, {
  foreignKey: "clientId",
  onDelete: "cascade",
});

module.exports = masterProducts;