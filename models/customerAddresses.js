const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const customerAddresses = sequelize.define("customerAddresses", {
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
  customerId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  isPrimary: {
    type: Sequelize.ENUM("Yes", "No"),
    allowNull: true,
  },
  label: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  prefix: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  firstName: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  middleName: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  lastName: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  fullName: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  mobile: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  addressType: {
    type: Sequelize.ENUM("Home", "Work", "Other"),
    allowNull: true,
  },
  address: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  address1: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  gstn: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  locality: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  landmark: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  city: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  state: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  pin: {
    type: Sequelize.STRING(20),
    allowNull: true,
  },
  country: {
    type: Sequelize.STRING(50),
    allowNull: true,
  },
  company: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  isBoth: {
    type: Sequelize.ENUM("Yes", "No"),
    allowNull: true,
  },
  type: {
    type: Sequelize.ENUM("shipping", "billing", "both"),
    allowNull: true,
    defaultValue: "shipping",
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
    tableName: "customerAddresses",
    comment: "customerAddresses Table",
  }
);

module.exports = customerAddresses;