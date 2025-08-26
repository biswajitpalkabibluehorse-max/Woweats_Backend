const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const orderItems = require("./orderItems");
const orders = require("./orders");
const customers = require("./customers");
const products = require("./products");
const addons = require("./addons");

const orderAdons = sequelize.define("orderAdons", {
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
    orderItemId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    orderId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    customerId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    addonsId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    productId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    addonRefId: {
        type: Sequelize.STRING(50),
        allowNull: true
    },
    rootProductId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    title: {
        type: Sequelize.STRING(255),
        allowNull: true
    },
    price: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    vegOnly: {
        type: Sequelize.ENUM("yes", "no"),
        allowNull: true,
        defaultValue: "no",
    },

}, {
    tableName: 'orderAdons',
    comment: "orderAdons Table",
});

stores.hasMany(orderAdons, {
    foreignKey: "storeId"
});

orderAdons.belongsTo(stores, {
    foreignKey: "storeId"
});

orderItems.hasMany(orderAdons, {
    foreignKey: "orderItemId",
    onDelete: "cascade",
});

orderAdons.belongsTo(orderItems, {
    foreignKey: "orderItemId",
    onDelete: "cascade",
});

customers.hasMany(orderAdons, {
    foreignKey: "customerId"
});

orderAdons.belongsTo(customers, {
    foreignKey: "customerId"
});

orderAdons.belongsTo(products, {
    foreignKey: "productId"
});

addons.hasMany(orderAdons, {
    foreignKey: "addonsId"
});

orderAdons.belongsTo(addons, {
    foreignKey: "addonsId"
});
orders.hasMany(orderAdons, {
    foreignKey: "orderId"
});
orderAdons.belongsTo(orders, {
    foreignKey: "orderId"
});

module.exports = orderAdons;
