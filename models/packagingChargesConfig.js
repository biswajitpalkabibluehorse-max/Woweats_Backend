const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const packagingChargesConfig = sequelize.define("packagingChargesConfig", {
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
    description: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    value: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    brandId: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    configurationType:{
        type: Sequelize.ENUM('fixed','percentage'),
        allowNull: false,
        defaultValue: 'fixed',  
    },
    selectStoreType:{
        type: Sequelize.ENUM('include','exclude'),
        allowNull: false,
        defaultValue: 'include',  
    },
    storeCode: {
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
        tableName: "packagingChargesConfig",
        comment: "packaging Charges Config Table",
    }
);


module.exports = packagingChargesConfig;