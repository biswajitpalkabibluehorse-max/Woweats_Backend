const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const modules = sequelize.define("modules", {    
    id: {
        type: Sequelize.INTEGER(11),
        primaryKey: true,
        autoIncrement: true,
    },
    moduleName: {
        type: Sequelize.TEXT(),
        allowNull: true
    },
    sequence: {
        type: Sequelize.INTEGER(11),
        allowNull: true
    },
    status: {
        type: Sequelize.ENUM("Yes", "No"),
        allowNull: true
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
}, {
    timestamps: false,
    tableName: "modules",
    comment: "modules Table",
});

module.exports = modules;
