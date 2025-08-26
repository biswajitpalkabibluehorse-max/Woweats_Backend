const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const faq = sequelize.define("faq", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
    },
    question: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    answer: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    sequence: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    status: {
        type: Sequelize.ENUM("Active", "Inactive"),
        allowNull: true,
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
        tableName: "faq",
        comment: "faq Table",
    }
);


module.exports = faq;