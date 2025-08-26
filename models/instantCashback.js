const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const instantCashback = sequelize.define("instantCashback", {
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
  brandIds: {
    type: Sequelize.STRING(255),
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
  cashbackValue: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  minPurchaseLimit: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  maxPurchaseLimit: {
    type: Sequelize.INTEGER(11),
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
    tableName: "instantCashback",
    comment: "instantCashback Table",
  }
);

stores.hasMany(instantCashback, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

instantCashback.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

module.exports = instantCashback;