const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const customers = require("./customers");
const products = require("./products");
const stores = require("./stores");
const services = require("./service");
const carts = sequelize.define("carts", {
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
    customerId: {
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
    configProductId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    itemQuantity: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    orderType: {
        type: Sequelize.ENUM('Delivery', 'Dinein', 'Take-Away'),
        allowNull: true,
    },
    isRemovedCoupon: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
    },
    status: {
        type: Sequelize.ENUM("Executed", "Not Executed", "Removed"),
        allowNull: false,
        defaultValue: "Not Executed",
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
        tableName: "carts",
        comment: "carts Table",
    }
);
stores.hasMany(carts, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

carts.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});
customers.hasMany(carts, {
    foreignKey: "customerId",
    onDelete: "cascade",
});

carts.belongsTo(customers, {
    foreignKey: "customerId",
    onDelete: "cascade",
});

products.hasMany(carts, {
    foreignKey: "productId",
    onDelete: "cascade",
});

carts.belongsTo(products, {
    foreignKey: "productId",
    onDelete: "cascade",
});

services.hasMany(carts, {
    foreignKey: "serviceId",
    onDelete: "cascade",
});

carts.belongsTo(services, {
    foreignKey: "serviceId",
    onDelete: "cascade",
});

module.exports = carts;