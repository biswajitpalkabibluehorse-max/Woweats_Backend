const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const customers = sequelize.define("customers", {
  id: {
    type: Sequelize.INTEGER(11),
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  otp: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  fullName: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  email: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  countryCode: {
    type: Sequelize.STRING(16),
    allowNull: true,
  },
  mobile: {
    type: Sequelize.STRING(128),
    allowNull: false,
    unique: true
  },
  image: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  dob: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  doa: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  gender: {
    type: Sequelize.ENUM("Male", "Female", "Other"),
    allowNull: true,
  },
  pushWebToken: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  pushAndroidToken: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  pushIosToken: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  visitCount: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  mloyalClosingBalance: {
    type: Sequelize.DECIMAL(10, 2),
    allowNull: true,
  },
  useNewLoyality: {
    type: Sequelize.ENUM("Yes", "No"),
    allowNull: true,
  },
  status: {
    type: Sequelize.ENUM("Yes", "No", "Blocked"),
    allowNull: true,
  },
  token: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  referralCode: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  referredBy: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
   razorpayCustomerId:{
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
    tableName: "customers",
    comment: "Customer Table",
  }
);

module.exports = customers;