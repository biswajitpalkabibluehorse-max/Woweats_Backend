const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const taxes = sequelize.define("taxes", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true
    },
    title: {
        type: Sequelize.STRING(100),
        allowNull: true
    },
    description: {
        type: Sequelize.TEXT(),
        allowNull: true,
    },
    value: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },
    refId: {
        type: Sequelize.STRING(50),
        allowNull: true
    },
    storeId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    storeRefId: {
        type: Sequelize.STRING(50),
        allowNull: true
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
    tableName: 'taxes',
    comment: "taxes Table",
});

stores.hasMany(taxes)

stores.hasMany(taxes, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

taxes.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
}); 
module.exports = taxes;
