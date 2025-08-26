const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const banner = sequelize.define("banner", {
  id: {
    type: Sequelize.INTEGER(11),
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  title: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  brandIds: {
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
  shortDescription: {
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
  mobileBannerImage: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  tabBannerImage: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  type: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  sequence: {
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
    tableName: "banner",
    comment: "Banner Table",
  }
);

module.exports = banner;