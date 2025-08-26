const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const walletLifecycleConfig = sequelize.define("walletLifecycleConfig", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
    },
    transactionType: {
        type: Sequelize.STRING(255),
        allowNull: true
    },
    expDays: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    }
},
    {
        tableName: "walletLifecycleConfig",
        comment: "wallet Lifecycle Config  Table",
        timestamps: true
    }
);

module.exports = walletLifecycleConfig;