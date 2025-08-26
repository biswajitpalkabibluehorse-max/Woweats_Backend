const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const modules = require("./modules");

const permissionAttribute = sequelize.define("permissionAttribute", {    
    id: {
        type: Sequelize.INTEGER(11),
        primaryKey: true,
        autoIncrement: true,
    },
    moduleId: {
        type: Sequelize.INTEGER(11),
        allowNull: true
    },
    title: {
        type: Sequelize.STRING(255),
        allowNull: true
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
}, {
    timestamps: false,
    tableName: "permissionAttribute",
    comment: "Permission Attribute Table",
});
modules.hasMany(permissionAttribute, {
    foreignKey: "moduleId",
    onDelete: "cascade",
  });
  
  permissionAttribute.belongsTo(modules, {
    foreignKey: "moduleId",
    onDelete: "cascade",
  });

module.exports = permissionAttribute;
