const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const category = require("./categories");
const product = require("./products");

const homePageOffer = sequelize.define("homePageOffer", {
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
  brandIds: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  channels: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  type: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  sequence: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  title: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  categoryIds: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  productIds: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  description: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  link: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  image: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  coverImage: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  mobileImage: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  tabImage: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  status: {
    type: Sequelize.ENUM("Yes", "No"),
    allowNull: true,
    defaultValue: "Yes",
  },
  allDays: {
    type: Sequelize.ENUM("yes", "no"),
    allowNull: true,
    defaultValue: "no", 
  },
  timer: {
    type: Sequelize.ENUM("yes", "no"),
    allowNull: true,
    defaultValue: "no", 
  },
  startDate: {
    type: Sequelize.DATEONLY(),
    allowNull: true, 
  },
  endDate: {
    type: Sequelize.DATEONLY(),
    allowNull: true, 
  },
  startTime: {
    type: Sequelize.TIME(),
    allowNull: true, 
  },
  endTime: {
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
    tableName: "homePageOffer",
    comment: "homePageOffer Table",
  }
);

stores.hasMany(homePageOffer, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

homePageOffer.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

module.exports = homePageOffer;