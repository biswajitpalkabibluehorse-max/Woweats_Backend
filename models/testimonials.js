const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const testimonials = sequelize.define("testimonials", {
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
      type: Sequelize.STRING(255),
      allowNull: true,
    },
    image: {
      type: Sequelize.STRING(255),
      allowNull: true,
    },
    company: {
      type: Sequelize.STRING(255),
      allowNull: true,
    },
    designation: {
      type: Sequelize.STRING(255),
      allowNull: true
    },
    description: {
      type: Sequelize.TEXT(),
      allowNull: true
    },
    facebook: {
      type: Sequelize.STRING(255),
      allowNull: true
    },
    twitter: {
      type: Sequelize.STRING(255),
      allowNull: true
    },
    linkedin: {
      type: Sequelize.STRING(255),
      allowNull: true
    },
    instagram: {
      type: Sequelize.STRING(255),
      allowNull: true
    },
    youtube: {
      type: Sequelize.STRING(255),
      allowNull: true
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
      tableName: "testimonials",
      comment: "Testimonials Table",
    }
  );

  stores.hasMany(testimonials, {
    foreignKey: "storeId",
    onDelete: "cascade",
  });
  
  testimonials.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
  });
  module.exports = testimonials;