const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const customers = require("./customers");

const notification = sequelize.define("notification", {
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
    title: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    description: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    forAllCustomer: {
        type: Sequelize.ENUM("yes", "no"),
        allowNull: true,
        defaultValue: "no",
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
        tableName: "notification",
        comment: "Notification Table",
    }
);
customers.hasMany(notification, {
    foreignKey: "customerId",
    onDelete: "cascade",
});

notification.belongsTo(customers, {
    foreignKey: "customerId",
    onDelete: "cascade",
});

module.exports = notification;