const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const appLoader = sequelize.define("appLoader", {
  id: {
    type: Sequelize.INTEGER(11),
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  image: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  duration: {
    type: Sequelize.DECIMAL(10, 2),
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
    tableName: "appLoader",
    comment: "App Loader Table",
  }
);

module.exports = appLoader;