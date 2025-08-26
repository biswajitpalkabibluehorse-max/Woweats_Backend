const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const urbanPiperLog = sequelize.define("urbanPiperLog", {
  id: {
    type: Sequelize.INTEGER(11),
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  apilist: {
    type: Sequelize.ENUM("pushOrderData", "orderStatusToUb", "OrderStatusFromUb", "menuupload",),
    allowNull: true,
    defaultValue: "pushOrderData",
  },
linkedId: {
  type: Sequelize.INTEGER(11),
  allowNull: true,
},
requestjson: {
  type: Sequelize.TEXT(),
  allowNull: true,
},
responcejson: {
  type: Sequelize.TEXT(),
  allowNull: true,
},
responceMessage: {
  type: Sequelize.STRING(255),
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
    tableName: "urbanPiperLog",
    comment: "urbanPiperLog Table",
  }
);
module.exports = urbanPiperLog;