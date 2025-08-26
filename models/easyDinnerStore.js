const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const easyDinnerStore = sequelize.define("easyDinnerStore", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
    },
    eazyDinerId: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
    },
    storeCode: {
        type: Sequelize.STRING(50),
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
        tableName: "easyDinnerStore",
        comment: "easyDinnerStore Table",
    }
);

module.exports = easyDinnerStore;