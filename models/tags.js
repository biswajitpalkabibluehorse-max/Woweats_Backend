const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const tags = sequelize.define("tags", {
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
  sequence: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  status: {
    type: Sequelize.ENUM("active", "inactive"),
    allowNull: true,
    defaultValue: "active",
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
    tableName: "tags",
    comment: "Tags Table",
  }
);

stores.hasMany(tags)

stores.hasMany(tags, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

tags.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});


module.exports = tags;