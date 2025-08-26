const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const company = sequelize.define("company", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true
    },
    name: {
        type: Sequelize.STRING(255),
        allowNull: true
    },
    email: {
        type: Sequelize.STRING(128),
        allowNull: true
    },
    mobile: {
        type: Sequelize.STRING(15),
        allowNull: true
    },
    password: {
        type: Sequelize.STRING(255),
        allowNull: true
    },
    address: {
        type: Sequelize.TEXT(),
        allowNull: true
    },
    image: {
        type: Sequelize.STRING(255),
        allowNull: true
    },
    status: {
        type: Sequelize.ENUM("active", "inactive", "archive"),
        allowNull: true,
        defaultValue: "active",
    },
    createdBy: {
        type: Sequelize.INTEGER(11),
        allowNull: true
    },
    createdAt: {
        type: Sequelize.DATE,
        allowNull: true
    },
    updatedBy: {
        type: Sequelize.INTEGER(11),
        allowNull: true
    },
    updatedAt: {
        type: Sequelize.DATE,
        allowNull: true
    }
}, {
    tableName: 'company',
    comment: "Company Table",
});


module.exports = company;
