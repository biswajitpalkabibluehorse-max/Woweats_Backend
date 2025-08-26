const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const client = require("./client");

const cartPriceRule = sequelize.define("cartPriceRule", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
    },
    brandId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    storeId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    title: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    description: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    offerType: {
        type: Sequelize.ENUM("fixed", "percentage", "dealCode"),
        allowNull: false,
        defaultValue: "fixed",
    },
    dealCodeOffer: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    discountType: {
        type: Sequelize.ENUM("fixed", "percentage"),
        allowNull: false,
        defaultValue: "fixed",
    },
    discountValue: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    maxDiscountValue: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    purchaseLimit: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    purchaseType: {
        type: Sequelize.ENUM("category", "product"),
        allowNull: false,
        defaultValue: "category",
    },
    offerOnPurchaseItem: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    purchaseItemQty: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    offerItem: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    offerItemQty: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    offerFrom: {
        type: Sequelize.DATE,
        allowNull: true,
    },
    offerTo: {
        type: Sequelize.DATE,
        allowNull: true,
    },
    couponCode: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    status: {
        type: Sequelize.ENUM("yes", 'no'),
        allowNull: false,
        defaultValue: "yes",
    },
    applied: {
        type: Sequelize.ENUM("yes", 'no'),
        allowNull: false,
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
        tableName: "cartPriceRule",
        comment: "Cart Price Rule Table",
    }
);

stores.hasMany(cartPriceRule, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

cartPriceRule.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

client.hasMany(cartPriceRule, {
    foreignKey: "brandId",
    onDelete: "cascade",
});

cartPriceRule.belongsTo(client, {
    foreignKey: "brandId",
    onDelete: "cascade",
});

module.exports = cartPriceRule;