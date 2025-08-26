const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const configuration = sequelize.define("configuration", {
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
    configurationType: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    usePidgeCharges:{
        type: Sequelize.ENUM('Yes','No'),
        allowNull: false,
        defaultValue: 'No',  
    },
    storeZone: {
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
        tableName: "configuration",
        comment: "configuration Table",
    }
);


module.exports = configuration;