const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const manageAddresses = sequelize.define("manageAddresses", {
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
    customerMobile: {
        type: Sequelize.STRING(128),
        allowNull: true,
    },
    customerName: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    isPrimary: {
        type: Sequelize.ENUM("Yes", "No"),
        allowNull: true,
    },
    addressType: {
        type: Sequelize.ENUM("Home", "Work", "Other"),
        allowNull: true,
    },
    fullAddress: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    address: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    address1: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    locality: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    landmark: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    city: {
        type: Sequelize.STRING(128),
        allowNull: true,
    },
    state: {
        type: Sequelize.STRING(128),
        allowNull: true,
    },
    pin: {
        type: Sequelize.STRING(20),
        allowNull: true,
    },
    country: {
        type: Sequelize.STRING(50),
        allowNull: true,
    },
    type: {
        type: Sequelize.ENUM("shipping", "billing", "both"),
        allowNull: true,
        defaultValue: "shipping",
    },
    latitude: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    longitude: {
        type: Sequelize.STRING(255),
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
        tableName: "manageAddresses",
        comment: "manageAddresses Table",
    }
);

module.exports = manageAddresses;