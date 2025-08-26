const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const variantgroups = sequelize.define("variantgroups", {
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
    description: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    refId: {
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
    tableName: 'variantgroups',
    comment: "variant groups Table",
});

stores.hasMany(variantgroups)

stores.hasMany(variantgroups, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

variantgroups.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

module.exports = variantgroups;
