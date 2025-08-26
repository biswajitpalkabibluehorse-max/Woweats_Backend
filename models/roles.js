/* jshint indent: 2 */

const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const roles = sequelize.define("roles", {
  id: {
    type: Sequelize.INTEGER(11),
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  role: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  sequence: {
    type: Sequelize.INTEGER(11),
    allowNull: true
  },
  slug: {
    type: Sequelize.STRING(200),
    allowNull: true,
  },
  description: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  status: {
    type: Sequelize.ENUM("Yes", "No"),
    allowNull: true,
  },
  createdBy: {
    type: Sequelize.STRING(100),
    allowNull: true,
  },
  createdAt: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  updatedBy: {
    type: Sequelize.STRING(100),
    allowNull: true,
  },
  updatedAt: {
    type: Sequelize.DATE,
    allowNull: true,
  },
},
  {
    tableName: "roles",
    comment: "Roles Table",
  }
);

module.exports = roles;