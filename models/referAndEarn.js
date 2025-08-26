const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const referAndEarn = sequelize.define("referAndEarn", {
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
  cashbackValue: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  minReferelLimit: {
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
    tableName: "referAndEarn",
    comment: "referAndEarn Table",
  }
);

stores.hasMany(referAndEarn, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

referAndEarn.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

module.exports = referAndEarn;