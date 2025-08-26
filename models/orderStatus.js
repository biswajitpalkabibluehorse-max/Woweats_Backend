const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const orderStatus = sequelize.define("orderStatus", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
    },
    storeId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    status: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    comments: {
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
        tableName: "orderStatus",
        comment: "orderStatus Table",
    }
);

stores.hasMany(orderStatus, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

orderStatus.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});
module.exports = orderStatus;