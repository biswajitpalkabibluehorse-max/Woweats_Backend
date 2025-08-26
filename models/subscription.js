const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const customers = require("./customers");


const subscription = sequelize.define("subscription", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
    },
    customerId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    amount: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    platform: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    paymentMethod: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    paymentId: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    razorpayPaymentId: {
        type: Sequelize.STRING(128),
        allowNull: true,
    },
    razorpayOrderId: {
        type: Sequelize.STRING(128),
        allowNull: true,
    },
    status: {
        type: Sequelize.ENUM("Yes", "No"),
        allowNull: true,
    },
    fromDate: {
        type: Sequelize.DATE,
        allowNull: true,
    },
    toDate: {
        type: Sequelize.DATE,
        allowNull: true,
    },
    createdBy: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    createdAt: {
        type: Sequelize.DATE,
        allowNull: true,
    },
    updatedBy: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    updatedAt: {
        type: Sequelize.DATE,
        allowNull: true,
    },
},
    {
        tableName: "subscription",
        comment: "Wallet  Table",
    }
);

customers.hasMany(subscription, {
    foreignKey: "customerId",
    onDelete: "cascade",
});

subscription.belongsTo(customers, {
    foreignKey: "customerId",
    onDelete: "cascade",
});



module.exports = subscription;