const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const addongroups = require("./addongroups");

const addons = sequelize.define("addons", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true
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
    storeId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    storeRefId: {
        type: Sequelize.STRING(50),
        allowNull: true
    },
    productTitle: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    productPrice: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    status: {
        type: Sequelize.ENUM("active", "inactive"),
        allowNull: true,
        defaultValue: "active",
    },
    inStock: {
        type: Sequelize.BOOLEAN(1),
        allowNull: true,
    },
    vegOnly: {
        type: Sequelize.ENUM("yes", "no"),
        allowNull: true,
        defaultValue: "no",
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
    tableName: 'addons',
    comment: "add on Table",
});

stores.hasMany(addons)

stores.hasMany(addons, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

addons.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

addongroups.hasMany(addons)

addongroups.hasMany(addons, {
  foreignKey: "aGroupsId",
  onDelete: "cascade",
});

addons.belongsTo(addongroups, {
  foreignKey: "aGroupsId",
  onDelete: "cascade",
});

module.exports = addons;
