const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const subscription = require("./subscription");

const subscriptionPaymentDetails = sequelize.define("subscriptionPaymentDetails", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
    },
    subscriptionId: {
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
        tableName: "subscriptionPaymentDetails",
        comment: "subscriptionPaymentDetails Table",
    }
);

subscription.hasMany(subscriptionPaymentDetails, {
    foreignKey: "subscriptionId",
    onDelete: "cascade",
});

subscriptionPaymentDetails.belongsTo(subscription, {
    foreignKey: "subscriptionId",
    onDelete: "cascade",
});

module.exports = subscriptionPaymentDetails;