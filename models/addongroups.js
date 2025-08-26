const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const products = require("./products");

const addongroups = sequelize.define("addongroups", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true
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
    storeId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    storeRefId: {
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
    tableName: 'addongroups',
    comment: "add on groups Table",
});

stores.hasMany(addongroups)

stores.hasMany(addongroups, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

addongroups.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});


products.hasMany(addongroups)

products.hasMany(addongroups, {
  foreignKey: "productId",
  onDelete: "cascade",
});

addongroups.belongsTo(products, {
  foreignKey: "productId",
  onDelete: "cascade",
});

module.exports = addongroups;
