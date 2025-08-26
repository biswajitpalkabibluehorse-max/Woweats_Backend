const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const client = require("./client");
const masterAddonGroups = require("./masterAddonGroups");

const masterAddons = sequelize.define("masterAddons", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true
    },
    clientId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    productId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    productRefId: {
        type: Sequelize.STRING(100),
        allowNull: true
    },
    aGroupsId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    aGroupsRefId: {
        type: Sequelize.STRING(50),
        allowNull: true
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
    tableName: 'masterAddons',
    comment: "master add on Table",
});

client.hasMany(masterAddons)

client.hasMany(masterAddons, {
  foreignKey: "clientId",
  onDelete: "cascade",
});

masterAddons.belongsTo(client, {
  foreignKey: "clientId",
  onDelete: "cascade",
});

masterAddonGroups.hasMany(masterAddons)

masterAddonGroups.hasMany(masterAddons, {
  foreignKey: "aGroupsId",
  onDelete: "cascade",
});

masterAddons.belongsTo(masterAddonGroups, {
  foreignKey: "aGroupsId",
  onDelete: "cascade",
});

module.exports = masterAddons;
