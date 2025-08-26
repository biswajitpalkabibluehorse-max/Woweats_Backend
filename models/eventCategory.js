const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const eventCategory = sequelize.define("eventCategory", {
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
    title: {
      type: Sequelize.STRING(128),
      allowNull: true,
    },
    bannerImage: {
      type: Sequelize.STRING(128),
      allowNull: true,
    },
    status: {
      type: Sequelize.ENUM("active", "inactive", "archive"),
      allowNull: true,
      defaultValue: "inactive",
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
      tableName: "eventCategory",
      comment: "Event Category Table",
    }
  );

  module.exports = eventCategory;