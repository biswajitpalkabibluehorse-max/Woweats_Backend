const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const service = require("./service");

const servicePrice = sequelize.define("servicePrice", {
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
    serviceId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    optionName: {
        type: Sequelize.STRING(255),
        allowNull: true,
    },
    price: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    discountedPrice: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    createdAt: {
        type: Sequelize.DATE,
        allowNull: true,
    },
    updatedAt: {
        type: Sequelize.DATE,
        allowNull: true,
    },
},
    {
        tableName: "servicePrice",
        comment: "servicePrice Table",
    }
);

stores.hasMany(servicePrice, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

servicePrice.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

service.hasMany(servicePrice, {
    foreignKey: "serviceId",
    onDelete: "cascade",
});

servicePrice.belongsTo(service, {
    foreignKey: "serviceId",
    onDelete: "cascade",
});


module.exports =servicePrice;
