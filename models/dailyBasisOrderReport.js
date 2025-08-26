const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const dailyBasisOrderReport = sequelize.define("dailyBasisOrderReport", {
  totalOrder: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  ditaOrder: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  deliveryOrder: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  cancelledOrder: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  date: {
    type: Sequelize.DATEONLY,
    allowNull: true,
  },  
  createdAt: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  updatedAt: {
    type: Sequelize.DATE,
    allowNull: true,
  },
},
  {
    tableName: "dailyBasisOrderReport",
    comment: "Daily Basis Order Report Table",
  }
);

module.exports = dailyBasisOrderReport;