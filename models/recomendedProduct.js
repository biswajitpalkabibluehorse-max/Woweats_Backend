const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const recomendedProduct = sequelize.define("recomendedProduct", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
    },
    title: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    slug: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    sequence: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    webImage: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    appImage: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    inStock: {
        type: Sequelize.BOOLEAN(1),
        allowNull: true,
    },
    shortDescription: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    description: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    price: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    specialPrice: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    specialPriceFrom: {
        type: Sequelize.DATEONLY,
        allowNull: true,
    },
    specialPriceTo: {
        type: Sequelize.DATEONLY,
        allowNull: true,
    },
    bestSellers: {
        type: Sequelize.ENUM("yes", "no"),
        allowNull: true,
        defaultValue: "no",
    },
    newArrivals: {
        type: Sequelize.ENUM("yes", "no"),
        allowNull: true,
        defaultValue: "no",
    },
    spicey: {
        type: Sequelize.ENUM("yes", "no"),
        allowNull: true,
        defaultValue: "no",
    },
    featured: {
        type: Sequelize.ENUM("yes", "no"),
        allowNull: true,
        defaultValue: "no",
    },
    onSale: {
        type: Sequelize.ENUM("yes", "no"),
        allowNull: true,
        defaultValue: "no",
    },
    isAddon: {
        type: Sequelize.ENUM("yes", "no"),
        allowNull: true,
        defaultValue: "no",
    },
    visibility: {
        type: Sequelize.ENUM("Not Visible Individually", "Catalog"),
        allowNull: true,
        defaultValue: "Catalog",
    },
    status: {
        type: Sequelize.ENUM("Active", "Inactive"),
        allowNull: true,
        defaultValue: "Active",
    },
    vegOnly: {
        type: Sequelize.ENUM("yes", "no"),
        allowNull: true,
        defaultValue: "yes",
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
        tableName: "recomendedProduct",
        comment: "recomendedProduct Table",
    }
);

module.exports = recomendedProduct;