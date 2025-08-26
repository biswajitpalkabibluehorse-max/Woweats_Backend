const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const orderCharges = sequelize.define("orderCharges", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true
    },
    chargeId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    chargesOn: {
        type: Sequelize.ENUM("item", "order"),
        allowNull: true,
        defaultValue: "order",
    },
    chargesAppliedId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    chargesTax: {
        type: Sequelize.ENUM("Yes", "No"),
        allowNull: true,
        defaultValue: "No",
    },
    title: {
        type: Sequelize.STRING(255),
        allowNull: true
    },
    value: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    type: {
        type: Sequelize.ENUM("percentage", "fixed"),
        allowNull: true,
        defaultValue: "percentage",
    },
    storeId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },

}, {
    tableName: 'orderCharges',
    comment: "Order Charges Table",
});

module.exports = orderCharges;
