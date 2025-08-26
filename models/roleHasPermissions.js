const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const roles = require("./roles");
const permissionAttribute = require("./permissionAttribute");
const modules = require("./modules");

const roleHasPermissions = sequelize.define("roleHasPermissions", {
  id: {
    type: Sequelize.INTEGER(11),
    primaryKey: true,
    autoIncrement: true,
  },
  roleId: {
    type: Sequelize.INTEGER(11),
    allowNull: true
  },
  moduleId: {
    type: Sequelize.INTEGER(11),
    allowNull: true
  },
  permissionId: {
    type: Sequelize.INTEGER(11),
    allowNull: true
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
    tableName: "roleHasPermissions",
    comment: "Role Has Permissions Table",
  }
);

modules.hasMany(roleHasPermissions, {
  foreignKey: "moduleId",
  onDelete: "cascade",
});

roleHasPermissions.belongsTo(modules, {
  foreignKey: "moduleId",
  onDelete: "cascade",
});

permissionAttribute.hasMany(roleHasPermissions, {
  foreignKey: "permissionId",
  onDelete: "cascade",
});

roleHasPermissions.belongsTo(permissionAttribute, {
  foreignKey: "permissionId",
  onDelete: "cascade",
});

roles.hasMany(roleHasPermissions, {
  foreignKey: "roleId",
  onDelete: "cascade",
});

roleHasPermissions.belongsTo(roles, {
  foreignKey: "roleId",
  onDelete: "cascade",
});


module.exports = roleHasPermissions;