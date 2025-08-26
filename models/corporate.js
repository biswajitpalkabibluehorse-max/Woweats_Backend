const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const corporate = sequelize.define("corporate", {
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
    name: {
      type: Sequelize.STRING(255),
      allowNull: true,
    },
    corpCode: {
      type: Sequelize.STRING(128),
      allowNull: true,
    },
    galfCoin: {
      type: Sequelize.STRING(128),
      allowNull: true,
    },
    image: {
      type: Sequelize.STRING(255),
      allowNull: true
    },
    startDate: {
        type: Sequelize.DATE,
        allowNull: true,
    },
    endDate: {
        type: Sequelize.DATE,
        allowNull: true,
    },
    numberOfUser: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    status: {
      type: Sequelize.ENUM("Yes", "No"),
      allowNull: true,
      defaultValue: "Yes",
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
      tableName: "corporate",
      comment: "Corporate Table",
    }
  );

  stores.hasMany(corporate, {
    foreignKey: "storeId",
    onDelete: "cascade",
  });
  
  corporate.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
  });
  module.exports = corporate;