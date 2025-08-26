const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");

const orderTaxes = sequelize.define("orderTaxes", {
    id: {
        type: Sequelize.INTEGER(11),
        allowNull: false,
        primaryKey: true,
        autoIncrement: true
    },
    liabilityOn: {
        type: Sequelize.ENUM("merchant", "aggregator"),
        allowNull: true,
        defaultValue: "merchant",
      },
    taxAppliedOn: {
        type: Sequelize.ENUM("item", "order", "charges"),
        allowNull: true,
        defaultValue: "item",
      },
    taxAppliedId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    taxId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    
    title: {
        type: Sequelize.STRING(255),
        allowNull: true
    },
    value: {
        type: Sequelize.DECIMAL(10, 3),
        allowNull: true,
    },
    percentage: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
    },  
    storeId: {
        type: Sequelize.INTEGER(11),
        allowNull: true,
    },
    
}, {
    tableName: 'orderTaxes',
    comment: "orderTaxes Table",
});

module.exports = orderTaxes;
