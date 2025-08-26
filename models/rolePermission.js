const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const rolePermission = sequelize.define("rolePermission", {
    id: {
        type: Sequelize.INTEGER(11),
        primaryKey: true,
        autoIncrement: true,
    },
    role_id: {
        type: Sequelize.INTEGER(11),
        allowNull: true
    },
    module_id: {
        type: Sequelize.INTEGER(11),
        allowNull: true
    },
    list: {
        type: Sequelize.BOOLEAN(),
        allowNull: true
    },
    view: {
        type: Sequelize.BOOLEAN(),
        allowNull: true
    },
    create: {
        type: Sequelize.BOOLEAN(),
        allowNull: true
    },
    updates: {
        type: Sequelize.BOOLEAN(),
        allowNull: true
    },
    delete: {
        type: Sequelize.BOOLEAN(),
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
}, {
    tableName: "rolePermission",
    comment: "Role Permissions Table",    
});

module.exports = rolePermission;
