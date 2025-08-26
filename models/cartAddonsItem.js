const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const customers = require("./customers");
const products = require("./products");
const stores = require("./stores");
const addons = require("./addons");
const cart = require("./cart");

const cartAddonsItem = sequelize.define("cartAddonsItem", {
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
    cartId: {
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
    rootProductId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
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
        tableName: "cartAddonsItem",
        comment: "cartAddonsItem Table",
    }
);
stores.hasMany(cartAddonsItem, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

cartAddonsItem.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

cart.hasMany(cartAddonsItem, {
    foreignKey: "cartId",
    onDelete: "cascade",
});

cartAddonsItem.belongsTo(cart, {
    foreignKey: "cartId",
    onDelete: "cascade",
});

customers.hasMany(cartAddonsItem, {
    foreignKey: "customerId",
    onDelete: "cascade",
});

cartAddonsItem.belongsTo(customers, {
    foreignKey: "customerId",
    onDelete: "cascade",
});

cartAddonsItem.belongsTo(products, {
    foreignKey: "productId"
});

addons.hasMany(cartAddonsItem, {
    foreignKey: "addonsId",
    onDelete: "cascade",
});

cartAddonsItem.belongsTo(addons, {
    foreignKey: "addonsId",
    onDelete: "cascade",
});

module.exports = cartAddonsItem;