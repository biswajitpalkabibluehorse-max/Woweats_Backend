const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const integration = sequelize.define("integration", {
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
    status: {
        type: Sequelize.ENUM("Active", 'Inactive'),
        allowNull: false,
        defaultValue: "Active",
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
        tableName: "integration",
        comment: "Integration Table",
    }
);

module.exports = integration;