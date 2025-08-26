const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const customers = require("./customers");

const mloyalApplyPoints = sequelize.define("mloyalApplyPoints", {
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
    customerId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    storeCode: {
        type: Sequelize.STRING(128),
        allowNull: true,
    },
    points: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    refBillNo: {
        type: Sequelize.STRING(128),
        allowNull: true,
    },
    status: {
        type: Sequelize.ENUM("Executed", "Not Executed", "Removed", "In Progress"),
        allowNull: true,
        defaultValue: "Not Executed",
    },
    createdAt: {
        type: Sequelize.DATE,
        allowNull: true,
    },

}, {
    tableName: 'mloyalApplyPoints',
    comment: "mloyalApplyPoints Table",
});

stores.hasMany(mloyalApplyPoints, {
    foreignKey: "storeId"
});

mloyalApplyPoints.belongsTo(stores, {
    foreignKey: "storeId"
});

customers.hasMany(mloyalApplyPoints, {
    foreignKey: "customerId"
});

mloyalApplyPoints.belongsTo(customers, {
    foreignKey: "customerId"
});

module.exports = mloyalApplyPoints;
