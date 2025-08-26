const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const paymentTransaction = sequelize.define("paymentTransaction", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
    },
    orderId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    encRequest: {
        type: Sequelize.TEXT(),
        allowNull: true
    },
    encRespone: {
        type: Sequelize.TEXT(),
        allowNull: true
    },
    amount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    createdAt: {
        type: Sequelize.DATE,
        allowNull: true,
    }
},
    {
        tableName: "paymentTransaction",
        comment: "paymentTransaction Table",
    }
);



module.exports = paymentTransaction;