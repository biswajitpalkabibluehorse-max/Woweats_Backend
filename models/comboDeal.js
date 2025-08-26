const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const client = require("./client");

const comboDeal = sequelize.define("comboDeal", {
  id: {
    type: Sequelize.INTEGER(11),
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  brandId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  title: {
    type: Sequelize.STRING(128),
    allowNull: true,
  },
  description: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  thumbnailImage: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  status: {
    type: Sequelize.ENUM("Yes", 'No'),
    allowNull: false,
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
    tableName: "comboDeal",
    comment: "Combo Deal Table",
  }
);

client.hasMany(comboDeal, {
  foreignKey: "brandId",
  onDelete: "cascade",
});

comboDeal.belongsTo(client, {
  foreignKey: "brandId",
  onDelete: "cascade",
});

module.exports = comboDeal;