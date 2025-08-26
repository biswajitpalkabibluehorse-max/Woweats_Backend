const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const version = sequelize.define("version", {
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
    value: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    isUpdateRequire: {
        type: Sequelize.ENUM("Yes", "No"),
        allowNull: true,
        defaultValue: "No",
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
        tableName: "version",
        comment: "version Table",
    }
);


module.exports = version;