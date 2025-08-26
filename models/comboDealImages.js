const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const comboDeal = require("./comboDeal");

const comboDealImages = sequelize.define("comboDealImages", {
  id: {
    type: Sequelize.INTEGER(11),
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  comboDealId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  image: {
    type: Sequelize.TEXT,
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
    tableName: "comboDealImages",
    comment: "Combo Deal Images Table",
  }
);

comboDeal.hasMany(comboDealImages, {
  foreignKey: "comboDealId",
  onDelete: "cascade",
});

comboDealImages.belongsTo(comboDeal, {
  foreignKey: "comboDealId",
  onDelete: "cascade",
});

module.exports = comboDealImages;