const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const client = require("./client")
const products = require("./products");

const masterAddonGroups = sequelize.define("masterAddonGroups", {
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
    productRefId: {
        type: Sequelize.STRING(50),
        allowNull: true
    },
    productId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    title: {
        type: Sequelize.STRING(100),
        allowNull: true
    },
    refId: {
        type: Sequelize.STRING(50),
        allowNull: true
    },
    maximumAllowed: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    minimumNeeded: {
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
    tableName: 'masterAddonGroups',
    comment: "master add on groups Table",
});

client.hasMany(masterAddonGroups)

client.hasMany(masterAddonGroups, {
    foreignKey: "clientId",
    onDelete: "cascade",
});

masterAddonGroups.belongsTo(client, {
    foreignKey: "clientId",
    onDelete: "cascade",
});


products.hasMany(masterAddonGroups)

products.hasMany(masterAddonGroups, {
  foreignKey: "productId",
  onDelete: "cascade",
});

masterAddonGroups.belongsTo(products, {
  foreignKey: "productId",
  onDelete: "cascade",
});

module.exports = masterAddonGroups;
