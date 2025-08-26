const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const hsnCodes = sequelize.define("hsnCodes", {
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
    code: {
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
        tableName: "hsnCodes",
        comment: "HSN Codes Table",
    }
);

stores.hasMany(hsnCodes, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

hsnCodes.belongsTo(stores, {
    foreignKey: "storeId",
    onDelete: "cascade",
});

module.exports = hsnCodes;