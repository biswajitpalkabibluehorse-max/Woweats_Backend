const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const orders = require("./orders");

const deliveryHistory = sequelize.define("deliveryHistory", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
    },
    orderId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    orderNo: {
        type: Sequelize.STRING(128),
        allowNull: true,
    },
    taskId: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    deliveryStatus: {
        type: Sequelize.TEXT,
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
        tableName: "deliveryHistory",
        comment: "Delivery History Table"
    }
);

orders.hasMany(deliveryHistory, {
    foreignKey: "orderId",
    onDelete: "cascade",
});

deliveryHistory.belongsTo(orders, {
    foreignKey: "orderId",
    onDelete: "cascade",
});

module.exports = deliveryHistory;