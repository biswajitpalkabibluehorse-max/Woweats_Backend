const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const products = require("./products");
const stores = require("./stores");
const orders = require("./orders");
const services = require("./service");

const orderStatusHistory = sequelize.define("orderStatusHistory", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
    },
    storeId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    orderId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    productId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    serviceId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    orderStatus: {
        type: Sequelize.STRING(32),
        allowNull: true,
    },
    paymentStatus: {
        type: Sequelize.STRING(32),
        allowNull: true,
    },
    deliveryStatus: {
        type: Sequelize.STRING(32),
        allowNull: true,
    },
    userName: {
        type: Sequelize.STRING(128),
        allowNull: true,
    },
    remarks: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    message: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    sendEmail: {
        type: Sequelize.ENUM("Yes", "No"),
        allowNull: true,
    },
    sendSMS: {
        type: Sequelize.ENUM("Yes", "No"),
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
        tableName: "orderStatusHistory",
        comment: "orderStatusHistory Table",
    }
);

stores.hasMany(orderStatusHistory, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

orderStatusHistory.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

orders.hasMany(orderStatusHistory, {
    foreignKey: "orderId",
    onDelete: "cascade",
});

orderStatusHistory.belongsTo(orders, {
    foreignKey: "orderId",
    onDelete: "cascade",
});

products.hasMany(orderStatusHistory, {
    foreignKey: "productId",
    onDelete: "cascade",
});

orderStatusHistory.belongsTo(products, {
    foreignKey: "productId",
    onDelete: "cascade",
});

services.hasMany(orderStatusHistory, {
    foreignKey: "serviceId",
    onDelete: "cascade",
});

orderStatusHistory.belongsTo(services, {
    foreignKey: "serviceId",
    onDelete: "cascade",
});

module.exports = orderStatusHistory;