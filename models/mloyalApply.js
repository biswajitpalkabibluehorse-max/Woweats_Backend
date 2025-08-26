const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const customers = require("./customers");
const dealCode = require("./dealCode");

const mloyalApply = sequelize.define("mloyalApply", {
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
    coupon: {
        type: Sequelize.STRING(128),
        allowNull: true
    },
    strRefrenceBillNo: {
        type: Sequelize.STRING(128),
        allowNull: true
    },
    validateFrom: {
        type: Sequelize.STRING(128),
        allowNull: true
    },
    storeCode: {
        type: Sequelize.STRING(128),
        allowNull: true
    },
    dealCode: {
        type: Sequelize.STRING(128),
        allowNull: true
    },
    offerName: {
        type: Sequelize.STRING(255),
        allowNull: true
    },
    value: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    valueType: {
        type: Sequelize.ENUM("percent", "fixed"),
        defaultValue: "fixed",
    },
    minimumAmount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    passcode: {
        type: Sequelize.STRING(15),
        allowNull: true
    },
    expiredOn: {
        type: Sequelize.DATE,
        allowNull: true,
    },
    status: {
        type: Sequelize.ENUM("Executed", "Not Executed", "Removed"),
        allowNull: true,
        defaultValue: "Not Executed",
    }

}, {
    tableName: 'mloyalApply',
    comment: "mloyalApply Table",
});

stores.hasMany(mloyalApply, {
    foreignKey: "storeId"
});

mloyalApply.belongsTo(stores, {
    foreignKey: "storeId"
});

customers.hasMany(mloyalApply, {
    foreignKey: "customerId"
});

mloyalApply.belongsTo(customers, {
    foreignKey: "customerId"
});

module.exports = mloyalApply;
