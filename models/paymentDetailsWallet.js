const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const paymentDetailsWallet = sequelize.define("paymentDetailsWallet", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
    },
    walletId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    PaymentMethod: {
        type: Sequelize.STRING(100),
        allowNull: true
    },
    trackingId: {
        type: Sequelize.STRING(255),
        allowNull: true
    },
    bankRefNo: {
        type: Sequelize.STRING(50),
        allowNull: true
    },
    orderStatus: {
        type: Sequelize.STRING(50),
        allowNull: true
    },
    failureMessage: {
        type: Sequelize.STRING(255),
        allowNull: true
    },
    paymentMode: {
        type: Sequelize.STRING(50),
        allowNull: true
    },
    cardName: {
        type: Sequelize.STRING(50),
        allowNull: true
    },
    statusCode: {
        type: Sequelize.STRING(50),
        allowNull: true
    },
    statusMessage: {
        type: Sequelize.STRING(255),
        allowNull: true
    },
    currency: {
        type: Sequelize.STRING(50),
        allowNull: true
    },
    amount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    createdAt: {
        type: Sequelize.DATE,
        allowNull: true,
    }
},
    {
        tableName: "paymentDetailsWallet",
        comment: "paymentDetailsWallet Table",
    }
);



module.exports = paymentDetailsWallet;