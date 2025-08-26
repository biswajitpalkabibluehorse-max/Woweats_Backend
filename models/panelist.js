const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const panelist = sequelize.define("panelist", {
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
  address: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  description: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  refundPolicy: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  aboutPanelist: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  password: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  image: {
    type: Sequelize.STRING(255),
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
    tableName: "panelist",
    comment: "Panelist Table",
  }
);

stores.hasMany(panelist, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

panelist.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

module.exports = panelist;