const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const charges = sequelize.define("charges", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true
    },
    title: {
        type: Sequelize.STRING(100),
        allowNull: true
    },
    description: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    fulfillmentModes: {
        type: Sequelize.TEXT(),
        allowNull: true
    },
    value: {
        type: Sequelize.DECIMAL(10, 2),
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
    taxIds: {
        type: Sequelize.STRING(100),
        allowNull: true,
    },
    type: {
        type: Sequelize.ENUM("percentage", "fixed"),
        allowNull: true,
        defaultValue: "percentage",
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
    tableName: 'charges',
    comment: "charges Table",
});

stores.hasMany(charges)

stores.hasMany(charges, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

charges.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

module.exports = charges;
