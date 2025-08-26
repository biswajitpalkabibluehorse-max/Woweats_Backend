const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const eventOrganizer = sequelize.define("eventOrganizer", {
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
    email: {
      type: Sequelize.STRING(128),
      allowNull: true,
    },
    mobile: {
      type: Sequelize.STRING(15),
      allowNull: true
    },
    image: {
      type: Sequelize.STRING(255),
      allowNull: true
    },
    password: {
      type: Sequelize.TEXT(),
      allowNull: true,
    },
    status: {
      type: Sequelize.ENUM("approved", "unapproved", "rejected"),
      allowNull: true,
      defaultValue: "unapproved",
    },
    isActive: {
      type: Sequelize.ENUM("Yes", "No"),
      allowNull: true,
      defaultValue: "Yes",
    },
    userType: {
        type: Sequelize.STRING(128),
        allowNull: true,
    },
    remark: {
      type: Sequelize.TEXT(),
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
      tableName: "eventOrganizer",
      comment: "EventOrganizer Table",
    }
  );

  stores.hasMany(eventOrganizer, {
    foreignKey: "storeId",
    onDelete: "cascade",
  });
  
  eventOrganizer.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
  });

  module.exports = eventOrganizer;