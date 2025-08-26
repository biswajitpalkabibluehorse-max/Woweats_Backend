const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const appOffer = sequelize.define("appOffer", {
  id: {
    type: Sequelize.INTEGER(11),
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  brandId: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  city: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  image: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  page: {
    type: Sequelize.ENUM("Home", "Menu","Checkout","Order"),
    allowNull: true,
  },
  userType: {
    type: Sequelize.ENUM("New", "Existing"),
    allowNull: true,
  },
  status: {
    type: Sequelize.ENUM("Yes", "No"),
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
    tableName: "appOffer",
    comment: "App Offer Table",
  }
);

module.exports = appOffer;