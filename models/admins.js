const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const roles = require("./roles");

const admins = sequelize.define("admins", {
  id: {
    type: Sequelize.INTEGER(11),
    allowNull: false,
    primaryKey: true,
    autoIncrement: true
  },
  storeId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  username: {
    type: Sequelize.STRING(255),
    allowNull: true
  },
  password: {
    type: Sequelize.STRING(255),
    allowNull: true
  },
  adminName: {
    type: Sequelize.STRING(255),
    allowNull: true
  },
  email: {
    type: Sequelize.STRING(128),
    allowNull: true
  },
  mobile: {
    type: Sequelize.STRING(15),
    allowNull: true
  },
  address: {
    type: Sequelize.TEXT(),
    allowNull: true
  },
  image: {
    type: Sequelize.STRING(255),
    allowNull: true
  },
  designation: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  otp: {
    type: Sequelize.INTEGER(11),
    allowNull: true
  },
  pushToken: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  status: {
    type: Sequelize.ENUM("active", "inactive", "archive"),
    allowNull: true,
    defaultValue: "active",
  },
  isLoggedIn: {
    type: Sequelize.ENUM("yes", "no"),
    allowNull: true,
    defaultValue: "yes",
  },
  userType: {
    type: Sequelize.STRING(255),
    allowNull: true,
  },
  roleId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  userProperty: {
    type: Sequelize.ENUM("company", "client", "store"),
    allowNull: true,
    defaultValue: "store",
  },
  propertyId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  createdBy: {
    type: Sequelize.INTEGER(11),
    allowNull: true
  },
  createdAt: {
    type: Sequelize.DATE,
    allowNull: true
  },
  updatedBy: {
    type: Sequelize.INTEGER(11),
    allowNull: true
  },
  updatedAt: {
    type: Sequelize.DATE,
    allowNull: true
  }
}, {
  tableName: 'admins',
  comment: "Admins Table",
});

stores.hasMany(admins)

stores.hasMany(admins, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

admins.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

roles.hasMany(admins, {
  foreignKey: "roleId",
  onDelete: "cascade",
});

admins.belongsTo(roles, {
  foreignKey: "roleId",
  onDelete: "cascade",
});


module.exports = admins;
