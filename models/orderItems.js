const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const orders = require("./orders");

const orderItems = sequelize.define("orderItems", {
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
    productRefId: {
        type: Sequelize.STRING(50),
        allowNull: true
    },
    serviceId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    configProductId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    parentsProductId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    name: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    description: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    weight: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    tax: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    charge: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    qty: {
        type: Sequelize.STRING(128),
        allowNull: true,
    },
    gst: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    gstAmount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    shippingAmount: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    addonsAmount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    originalPrice: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    discountType: {
        type: Sequelize.STRING(30),
        allowNull: true,
    },
    discountPercent: {
        type: Sequelize.STRING(30),
        allowNull: true,
    },
    discounAamount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    price: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    totalPrice: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    courierAwbNo: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    courierWebsiteLink: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    courierContactNo: {
        type: Sequelize.STRING(128),
        allowNull: true,
    },
    expectedDeliveryInDays: {
        type: Sequelize.STRING(128),
        allowNull: true,
    },
    vegOnly: {
        type: Sequelize.ENUM("yes", "no"),
        allowNull: true,
        defaultValue: "no",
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
        tableName: "orderItems",
        comment: "orderItems Table",
    }
);

stores.hasMany(orderItems, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

orderItems.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

orders.hasMany(orderItems, {
    foreignKey: "orderId",
    onDelete: "cascade",
});

orderItems.belongsTo(orders, {
    foreignKey: "orderId",
    onDelete: "cascade",
});

module.exports = orderItems;