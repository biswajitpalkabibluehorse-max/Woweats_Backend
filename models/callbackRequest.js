const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const callbackRequest = sequelize.define("callbackRequest", {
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
    name: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    phone: {
        type: Sequelize.STRING(15),
        allowNull: true
    },
    requestDate:{
        type: Sequelize.DATEONLY,
        allowNull: true,
    },
    status: {
        type: Sequelize.ENUM("Pending", 'Done'),
        allowNull: false,
        defaultValue: "Pending",
    },
    remark: {
        type: Sequelize.TEXT(),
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
        tableName: "callbackRequest",
        comment: "callbackRequest Table",
    }
);

stores.hasMany(callbackRequest, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

callbackRequest.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

module.exports = callbackRequest;