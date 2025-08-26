const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");

const cachedReferral = sequelize.define("cachedReferral", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
    },
    key: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    platform: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    refId: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    isUsed: {
        type: Sequelize.BOOLEAN,
        default: false
    },
    createdAt: {
        type: Sequelize.DATE,
        allowNull: true,
    },
},
    {
        tableName: "cachedReferral",
        comment: "Cached Referral Table",
    }
);


module.exports = cachedReferral;